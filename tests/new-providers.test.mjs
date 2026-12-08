import {test} from 'node:test';
import assert from 'node:assert/strict';
import {OpenCarriers} from '@opencarriers/core';
import {createSEKO} from '@opencarriers/seko';
import {createParcelPoint} from '@opencarriers/parcelpoint';
const address={name:'Example',phone:'0400000000',email:'example@example.test',countryCode:'AU',locality:'Melbourne',region:'VIC',postalCode:'3000',lines:['1 Example Street']};
const input={from:address,to:address,parcels:[{weight:{value:500,unit:'g'},dimensions:{length:100,width:200,height:50,unit:'mm'}}],serviceId:'Test service',reference:'TEST-1',carrierName:'Test carrier'};
const result={CarrierName:'Test carrier',Errors:[],Consignments:[{Connote:'SYNTHETIC-1',Cost:5.5,Items:[{PartNo:1,TrackingNo:'T-1',Barcode:'B-1'}],OutputFiles:{LABEL_PDF_100X150:['dGVzdA==']}}]};
const config={accessKey:'test-key',accountId:'warehouse-1',currency:'AUD'};
test('SEKO marks a booking HTTP 408 uncertain and only sends it once',async()=>{
 const paths=[];
 const p=createSEKO({...config,transport:async req=>{paths.push(new URL(req.url).pathname);return new Response(null,{status:408});}});
 await assert.rejects(p.createShipment(input),error=>error.context.httpStatus===408&&error.context.outcomeUnknown===true);
 assert.deepEqual(paths,['/labels/printshipment']);
 await assert.rejects(p.getRates(input),error=>error.context.httpStatus===408&&error.context.outcomeUnknown===false);
});
function mock(responses){const requests=[];return {requests,transport:async req=>{requests.push({path:new URL(req.url).pathname,url:req.url,auth:req.headers.get('access_key'),body:await req.json(),redirect:req.redirect});const next=responses.shift();assert.notEqual(next,undefined);return new Response(JSON.stringify(next),{status:200});}};}
test('SEKO native endpoints, auth, measurements and inline label extraction',async()=>{const m=mock([result]);const carrier=createSEKO({...config,transport:m.transport});const s=await carrier.version('omniparcel').capabilities.shipments.create(input);assert.equal(s.ref.id,'SYNTHETIC-1');assert.equal(s.labels[0].content.data,'dGVzdA==');assert.equal(s.labels[0].shipmentRefs[0].id,s.ref.id);assert.equal(s.parcels[0].identifiers[0].value,'T-1');assert.equal(m.requests[0].path,'/labels/printshipment');assert.equal(m.requests[0].auth,'test-key');assert.equal(m.requests[0].body.Packages[0].Kg,.5);assert.equal(m.requests[0].body.Packages[0].Width,20);assert.equal(m.requests[0].body.PrintToPrinter,false);assert.equal(m.requests[0].redirect,'error');assert.match(m.requests[0].url,/staging/);assert.throws(()=>carrier.version('v99'),{code:'UNSUPPORTED_VERSION'});});
test('SEKO rates preserve hidden, rejected and validation data',async()=>{const r={CarrierName:'Example',DeliveryType:'Express',Cost:5.75,QuoteId:'q1'};const m=mock([{Available:[r],Hidden:[r],Rejected:[{Reason:'synthetic'}],ValidationErrors:{}}]);const carrier=createSEKO({...config,transport:m.transport});const rates=await carrier.capabilities.rates.quoteDetailed(input);assert.equal(rates.rates[0].total.amount,'5.75');assert.equal(rates.hidden.length,1);assert.equal(rates.rejected.length,1);assert.equal(m.requests[0].path,'/ratesqueryv1/availablerates');});
test('SEKO batch tracking preserves missing results and local event timestamp',async()=>{const m=mock([[{ConsignmentNo:'A',Status:'Received by Last Mile Provider',Events:[{Description:'Event',EventDT:'2026-01-01T10:00:00'}]}]]);const c=createSEKO({...config,transport:m.transport});const r=await c.capabilities.tracking.trackBatch(['A','B']);assert.equal(r[0].data.status,'in_transit');assert.equal(r[0].data.events[0].occurredAt,'2026-01-01T10:00:00');assert.equal(r[1].ok,false);assert.equal(m.requests[0].path,'/labels/statusv2');});
test('SEKO resource isolation, cancellation and manifest partial results',async()=>{const m=mock([result,{'SYNTHETIC-1':'Deleted'},{OutboundManifest:[{ManifestNumber:'M1',ManifestedConnotes:['SYNTHETIC-1'],ManifestContent:'dGVzdA=='}],InboundManifest:{InboundManifestNumber:'IN1',InboundManifestedConnotes:['SYNTHETIC-2']},UnManifestedConnotes:['other'],StatusCode:200}]);const c=createSEKO({...config,transport:m.transport});const s=await c.capabilities.shipments.create(input);await assert.rejects(createSEKO({...config,accountId:'other',transport:m.transport}).capabilities.shipments.cancel(s.ref),{code:'RESOURCE_VERSION_MISMATCH'});await c.capabilities.shipments.cancel(s.ref);const manifest=await c.capabilities.manifests.create([s.ref]);assert.equal(manifest.manifests.length,2);assert.equal(manifest.unmanifested[0],'other');assert.equal(m.requests[1].path,'/labels/delete');assert.equal(m.requests[2].path,'/v2/publishmanifestv4');});
test('SEKO multi-consignment creation is explicit, no silent first-result truncation',async()=>{const m=mock([{...result,Consignments:[...result.Consignments,{...result.Consignments[0],Connote:'SECOND'}]}]);const c=createSEKO({...config,transport:m.transport});await assert.rejects(c.capabilities.shipments.create({...input,parcels:[...input.parcels,...input.parcels]}),{code:'INVALID_REQUEST'});const rows=await c.capabilities.shipments.createConsignments({...input,parcels:[...input.parcels,...input.parcels]});assert.equal(rows.length,2);assert.equal(m.requests.length,1);});
test('ParcelPoint injected version profiles, optional operations and isolated refs',async()=>{const calls=[];const gateway={createDelivery:async()=>({id:'D1',labels:[{format:'pdf',content:{type:'base64',data:'dGVzdA=='}}]}),cancel:async id=>{calls.push(id);},findPoints:async()=>[{id:'P1',name:'Test point',address,services:['click_collect']} ]};const pp=createParcelPoint({accountId:'a',environment:'test',versions:{contractA:gateway,contractB:{createReturn:async()=>({id:'R1'})}},defaultVersion:'contractA'});const delivery={...input,service:'click_collect',servicePointId:'P1'};const shipment=await pp.capabilities.shipments.create(delivery);assert.equal(shipment.labels[0].source,'carrier');assert.equal((await pp.capabilities.locations.search({service:'click_collect'}))[0].id,'P1');assert.equal(pp.version('contractB').capabilities.shipments,undefined);const ret=await pp.version('contractB').capabilities.returns.create({...delivery,service:'return'});assert.equal(ret.ref.apiVersion,'contractB');await assert.rejects(pp.capabilities.shipments.cancel(ret.ref),{code:'RESOURCE_VERSION_MISMATCH'});await pp.capabilities.shipments.cancel(shipment.ref);assert.deepEqual(calls,['D1']);assert.throws(()=>pp.version('v99'),{code:'UNSUPPORTED_VERSION'});const registry=new OpenCarriers().register('parcelpoint',pp);assert.equal(registry.provider('parcelpoint').id,'parcelpoint');});

