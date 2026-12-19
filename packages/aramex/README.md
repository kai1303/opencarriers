# @opencarriers/aramex

[Carrier reference](https://ws.aramex.net/ShippingAPI.V2/Tracking/Service_1_0.svc?wsdl) · `tracking-v2` · tracking only. Tested offline with simulated responses.

Uses global SOAP TrackShipments with a single waybill. The Australian MyFastway API has a separate package.

```ts
import { createAramex } from '@opencarriers/aramex';

const client = createAramex({
  accountId, environment: 'test', baseUrl, credentials: { username, password, accountNumber, accountPin, accountEntity, countryCode }
});
const result = await client.trackShipment(trackingNumber);
```

Use the authorized HTTPS API root for your environment. Production has a default endpoint. Unknown carrier statuses remain `unknown`. No shipment creation, labels or cancellation.
