import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createShipmentProvider as selective } from '@opencarriers/sdk/seko';
import { createShipmentProvider as lazy } from '@opencarriers/sdk/lazy';
const carriers=['asendia','bpost','chronopost','dhl-express-xml','dhl-poland','dpd-benelux','dpd-meta','gls-group','hermes-hsi','landmark','parcelone','austrian-post','purolator','smartkargo','spring','teleship','usps-international','allied-express','allied-express-local','amazon-shipping','asendia-us','boxknight','canpar','easyship','eshipper','freightcom','geodis','hay-post','locate2u','nationex','roadie','sapient','tge','tnt','veho','zoom2u','sendle','easypost','shipengine','dhl-universal','la-poste','aramex','gls-ca','open-logistics','ghtk','ghn','evri','jt-express-id','colissimo','ninja-van','postnl','royal-mail','canada-post','usps','australia-post','seko','parcelpoint','interparcel','border-express','dhl-express','fedex','ups','aramex-au','sherpa','couriersplease','dhl-paket','gls-de','dpd-de','hermes-de','deutsche-post','dhl-freight'];
const sekoConfig={provider:'seko',config:{accessKey:'fake',accountId:'test',currency:'AUD'}};
const fedexConfig={provider:'fedex',config:{credentials:{clientId:'fake',clientSecret:'fake',accountNumber:'test'}}};
function loaded(source){
  const r=spawnSync(process.execPath,['--no-warnings','--experimental-loader','./tests/module-load-hook.mjs','--input-type=module','-e',source],{encoding:'utf8',timeout:15000});
  assert.equal(r.status,0,r.stderr||String(r.error));
  return new Set(r.stderr.split('\n').filter(x=>x.startsWith('OS_MODULE:')).map(x=>x.slice(10)));
}
function expectCarriers(modules, expected){
  assert.deepEqual([...modules].filter(x=>carriers.includes(x)).sort(),[...expected].sort());
  assert(!modules.has('labels')); assert(!modules.has('label-editor'));
}
for(const carrier of carriers) test(`selective entry ${carrier} loads no other carrier`,()=>{
  expectCarriers(loaded(`import {createShipmentProvider} from '@opencarriers/sdk/${carrier}'; if(typeof createShipmentProvider!=='function') throw Error('missing factory')`),[carrier]);
});
test('full SDK remains backward compatible and eagerly loads all registered carriers',()=>expectCarriers(loaded(`import '@opencarriers/sdk'`),carriers));
test('lazy entry loads no carrier until selected',()=>expectCarriers(loaded(`import '@opencarriers/sdk/lazy'`),[]));
test('lazy entry loads only requested carrier',()=>expectCarriers(loaded(`import {createShipmentProvider} from '@opencarriers/sdk/lazy'; await createShipmentProvider(${JSON.stringify(sekoConfig)})`),['seko']));
test('multiple lazy providers load independently',()=>expectCarriers(loaded(`import {createShipmentProvider} from '@opencarriers/sdk/lazy'; await Promise.all([createShipmentProvider(${JSON.stringify(sekoConfig)}),createShipmentProvider(${JSON.stringify(fedexConfig)})])`),['seko','fedex']));
test('direct version and selected registry isolate dependencies',()=>{
  expectCarriers(loaded(`import '@opencarriers/australia-post/shipping/v1'`),['australia-post']);
  expectCarriers(loaded(`import {createShipmentProviderFactory} from '@opencarriers/core'; import {createSEKO} from '@opencarriers/seko'; import {createFedEx} from '@opencarriers/fedex'; createShipmentProviderFactory({seko:createSEKO,fedex:createFedEx})`),['seko','fedex']);
});
test('label engine loads independently',()=>{const m=loaded(`import '@opencarriers/labels'`);assert(m.has('labels'));assert(!m.has('label-editor'));assert(!carriers.some(x=>m.has(x)));});
test('selective and lazy factories preserve facade and version selection',async()=>{
 const a=selective(sekoConfig), b=await lazy(sekoConfig); assert.equal(typeof a.createShipment,'function');assert.equal(typeof b.createShipment,'function');assert.notEqual(a,b);assert.equal(b.version('omniparcel').apiVersion,a.version('omniparcel').apiVersion);
 const [c,d]=await Promise.all([lazy(sekoConfig),lazy(sekoConfig)]);assert.notEqual(c,d);
 assert.throws(()=>selective(fedexConfig),{code:'UNKNOWN_PROVIDER'});
 await assert.rejects(lazy({provider:'constructor',config:{}}),{code:'UNKNOWN_PROVIDER'});
 await assert.rejects(lazy({provider:'seko'}),{code:'INVALID_REQUEST'});
 await assert.rejects(lazy({...sekoConfig,config:{...sekoConfig.config,version:'v99'}}),{code:'UNSUPPORTED_VERSION'});
});