test('SEKO facade preserves inline labels and typed registry operations',async()=>{
 const m=mock([result,{'SYNTHETIC-1':'Deleted'}]);
 const carrier=createSEKO({...config,transport:m.transport});
 const api=new OpenCarriers().register('seko',carrier).provider('seko').version('omniparcel');
 assert.equal(api.createShipment,api.capabilities.shipments.create);
 assert.equal(api.createManifest,api.capabilities.manifests.create);
 assert.equal(api.getRatesDetailed,api.capabilities.rates.quoteDetailed);
 assert.equal(api.createLabels,undefined);
 const shipment=await api.createShipment(input);assert.equal(shipment.labels[0].content.data,'dGVzdA==');
 await carrier.cancelShipment(shipment.ref);assert.equal(m.requests.length,2);
});
test('ParcelPoint facade exposes only selected gateway operations',async()=>{
 const pp=createParcelPoint({accountId:'a',environment:'test',versions:{delivery:{createDelivery:async()=>({id:'D1'}),findPoints:async()=>[{id:'P1',name:'Test',address,services:['click_collect']}]},returns:{createReturn:async()=>({id:'R1'})}},defaultVersion:'delivery'});
 const data={...input,service:'click_collect',servicePointId:'P1'};
 const a=pp.version('delivery'),b=pp.version('returns');
 assert.equal(a.createReturn,undefined);assert.equal(b.createShipment,undefined);assert.equal(a.cancelShipment,undefined);
 assert.equal((await a.findServicePoints({service:'click_collect'}))[0].id,'P1');
 const [d,r]=await Promise.all([a.createShipment(data),b.createReturn({...data,service:'return'})]);
 assert.equal(d.ref.apiVersion,'delivery');assert.equal(r.ref.apiVersion,'returns');
 assert.equal(pp.defaultVersion,'delivery');
});
