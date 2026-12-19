import {OpenCarriers} from '@opencarriers/core';
import {createShipmentProvider} from '@opencarriers/sdk';
import type {Rate,Shipment} from '@opencarriers/core';
const a={id:'a',name:'A',getRates:async (i:{postalCode:string}):Promise<Rate[]>=>[],createShipment:async (i:{orderId:string}):Promise<Shipment>=>({ref:{id:i.orderId,providerId:'a',apiFamily:'ship',apiVersion:'v1'},parcels:[]})};
const b={id:'b',name:'B',getRates:async (i:{weight:number}):Promise<Rate[]>=>[]};
const registry=new OpenCarriers().register('local',a).register('other',b);
registry.compareRates([{provider:'local',request:{postalCode:'3000'}},{provider:'other',request:{weight:1}}]);
// @ts-expect-error carrier-specific rate input must match alias
registry.compareRates([{provider:'local',request:{weight:1}}]);
// @ts-expect-error alias not registered
registry.compareRates([{provider:'unknown',request:{weight:1}}]);
registry.createShipmentBatch([{provider:'local',id:'1',request:{orderId:'1'}}]);
// @ts-expect-error read-only provider must not appear in booking jobs
registry.createShipmentBatch([{provider:'other',id:'1',request:{orderId:'1'}}]);
const usps=createShipmentProvider({provider:'usps',config:{credentials:{clientId:'x',clientSecret:'x'},accountId:'x'}});
usps.trackShipment('12345678');
// @ts-expect-error no native USPS booking yet
usps.createShipment({});
// @ts-expect-error unsupported carrier API version
usps.version('v99');

// Carrier-native rate data and alias discrimination survive comparison and selection.
const typed = new OpenCarriers().register('quoted', {id:'q',name:'Q',getRates:async (_: {}) => [{providerId:'q',serviceId:'s',total:{amount:'1',currency:'AUD'},quoteId:'q123'}]}).register('other',b);
async function checkQuote(){
 const result=await typed.compareRates([{provider:'quoted',request:{}},{provider:'other',request:{weight:1}}]);
 const selected=typed.selectRate(result,{strategy:'cheapest'});
 if(selected?.provider==='quoted'){const quote:string=selected.rate.quoteId;void quote;}
 if(selected?.provider==='other'){
  // @ts-expect-error other provider does not promise booking tokens
  selected.rate.quoteId;
 }
 typed.selectRate(result,{strategy:rates=>rates.find(x=>x.provider==='quoted'&&x.rate.quoteId==='q123')});
}
void checkQuote;

const ghn = createShipmentProvider({ provider: 'ghn', config: { token: 'test', shopId: 1 } });
const ghnVersion = ghn.version('shipping-v2');
ghnVersion.getShipmentByReference('test-42');
// @ts-expect-error GHN exposes only its documented shipping profile
ghn.version('v1');
// @ts-expect-error GHN requires a numeric shop ID
createShipmentProvider({ provider: 'ghn', config: { token: 'test', shopId: '1' } });

const ghtk = createShipmentProvider({ provider: 'ghtk', config: { token: 'test', partnerCode: 'test-partner', accountId: 'test-shop' } });
ghtk.version('open-api').getShipmentByReference('test-42');
// @ts-expect-error GHTK exposes its Open API profile
ghtk.version('v2');
// @ts-expect-error GHTK scopes resources to an account even when the partner code is shared
createShipmentProvider({ provider: 'ghtk', config: { token: 'test', partnerCode: 'test-partner' } });

const openLogistics = createShipmentProvider({
  provider: 'open-logistics',
  config: { baseUrl: 'https://shipping.example.test', apiKey: 'sk_test_x', accountId: 'test' }
});
openLogistics.version('draft-0.1').getShipment('shp_fixture');
// @ts-expect-error Open Logistics purchases require a scoped rate and an idempotency key
openLogistics.createShipment({ rate: 'rate_fixture' });

type GHNBooking = Parameters<typeof ghn.createShipment>[0];
declare const ghnFields: Omit<GHNBooking, 'reference' | 'idempotencyKey'>;
ghn.createShipment({ ...ghnFields, idempotencyKey: 'merchant-42' });
ghn.createShipment({ ...ghnFields, reference: 'merchant-42' });
// @ts-expect-error GHN needs a reference or a caller-provided key
ghn.createShipment(ghnFields);
type GHTKBooking = Parameters<typeof ghtk.createShipment>[0];
declare const ghtkFields: Omit<GHTKBooking, 'reference' | 'idempotencyKey'>;
new OpenCarriers().register('warehouse', ghtk).createShipmentBatch([
  { id: 'job', provider: 'warehouse', request: { ...ghtkFields, idempotencyKey: 'merchant-42' } }
]);
declare const logisticsRef: import('@opencarriers/core').ResourceRef;
openLogistics.cancelShipment(logisticsRef, { idempotencyKey: 'void-42' });
openLogistics.cancelShipment(logisticsRef, 'void-42');
// @ts-expect-error voids always require a key
openLogistics.cancelShipment(logisticsRef, {});

const roadieNative = createShipmentProvider({ provider: 'roadie', config: {
  accountId: 'a', environment: 'test', baseUrl: 'https://example.test', credentials: { accessToken: 'x' }
} });
roadieNative.native.trackShipment({ params: { shipmentId: 'A' } });
// @ts-expect-error native clients require the correct path identifiers
roadieNative.native.trackShipment({ params: { trackingNumber: 'A' } });
// @ts-expect-error no normalized purchase on the native client
roadieNative.createShipment({});
// @ts-expect-error JSON body required
roadieNative.native.createShipment({});
const universal = createShipmentProvider({ provider: 'dhl-universal', config: {
  accountId: 'a', apiKey: 'x', environment: 'production'
} });
universal.version('unified-tracking').trackShipment('123');
// @ts-expect-error tracking-only
universal.createShipment({});
const epHub = createShipmentProvider({ provider: 'easypost', config: {
  accountId: 'a', environment: 'test', apiKey: 'EZTK_test'
} });
// @ts-expect-error a rate must be selected explicitly
epHub.createShipment({ serviceId: 'S' });
