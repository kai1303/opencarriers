import { createShipmentProvider as sekoFactory } from '@opencarriers/sdk/seko';
import { createShipmentProvider as fedexFactory } from '@opencarriers/sdk/fedex';
import { createShipmentProvider as parcelFactory } from '@opencarriers/sdk/parcelpoint';
import { createShipmentProvider as lazyFactory } from '@opencarriers/sdk/lazy';
import { createAustraliaPostV1 } from '@opencarriers/australia-post/shipping/v1';
const seko = sekoFactory({provider:'seko',config:{accessKey:'x',accountId:'x',currency:'AUD',version:'omniparcel'}});
seko.trackShipment('abc');
// @ts-expect-error other carriers cannot enter the selective factory
sekoFactory({provider:'fedex',config:{credentials:{clientId:'x',clientSecret:'x',accountNumber:'x'}}});
// @ts-expect-error invalid version
sekoFactory({provider:'seko',config:{accessKey:'x',accountId:'x',currency:'AUD',version:'v99'}});
const fedex=fedexFactory({provider:'fedex',config:{credentials:{clientId:'x',clientSecret:'x',accountNumber:'x'}}});
fedex.trackShipments(['abc']);
// @ts-expect-error shipment input required
fedex.createShipment({});
const pp=parcelFactory({provider:'parcelpoint',config:{accountId:'x',environment:'test',versions:{legacy:{},modern:{}},defaultVersion:'legacy'}});
pp.version('modern');
// @ts-expect-error unknown profile
pp.version('v99');
// @ts-expect-error invalid default
parcelFactory({provider:'parcelpoint',config:{accountId:'x',environment:'test',versions:{legacy:{}},defaultVersion:'modern'}});
async function testLazy(){
  const p=await lazyFactory({provider:'seko',config:{accessKey:'x',accountId:'x',currency:'AUD'}});
  p.trackShipment('x');
  // @ts-expect-error unsupported version
  p.version('v2');
  const f=await lazyFactory({provider:'fedex',config:{credentials:{clientId:'x',clientSecret:'x',accountNumber:'x'}}});
  f.trackShipments(['x']);
  // @ts-expect-error FedEx requires shipment options
  f.createShipment({});
  const pp=await lazyFactory({provider:'parcelpoint',config:{accountId:'x',environment:'test',versions:{legacy:{},modern:{}},defaultVersion:'legacy'}});
  pp.version('modern');
  // @ts-expect-error unknown profile
  pp.version('v99');
  // @ts-expect-error invalid default
  await lazyFactory({provider:'parcelpoint',config:{accountId:'x',environment:'test',versions:{legacy:{}},defaultVersion:'modern'}});
  // @ts-expect-error unknown provider
  await lazyFactory({provider:'unknown',config:{}});
}
createAustraliaPostV1({credentials:{apiKey:'x',apiPassword:'x',accountNumber:'123'}});
import {createShipmentProvider as dhlPaketFactory} from '@opencarriers/sdk/dhl-paket';
import {createShipmentProvider as glsFactory} from '@opencarriers/sdk/gls-de';
const de=dhlPaketFactory({provider:'dhl-paket',config:{credentials:{apiKey:'x',apiSecret:'x',username:'x',password:'x'},billingNumber:'11111111110101',accountId:'x'}});
de.version('shipping-v2');
// @ts-expect-error DHL Express is a different integration
 de.version('mydhl');
// @ts-expect-error no normalized rate operation
 de.getRates({});
const gls=glsFactory({provider:'gls-de',config:{accountId:'x',contactId:'x',baseUrl:'https://example.test',environment:'test',credentials:{username:'x',password:'x'}}});
gls.getProofOfDelivery('x');
// @ts-expect-error unknown ShipIT profile
 gls.version('v99');
// @ts-expect-error require explicit environment
 glsFactory({provider:'gls-de',config:{accountId:'x',contactId:'x',baseUrl:'https://example.test',credentials:{username:'x',password:'x'}}});

import {createShipmentProvider as hermesFactory} from '@opencarriers/sdk/hermes-de';
import {createShipmentProvider as dpdFactory} from '@opencarriers/sdk/dpd-de';
const hermesPointProvider=hermesFactory({provider:'hermes-de',config:{apiKey:'key',accountId:'a',environment:'test',baseUrl:'https://example.test',version:'psf-v3'}});
const dpdCloudProvider=dpdFactory({provider:'dpd-de',config:{credentials:{partnerName:'partner',partnerToken:'token',cloudUserId:1,userToken:'token'},accountId:'a',environment:'test',decodeSoap:()=>({Ack:true}),version:'cloud-soap-v1'}});
if(false){
 hermesPointProvider.findServicePoints({address:'Berlin',kind:'locker'});
 // @ts-expect-error choose one search mode
 hermesPointProvider.findServicePoints({address:'Berlin',latitude:52.5,longitude:13.4});
 // @ts-expect-error PSF has no shipping capability
 hermesPointProvider.createShipment({});
 // @ts-expect-error wrong version
 dpdCloudProvider.version('psf-v3');
 dpdCloudProvider.trackShipment('123',{deliveryPostalCode:'10115'});
 // @ts-expect-error invalid tracking postcode type
 dpdCloudProvider.trackShipment('123',{deliveryPostalCode:10115});
}

import {createShipmentProvider as postFactory} from '@opencarriers/sdk/deutsche-post';
import {createShipmentProvider as freightFactory} from '@opencarriers/sdk/dhl-freight';
const post=postFactory({provider:'deutsche-post',config:{apiKey:'x',accountId:'a',environment:'production'}});
const freight=freightFactory({provider:'dhl-freight',config:{apiKey:'x',accountId:'a',environment:'production'}});
if(false){
 post.getProducts(); freight.trackShipment('FRT-1');
 // @ts-expect-error no postage purchase yet
 post.createShipment({});
 // @ts-expect-error no freight booking yet
 freight.createShipment({});
 // @ts-expect-error invalid profile
 freight.version('products-v1');
 de.findServicePoints({latitude:52.5,longitude:13.4,kind:'locker'});
 de.createReturn({from:{name:'A',countryCode:'DE',locality:'Bonn'},reference:'RMA-1'});
 // @ts-expect-error choose one search mode
 de.findServicePoints({address:{countryCode:'DE',locality:'Bonn'},latitude:52.5,longitude:13.4});
}
