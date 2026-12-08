import test from 'node:test';
import assert from 'node:assert/strict';
import {OpenCarriers,ShippingError} from '@opencarriers/core';
import {calendarDeliveryEstimate,writeFailure,normalizationFailure,cancellationFailure} from '@opencarriers/carrier-http';
import {createShipmentProvider} from '@opencarriers/sdk';
const json=v=>new Response(JSON.stringify(v),{headers:{'content-type':'application/json'}});
const rate={providerId:'a',serviceId:'s',total:{amount:'1.00',currency:'AUD'},quoteId:'native-booking-token'};
const ref={id:'S1',providerId:'a',apiFamily:'shipping',apiVersion:'v1'};
test('rate comparison retains provider booking token and rejects mismatched identity',async()=>{
 const p=new OpenCarriers().register('local',{id:'a',name:'A',getRates:async()=>[rate]}).register('foreign',{id:'b',name:'B',getRates:async()=>[rate]});
 const result=await p.compareRates([{provider:'local',request:{}},{provider:'foreign',request:{}}]);
 assert.equal(result.rates.length,1);assert.equal(result.failures[0].error.code,'INVALID_RESPONSE');assert.equal(p.selectRate(result,{strategy:'cheapest'}).rate.quoteId,'native-booking-token');
});
test('HTTP 408 after mutation is ambiguous and never automatically replayed',async()=>{
 const err=new ShippingError('PROVIDER_ERROR','timeout',{httpStatus:408});let calls=0;
 const p=new OpenCarriers().register('local',{id:'a',name:'A',createShipment:async()=>{calls++;throw err;}});
 const [r]=await p.createShipmentBatch([{id:'a',provider:'local',request:{}}]);assert.equal(r.error.outcomeUnknown,true);assert.equal(calls,1);
 assert.throws(()=>writeFailure(err,'a'),e=>e.context.outcomeUnknown===true);
 assert.throws(()=>cancellationFailure(err,ref),e=>e.context.outcomeUnknown===true&&e.context.resourceId==='S1');
});
test('unexpected normalization failures retain resource identity for reconciliation',()=>{
 assert.throws(()=>normalizationFailure(new TypeError('internal'),'a','S1'),e=>e.code==='INVALID_RESPONSE'&&e.context.outcomeUnknown&&e.context.resourceId==='S1');
});
test('delivery estimates use local calendar dates and reject invalid or negative dates',()=>{
 assert.deepEqual(calendarDeliveryEstimate('2026-12-31T23:30:00 GMT+11:00','2027-01-02T10:00:00'),{minDays:2,maxDays:2});
 assert.equal(calendarDeliveryEstimate('2026-02-30','2026-03-01'),undefined);assert.equal(calendarDeliveryEstimate('2026-12-09','2026-12-08'),undefined);assert.equal(calendarDeliveryEstimate(undefined,'2026-12-08'),undefined);
});
const post=body=>createShipmentProvider({provider:'postnl',config:{apiKey:'test',accountId:'a',transport:async()=>json(body)}});
const current=(code,desc,barcode='3STEST')=>({CurrentStatus:{Shipment:{Barcode:barcode,Status:{StatusCode:code,StatusDescription:desc,TimeStamp:'2026-12-08T10:00:00'}}}});
test('PostNL current status distinguishes delivery, collection and unknown',async()=>{
 for(const [code,desc,expected] of [['11','Delivered','delivered'],['12','Available at collection point','awaiting_collection'],['01','Pre-alerted','not_started'],['99','Unknown','unknown']])assert.equal((await post(current(code,desc)).trackShipment('3STEST')).status,expected);
 await assert.rejects(post(current('11','Delivered','OTHER')).trackShipment('3STEST'),{code:'INVALID_RESPONSE'});await assert.rejects(post({Warnings:[{}]}).trackShipment('3STEST'),{code:'INVALID_RESPONSE'});
});
test('PostNL complete status retains old and new events and recognizes locker event',async()=>{
 const payload={CompleteStatus:{Shipment:{Barcode:'3STEST',Status:{StatusCode:'11',StatusDescription:'Delivered',TimeStamp:'2026-12-08T10:00:00'},OldStatus:[{StatusCode:'01',StatusDescription:'Pre-alerted',TimeStamp:'2026-12-06T09:00:00'}],Event:[{Code:'J23',Description:'Available at locker',TimeStamp:'2026-12-08T10:00:00'}]}}};
 const result=await post(payload).trackShipment('3STEST',{detail:true});assert.equal(result.status,'awaiting_collection');assert.equal(result.events.length,3);assert.equal(result.events[0].providerCode,'J23');
});
test('MyDHL adds estimated delivery dates and proof-of-delivery native read',async()=>{
 const calls=[];const p=createShipmentProvider({provider:'dhl-express',config:{credentials:{apiKey:'x',apiSecret:'y',accountNumber:'a'},transport:async r=>{const u=new URL(r.url);calls.push(u.pathname);assert.equal(r.headers.get('authorization'),'Basic eDp5');if(u.pathname.endsWith('/rates'))return json({products:[{productCode:'P',totalPrice:[{currencyType:'BILLC',price:10,priceCurrency:'AUD'}],deliveryCapabilities:{estimatedDeliveryDateAndTime:'2026-12-10T10:00:00'}}]});assert.equal(u.searchParams.get('shipperAccountNumber'),'a');assert.equal(u.searchParams.get('content'),'epod-summary');return json({documents:[]});}}});
 const address={countryCode:'AU',locality:'Sydney',postalCode:'2000'};const rates=await p.getRates({from:address,to:address,parcels:[{weight:{value:1,unit:'kg'},dimensions:{length:1,width:1,height:1,unit:'cm'}}],plannedShippingDateAndTime:'2026-12-08T10:00:00 GMT+11:00',isCustomsDeclarable:false});
 assert.deepEqual(rates[0].estimatedDelivery,{minDays:2,maxDays:2});assert.deepEqual(await p.getProofOfDeliveryDetails('123',{content:'epod-summary'}),{documents:[]});assert.deepEqual(calls,['/mydhlapi/test/rates','/mydhlapi/test/shipments/123/proof-of-delivery']);
});
