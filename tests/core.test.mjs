import test from 'node:test';
import assert from 'node:assert/strict';
import { createVersionSelector, OpenCarriers, defineProvider } from '@opencarriers/core';
const factory = (version) => () => defineProvider({id:'synthetic',name:'Synthetic carrier',capabilities:{tracking:{track:async()=>version}},extensions:{version}});
test('version selection is immutable, concurrent and supports opaque IDs',async()=>{
  const p=createVersionSelector({v1:factory('v1'),v2:factory('v2'),'2026-01':factory('date')},'v1');
  const a=p.version('v1'), b=p.version('v2');
  assert.deepEqual(await Promise.all([a.capabilities.tracking.track(),b.capabilities.tracking.track(),p.default().capabilities.tracking.track()]),['v1','v2','v1']);
  assert.equal(p.version('2026-01').extensions.version,'date');
  assert.throws(()=>p.version('v99'),{code:'UNSUPPORTED_VERSION'});
  assert.deepEqual(p.supportedVersions,['v1','v2','2026-01']);
});
test('registry preserves aliases without mutating earlier registry',()=>{
  const original=new OpenCarriers();const a=factory('v1')();const b=factory('v2')();
  const registry=original.register('legacy',a).register('modern',b);
  assert.deepEqual(original.list(),[]);assert.equal(registry.provider('modern'),b);assert.equal(registry.provider('legacy'),a);
  assert.throws(()=>registry.register('modern',a),{code:'DUPLICATE_PROVIDER'});
  assert.throws(()=>registry.provider('missing'),{code:'UNKNOWN_PROVIDER'});
});

test('facade supports independent version profiles, custom methods and collision protection',async()=>{
 const {withFacade}=await import('@opencarriers/core');
 const make=v=>()=>{const p=factory(v)();return withFacade(p,{trackShipment:p.capabilities.tracking.track,customOperation:()=>v});};
 const selector=createVersionSelector({v1:make('v1'),v2:make('v2')},'v1');
 const a=selector.version('v1'),b=selector.version('v2');
 assert.deepEqual(await Promise.all([a.trackShipment(),b.trackShipment(),selector.default().trackShipment()]),['v1','v2','v1']);
 assert.equal(a.customOperation(),'v1');assert.equal(a.trackShipment,a.capabilities.tracking.track);assert.ok(Object.isFrozen(a));
 assert.throws(()=>withFacade(a,{id:()=>''}),{code:'INVALID_REQUEST'});
 assert.throws(()=>withFacade(a,{version:()=>''}),{code:'INVALID_REQUEST'});
});
