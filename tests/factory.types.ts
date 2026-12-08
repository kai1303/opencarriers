import { createShipmentProvider, createShipmentProviderFactory } from '@opencarriers/sdk';
import { defineProvider, withFacade } from '@opencarriers/core';
import type { SekoShipmentRequest } from '@opencarriers/seko';
declare const request:SekoShipmentRequest;
const seko=createShipmentProvider({provider:'seko',config:{accessKey:'x',accountId:'au',currency:'AUD',version:'omniparcel'}});
seko.createShipment(request).then(s=>s.labels);
seko.version('omniparcel');
// @ts-expect-error unknown SEKO API profile
seko.version('v1');
// @ts-expect-error SEKO returns labels on creation, not via this method
seko.createLabels({});
const auspost=createShipmentProvider({provider:'australia-post',config:{credentials:{apiKey:'x',apiPassword:'x',accountNumber:'0000000001'},version:'v1'}});
auspost.version('v1').createShipment(request);
// @ts-expect-error unsupported provider
createShipmentProvider({provider:'unknown',config:{}});
// @ts-expect-error wrong provider-specific configuration
createShipmentProvider({provider:'seko',config:{credentials:{apiKey:'x',apiPassword:'x',accountNumber:'0000000001'}}});
// @ts-expect-error invalid version selection
createShipmentProvider({provider:'australia-post',config:{credentials:{apiKey:'x',apiPassword:'x',accountNumber:'0000000001'},version:'v2'}});
const pp=createShipmentProvider({provider:'parcelpoint',config:{accountId:'x',environment:'test',versions:{legacy:{},modern:{}},defaultVersion:'legacy'}});
pp.version('modern');
// @ts-expect-error unknown gateway profile
pp.version('unknown');
// @ts-expect-error profile not in inferred versions
createShipmentProvider({provider:'parcelpoint',config:{accountId:'x',environment:'test',versions:{legacy:{}},defaultVersion:'wrong'}});
const custom=createShipmentProviderFactory({custom:(c:{token:string})=>withFacade(defineProvider({id:'custom',name:'Custom',capabilities:{}}),{customOperation:()=>c.token})});
custom({provider:'custom',config:{token:'x'}}).customOperation();
// @ts-expect-error unknown provider
custom({provider:'seko',config:{token:'x'}});
// @ts-expect-error token is required
custom({provider:'custom',config:{}});
const interparcel=createShipmentProvider({provider:'interparcel',config:{apiKey:'x',accountId:'x',version:'orders-v2'}});
interparcel.version('orders-v1').getRates(request);
// @ts-expect-error unsupported carrier version
interparcel.version('v99');
// @ts-expect-error booking requires payment, declared value and pickup details
interparcel.createShipment(request);
const border=createShipmentProvider({provider:'border-express',config:{credentials:{clientId:'x',clientSecret:'x'},accountId:'x',environment:'test'}});
border.trackShipment('123');
border.getProofOfDelivery('123');
// @ts-expect-error not implemented for Border Express
border.createShipment(request);
// @ts-expect-error wrong credentials for Border Express
createShipmentProvider({provider:'border-express',config:{apiKey:'x',accountId:'x',environment:'test'}});
const dhl=createShipmentProvider({provider:'dhl-express',config:{credentials:{apiKey:'a',apiSecret:'b',accountNumber:'123'}}});
dhl.version('mydhl').trackShipment('123');
// @ts-expect-error unknown DHL version
dhl.version('v2');
// @ts-expect-error explicit DHL shipment-specific parameters required
dhl.createShipment(request);
const fedex=createShipmentProvider({provider:'fedex',config:{credentials:{clientId:'a',clientSecret:'b',accountNumber:'123'}}});
fedex.trackShipments(['123']);
// @ts-expect-error required shipment options missing
fedex.createShipment(request);
const ups=createShipmentProvider({provider:'ups',config:{credentials:{clientId:'a',clientSecret:'b',accountNumber:'123'},version:'rating-v2409'}});
ups.getRates(request);
// @ts-expect-error unknown UPS profile
ups.version('mydhl');

// Positive type inference and carrier-specific format validation.
import type {CreateShipmentRequest, CustomsDeclaration, ShipmentWithLabels} from '@opencarriers/core';
declare const basicShipment:CreateShipmentRequest;
declare const customs:CustomsDeclaration & {incoterm:'DAP'};
const fxResult:Promise<ShipmentWithLabels>=fedex.createShipment({...basicShipment,shipDateStamp:'2026-12-09',pickupType:'USE_SCHEDULED_PICKUP',labelFormat:'pdf'});
const upsResult:Promise<ShipmentWithLabels>=ups.version('rating-v2409').createShipment({...basicShipment,labelFormat:'zpl'});
// @ts-expect-error UPS cannot request PDF through normalized ship method
ups.createShipment({...basicShipment,labelFormat:'pdf'});
// @ts-expect-error FedEx does not support GIF in this adapter
fedex.createShipment({...basicShipment,shipDateStamp:'2026-12-09',pickupType:'USE_SCHEDULED_PICKUP',labelFormat:'gif'});
const dhlBase={...basicShipment,plannedShippingDateAndTime:'2026-12-09T10:00:00 GMT+11:00',description:'Goods'};
dhl.createShipment({...dhlBase,isCustomsDeclarable:true,customs,requestCommercialInvoice:true}).then(x=>x.documents);
// @ts-expect-error customs required when declarable
 dhl.createShipment({...dhlBase,isCustomsDeclarable:true});
// @ts-expect-error DDP requires explicit duties account
 dhl.createShipment({...dhlBase,isCustomsDeclarable:true,customs:{...customs,incoterm:'DDP'}});
// @ts-expect-error non-declarable shipments cannot carry customs fields
 dhl.createShipment({...dhlBase,isCustomsDeclarable:false,customs});
const fxIntl = fedex.createShipment({...basicShipment,shipDateStamp:'2026-12-09',pickupType:'USE_SCHEDULED_PICKUP',labelFormat:'pdf',customs:{...customs,purpose:'sale'},dutyAccountNumber:'recipient-account'});
// @ts-expect-error customs billing is required
fedex.createShipment({...basicShipment,shipDateStamp:'2026-12-09',pickupType:'USE_SCHEDULED_PICKUP',labelFormat:'pdf',customs:{...customs,purpose:'sale'}});
ups.createShipment({...basicShipment,labelFormat:'gif',customs:{...customs,purpose:'sale'},dutyAccountNumber:'recipient-account',dutyAccountPostalCode:'1234'});
// @ts-expect-error DAP requires recipient billing postcode
ups.createShipment({...basicShipment,labelFormat:'gif',customs:{...customs,purpose:'sale'},dutyAccountNumber:'recipient-account'});
// Cancellation and recovery preserve carrier-specific typed references.
async function lifecycleTypeChecks() {
 const f=await fedex.createShipment({...basicShipment,shipDateStamp:'2026-12-09',pickupType:'USE_SCHEDULED_PICKUP',labelFormat:'pdf'});
 await fedex.cancelShipment(f.ref);
 const u=await ups.createShipment({...basicShipment,labelFormat:'gif'});
 await ups.cancelShipment(u.ref);
 await ups.getLabel(u.ref,u.trackingNumber,'gif');
 // @ts-expect-error UPS recovery does not implement PDF
 await ups.getLabel(u.ref,u.trackingNumber,'pdf');
 // @ts-expect-error generic UPS reference lacks required FedEx cancellation metadata
 await fedex.cancelShipment(u.ref);
}
