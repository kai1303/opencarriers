import test from 'node:test';
import assert from 'node:assert/strict';
import { createAustraliaPost } from '@opencarriers/australia-post';
import { createAustraliaPostV1 } from '@opencarriers/australia-post/shipping/v1';
const config={credentials:{apiKey:'synthetic-key',apiPassword:'synthetic-password',accountNumber:'0000000001'}};
const address={countryCode:'AU',locality:'Melbourne',region:'VIC',postalCode:'3000',lines:['1 Example Street'],name:'Example Sender'};
const input={from:address,to:{...address,locality:'Sydney',region:'NSW',postalCode:'2000'},serviceId:'TEST1',reference:'order-demo',parcels:[{weight:{value:750,unit:'g'},dimensions:{length:200,width:100,height:50,unit:'mm'}}]};
const nativeShipment={shipment_id:'demo-shipment',shipment_reference:'order-demo',shipment_summary:{total_cost:12.34,total_gst:1.12,status:'Created'},items:[{item_id:'demo-parcel',tracking_details:{article_id:'article-demo',consignment_id:'consignment-demo'}}]};
function fake(fn){const requests=[];const transport=async req=>{requests.push(req);return fn(req);};return {requests,transport};}
const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'content-type':'application/json'}});
test('default and explicit v1; unsupported runtime version rejected',()=>{
 const p=createAustraliaPost(config);assert.equal(p.apiVersion,'v1');assert.equal(p.version('v1').apiVersion,'v1');assert.deepEqual(p.supportedVersions,['v1']);assert.throws(()=>p.version('v2'),{code:'UNSUPPORTED_VERSION'});assert.throws(()=>createAustraliaPost({...config,version:'v2'}),{code:'UNSUPPORTED_VERSION'});assert.equal(createAustraliaPostV1(config).apiVersion,'v1');
});
test('create maps units, addresses and identifiers with testbed and auth headers',async()=>{
 const {requests,transport}=fake(async req=>{const body=await req.json();assert.equal(body.shipments[0].items[0].weight,0.75);assert.equal(body.shipments[0].items[0].length,20);assert.equal(body.shipments[0].from.suburb,'Melbourne');assert.equal(body.shipments[0].shipment_reference,'order-demo');return json({shipments:[nativeShipment]},201);});
 const p=createAustraliaPost({...config,transport});const shipment=await p.capabilities.shipments.create(input);assert.equal(shipment.ref.apiVersion,'v1');assert.equal(shipment.parcels[0].identifiers.length,2);assert.deepEqual(shipment.total,{amount:'12.34',currency:'AUD'});assert.equal(requests[0].url,'https://digitalapi.auspost.com.au/test/shipping/v1/shipments');assert.equal(requests[0].headers.get('account-number'),'0000000001');assert.equal(requests[0].headers.get('authorization'),'Basic '+btoa('synthetic-key:synthetic-password'));
});
test('quote uses shipment-level pricing and explicit service',async()=>{
 const {requests,transport}=fake(()=>json({shipments:[nativeShipment]}));const p=createAustraliaPost({...config,transport,environment:'production'});const result=await p.capabilities.rates.quote(input);assert.equal(result[0].total.amount,'12.34');assert.equal(requests[0].url,'https://digitalapi.auspost.com.au/shipping/v1/prices/shipments');await assert.rejects(p.capabilities.rates.quote({...input,serviceId:undefined}),{code:'INVALID_REQUEST'});assert.equal(requests.length,1);
});
test('retrieve and cancel enforce resource version, environment and account',async()=>{
 const {requests,transport}=fake(req=>req.method==='DELETE'?new Response(null,{status:200}):json({shipments:[nativeShipment]}));const p=createAustraliaPost({...config,transport});const s=await p.capabilities.shipments.create(input);assert.equal((await p.capabilities.shipments.get(s.ref)).ref.id,'demo-shipment');await p.capabilities.shipments.cancel(s.ref);assert.equal(requests[2].method,'DELETE');await assert.rejects(p.capabilities.shipments.cancel({...s.ref,apiVersion:'v2'}),{code:'RESOURCE_VERSION_MISMATCH'});const prod=createAustraliaPost({...config,transport,environment:'production'});await assert.rejects(prod.capabilities.shipments.cancel(s.ref),{code:'RESOURCE_VERSION_MISMATCH'});const other=createAustraliaPost({...config,credentials:{...config.credentials,accountNumber:'0000000002'},transport});await assert.rejects(other.capabilities.shipments.cancel(s.ref),{code:'RESOURCE_VERSION_MISMATCH'});assert.equal(requests.length,3);
});
test('tracking batch keeps partial errors and nested articles',async()=>{
 const {transport}=fake(()=>json({tracking_results:[{tracking_id:'good',trackable_items:[{items:[{article_id:'article-demo',status:'Delivered',events:[{description:'Delivered',date:'2026-01-01T10:00:00+11:00'}]}]}]},{tracking_id:'bad',errors:[{code:'TEST_ERROR',name:'Invalid tracking ID'}]}]}));const p=createAustraliaPost({...config,transport});const result=await p.capabilities.tracking.trackBatch(['good','bad','missing']);assert.equal(result[0].data.status,'delivered');assert.equal(result[0].data.events[0].articleId,'article-demo');assert.equal(result[1].error.code,'TEST_ERROR');assert.equal(result[2].error.code,'MISSING_RESULT');await assert.rejects(p.capabilities.tracking.track('bad'),{code:'PROVIDER_ERROR'});
});
test('rate limit is explicit and unsafe writes are never retried',async()=>{
 const {requests,transport}=fake(()=>new Response(JSON.stringify({errors:[{error_code:'API_002'}]}),{status:429,headers:{'retry-after':'60'}}));const p=createAustraliaPost({...config,transport});await assert.rejects(p.capabilities.tracking.track('a'),e=>e.code==='RATE_LIMITED'&&e.context.retryAfter==='60');assert.equal(requests.length,1);let attempts=0;const bad=createAustraliaPost({...config,transport:async()=>{attempts++;throw new Error('network');}});await assert.rejects(bad.capabilities.shipments.create(input),e=>e.code==='NETWORK_ERROR'&&e.context.outcomeUnknown===true);assert.equal(attempts,1);
});
test('native client exposes label and manifest calls and rejects off-host URLs',async()=>{
 const {requests,transport}=fake(()=>json({}));const client=createAustraliaPost({...config,transport}).extensions.client;await client.createLabels({shipments:[]});await client.getLabel('request');await client.createOrderFromShipments({shipments:[]});assert.deepEqual(requests.map(r=>[r.method,new URL(r.url).pathname]),[['POST','/test/shipping/v1/labels'],['GET','/test/shipping/v1/labels/request'],['PUT','/test/shipping/v1/orders']]);await assert.rejects(client.request('GET','https://untrusted.example/'),{code:'INVALID_REQUEST'});assert.equal(requests.length,3);
});
test('Australia Post marks a booking HTTP 408 uncertain and only sends it once',async()=>{
 const {requests,transport}=fake(()=>json({},408));
 const p=createAustraliaPost({...config,transport});
 await assert.rejects(p.createShipment(input),error=>error.context.httpStatus===408&&error.context.outcomeUnknown===true);
 assert.equal(requests.length,1);
 await assert.rejects(p.getRates(input),error=>error.context.httpStatus===408&&error.context.outcomeUnknown!==true);
});

