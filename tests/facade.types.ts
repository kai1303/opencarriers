import { OpenCarriers, createVersionSelector, withFacade, defineProvider } from '@opencarriers/core';
import type { CreateShipmentRequest } from '@opencarriers/core';
import { createAustraliaPost } from '@opencarriers/australia-post';
import { createSEKO } from '@opencarriers/seko';
import type { SekoShipmentRequest } from '@opencarriers/seko';
import { createParcelPoint } from '@opencarriers/parcelpoint';
import type { ParcelPointRequest } from '@opencarriers/parcelpoint';
// Compile-only assertions; never executed.
declare const request: CreateShipmentRequest;
declare const sekoRequest: SekoShipmentRequest;
declare const ppRequest: ParcelPointRequest;
const auspost = createAustraliaPost({ credentials: {apiKey:'x',apiPassword:'x',accountNumber:'0000000001'} });
const seko = createSEKO({accessKey:'x',accountId:'x',currency:'AUD'});
const pp = createParcelPoint({accountId:'x',environment:'test',versions:{a:{},b:{}},defaultVersion:'a'});
const shipping = new OpenCarriers().register('auspost',auspost).register('seko',seko).register('pp',pp);
shipping.provider('auspost').version('v1').createShipment(request);
shipping.provider('seko').createShipment(sekoRequest).then(s=>s.labels);
pp.version('a').createShipment?.(ppRequest);
// @ts-expect-error unsupported API version
auspost.version('v2');
// @ts-expect-error no separate SEKO label creation method
seko.createLabels({});
// @ts-expect-error gateway operation requires existence check
pp.createShipment(ppRequest);
// @ts-expect-error unregistered alias
shipping.provider('unknown');
const base=defineProvider({id:'example',name:'Example',capabilities:{}});
const versions=createVersionSelector({v1:()=>withFacade(base,{trackShipment:(id:string)=>id}),v2:()=>withFacade(base,{other:()=>1})},'v1');
versions.version('v1').trackShipment('id');
versions.version('v2').other();
// @ts-expect-error operation not available in selected version
versions.version('v2').trackShipment('id');
