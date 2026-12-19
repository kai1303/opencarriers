# @opencarriers/amazon-shipping

Amazon Shipping · `shipping-v2` · experimental native client, tested with simulated responses.

Use your authorized HTTPS endpoint for the selected environment. Supply any OAuth tokens yourself. Use the carrier's payload schema and check its business status in `data`. HTTP success alone does not confirm a booking.

```ts
import { createAmazonShipping } from '@opencarriers/amazon-shipping';

const client = createAmazonShipping({ accountId, environment, baseUrl, credentials: { accessToken, businessId } });
```

| Method on `client.native` | HTTP request relative to the configured endpoint | Required input |
| --- | --- | --- |
| `getRates` | `POST /shipping/v2/shipments/rates` | `{ body: JSON }` |
| `createShipment` | `POST /shipping/v2/oneClickShipment` | `{ body: JSON }` |
| `cancelShipment` | `PUT /shipping/v2/shipments/{shipmentId}/cancel` | `{ params: { shipmentId } }` |
| `trackShipment` | `GET /shipping/v2/tracking?trackingId={trackingId}&carrierId={carrierId}` | `{ params: { trackingId, carrierId } }` |

[Upstream contract reference](https://github.com/karrioapi/community/tree/4d5303d8c66bee2b605f1d9ea35c105cb5725471/plugins/amazon_shipping). The methods send one request each. Reconcile uncertain writes before retrying. No Karrio runtime required.
