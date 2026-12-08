# Global adapters

Install the individual provider packages or use the SDK factory. These are workspace packages, not published to npm. Requires Node 20+; keep credentials on a trusted server.

```ts
import {createShipmentProvider} from '@opencarriers/sdk';
const dhl = createShipmentProvider({provider:'dhl-express',config:{
  credentials:{apiKey:'...',apiSecret:'...',accountNumber:'...'},
  environment:'test',version:'mydhl'
}});
const fedex = createShipmentProvider({provider:'fedex',config:{
  credentials:{clientId:'...',clientSecret:'...',accountNumber:'...'},
  environment:'test',version:'rest-v1'
}});
const ups = createShipmentProvider({provider:'ups',config:{
  credentials:{clientId:'...',clientSecret:'...',accountNumber:'...'},
  environment:'test',version:'rating-v2409'
}});
const from = {countryCode:'AU',locality:'Sydney',postalCode:'2000',region:'NSW',lines:['1 Example Rd'],name:'Sender',phone:'0200000000'};
const to = {...from,locality:'Melbourne',postalCode:'3000',region:'VIC',name:'Recipient'};
const parcels = [{weight:{value:500,unit:'g' as const},dimensions:{length:20,width:15,height:10,unit:'cm' as const}}];
const request = {from,to,parcels};
// Replace dates with the intended shipping date and local offset.
const rates = await dhl.getRates({...request,plannedShippingDateAndTime:'2026-12-08T10:00:00 GMT+11:00',isCustomsDeclarable:false});
await fedex.getRates({...request,shipDateStamp:'2026-12-08',pickupType:'USE_SCHEDULED_PICKUP'});
await ups.getRates({...request,negotiatedRates:true});
await fedex.trackShipments(['123','456']);
await ups.version('rating-v2409').trackShipment('1Z...');
// Explicit creation: may create a real chargeable shipment in production.
// This example is non-declarable; confirm eligibility before calling.
if (rates[0]) {
  const shipment = await dhl.createShipment({...request,serviceId:rates[0].serviceId,plannedShippingDateAndTime:'2026-12-08T10:00:00 GMT+11:00',description:'Documents',isCustomsDeclarable:false});
  console.log(shipment.trackingNumber, shipment.labels.length);
}
```

All three profiles are explicit and immutable. Only implemented versions appear in completion suggestions. Do not use the example shipment calls with real credentials without reviewing eligibility and actual carrier API requirements. The test suite uses mocks, not carrier servers. FedEx, UPS and DHL now expose normalized createShipment methods with inline labels. See [global shipping](global-shipping.md) for current supported workflows, customs and limits. All three expose native clients; raw payloads are not validated or normalized by the SDK. See [research](../research/global.md).