test('Australia Post retains the shipment ID when booked shipment data cannot be decoded',async()=>{
 const {requests,transport}=fake(()=>json({shipments:[{shipment_id:'demo-shipment'}]},201));
 const p=createAustraliaPost({...config,transport});
 for(const book of [p.createShipment,p.prepareCustomLabels]){
   await assert.rejects(book(input),error=>error.code==='INVALID_RESPONSE'&&error.context.outcomeUnknown===true&&error.context.resourceId==='demo-shipment');
 }
 assert.equal(requests.length,2);
});

test('Australia Post marks an unrecognizable successful booking response uncertain',async()=>{
 const p=createAustraliaPost({...config,transport:async()=>json({},201)});
 await assert.rejects(p.createShipment(input),error=>error.code==='INVALID_RESPONSE'&&error.context.outcomeUnknown===true&&error.context.resourceId===undefined);
});
test('invalid input never dispatches and credentials are snapshotted',async()=>{
 const cfg=structuredClone(config);const {requests,transport}=fake(()=>json({shipments:[nativeShipment]}));const p=createAustraliaPost({...cfg,transport});cfg.credentials.accountNumber='0000000009';await assert.rejects(p.capabilities.shipments.create({...input,parcels:[]}),{code:'INVALID_REQUEST'});await p.version('v1').capabilities.shipments.create(input);assert.equal(requests[0].headers.get('account-number'),'0000000001');
});

