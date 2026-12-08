import test from 'node:test';
import assert from 'node:assert/strict';
import {createShipmentProvider,createShipmentProviderFactory,providerConstructors} from '@opencarriers/sdk';
import {defineProvider,withFacade} from '@opencarriers/core';

test('unified factory selects built-in facades without carrier network calls',()=>{
 const auspost=createShipmentProvider({provider:'australia-post',config:{credentials:{apiKey:'x',apiPassword:'x',accountNumber:'0000000001'},version:'v1'}});
 const seko=createShipmentProvider({provider:'seko',config:{accessKey:'x',accountId:'warehouse',currency:'AUD',version:'omniparcel'}});
 const pp=createShipmentProvider({provider:'parcelpoint',config:{accountId:'x',environment:'test',versions:{legacy:{},modern:{findPoints:async()=>[]}},defaultVersion:'legacy'}});
 assert.equal(auspost.id,'australia-post');assert.equal(typeof auspost.createLabels,'function');assert.equal(auspost.version('v1').apiVersion,'v1');
 assert.equal(seko.id,'seko');assert.equal(typeof seko.createShipment,'function');assert.equal(seko.createLabels,undefined);
 assert.equal(pp.findServicePoints,undefined);assert.equal(typeof pp.version('modern').findServicePoints,'function');
 assert.deepEqual(pp.supportedVersions,['legacy','modern']);
});
test('factory rejects invalid provider IDs, missing config and unknown versions',()=>{
 assert.throws(()=>createShipmentProvider({provider:'toString',config:{}}),{code:'UNKNOWN_PROVIDER'});
 assert.throws(()=>createShipmentProvider({provider:'seko'}),{code:'INVALID_REQUEST'});
 assert.throws(()=>createShipmentProvider({provider:'australia-post',config:{credentials:{apiKey:'x',apiPassword:'x',accountNumber:'0000000001'},version:'v99'}}),{code:'UNSUPPORTED_VERSION'});
});
test('custom factory registration is isolated, typed structurally, and extensible',()=>{
 const custom=(c)=>withFacade(defineProvider({id:'custom',name:'Custom',capabilities:{}}),{customOperation:()=>c.token});
 const entries={custom};const create=createShipmentProviderFactory(entries);delete entries.custom;
 assert.equal(create({provider:'custom',config:{token:'x'}}).customOperation(),'x');
 assert.throws(()=>create({provider:'seko',config:{}}),{code:'UNKNOWN_PROVIDER'});
 const combined=createShipmentProviderFactory({...providerConstructors,custom});assert.equal(combined({provider:'custom',config:{token:'y'}}).customOperation(),'y');
 assert.throws(()=>createShipmentProvider({provider:'custom',config:{}}),{code:'UNKNOWN_PROVIDER'});
});
