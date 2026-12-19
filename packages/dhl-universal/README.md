# @opencarriers/dhl-universal

[Carrier reference](https://developer.dhl.com/api-reference/shipment-tracking) · `unified-tracking` · tracking only. Tested offline with simulated responses.

Set the optional service filter when multiple DHL divisions share an ID. Ambiguous matches are rejected.

```ts
import { createDHLUniversal } from '@opencarriers/dhl-universal';

const client = createDHLUniversal({
  accountId, environment: 'test', baseUrl, apiKey
});
const result = await client.trackShipment(trackingNumber);
```

Use the authorized HTTPS API root for your environment. Production has a default endpoint. Unknown carrier statuses remain `unknown`. No shipment creation, labels or cancellation.