test('label jobs support selected parcels, pending to available, and version isolation',async()=>{
 const {requests,transport}=fake(async req=>{if(req.method==='POST'){const body=await req.json();assert.equal(body.preferences[0].format,'PDF');assert.deepEqual(body.shipments,[{shipment_id:'shipment-label',items:[{item_id:'parcel-label'}]}]);assert.equal(body.wait_for_label_url,false);return json({labels:[{request_id:'label-job',status:'PENDING',shipment_ids:['shipment-label']}]});}return json({labels:[{request_id:'label-job',status:'AVAILABLE',url:'https://labels.example.invalid/document.pdf'}]});});
 const p=createAustraliaPost({...config,transport});const ref={id:'shipment-label',providerId:'australia-post',apiFamily:'shipping',apiVersion:'v1',accountScope:p.extensions.client.accountScope};
 const [job]=await p.capabilities.labels.create({targets:[{shipment:ref,parcelIds:['parcel-label']}],format:'pdf',groups:[{group:'Parcel Post',layout:'A4-1pp',branded:true}]});assert.equal(job.status,'pending');const done=await p.capabilities.labels.get(job);assert.equal(done.status,'completed');assert.equal(done.document.source,'carrier');assert.equal(done.document.content.url,'https://labels.example.invalid/document.pdf');await assert.rejects(p.capabilities.labels.get({...job,ref:{...job.ref,apiVersion:'v2'}}),{code:'RESOURCE_VERSION_MISMATCH'});assert.equal(requests.length,2);
});
test('custom labels explicitly request native metadata and allow injected rendering',async()=>{
 const {renderLabels}=await import('@opencarriers/core');const {requests,transport}=fake(async req=>{const body=await req.json();assert.equal(body.shipments[0].generate_label_metadata,true);return json({shipments:[{...nativeShipment,items:[{...nativeShipment.items[0],label_metadata:{article_id:'synthetic-article',consignment_id:'synthetic-consignment',barcode_id:'synthetic-barcode',extra_field:'preserved'}}]}]});});const p=createAustraliaPost({...config,transport});const prepared=await p.capabilities.customLabels.prepare(input);assert.equal(prepared.metadata[0].data.extra_field,'preserved');const result=await renderLabels(prepared,{id:'test',version:'1',async render(data){assert.equal(data.metadata[0].data.barcode_id,'synthetic-barcode');return [{format:'svg',source:'custom',shipmentRefs:[data.shipment.ref],content:{type:'text',data:'<svg>TEST ONLY</svg>'}}];}});assert.equal(result[0].source,'custom');assert.equal(requests.length,1);
});

test('Australia Post facade works on factory, explicit version and direct import',async()=>{
 const {requests,transport}=fake(()=>json({shipments:[nativeShipment]}));
 const p=createAustraliaPost({...config,transport});
 for(const api of [p,p.version('v1'),createAustraliaPostV1({...config,transport})]){
   assert.equal(api.createShipment,api.capabilities.shipments.create);
   assert.equal(api.createLabels,api.capabilities.labels.create);
   assert.equal(api.getLabel,api.capabilities.labels.get);
   assert.equal(api.prepareCustomLabels,api.capabilities.customLabels.prepare);
   assert.equal((await api.createShipment(input)).ref.id,'demo-shipment');
 }
 assert.equal(requests.length,3);
});
