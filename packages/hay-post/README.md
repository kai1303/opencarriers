# @opencarriers/hay-post

HayPost · `order` · experimental native client, tested with simulated responses.

Use your authorized HTTPS endpoint for the selected environment. Supply any OAuth tokens yourself. Use the carrier's payload schema and check its business status in `data`. HTTP success alone does not confirm a booking.

```ts
import { createHayPost } from '@opencarriers/hay-post';

const client = createHayPost({ accountId, environment, baseUrl, credentials: { authorization } });
```

| Method on `client.native` | HTTP request relative to the configured endpoint | Required input |
| --- | --- | --- |
| `getRates` | `POST /Api/Order/CalculateTariff` | `{ body: JSON }` |
| `createShipment` | `POST /Api/Order/CreateOrderByCustomerShort` | `{ body: JSON }` |
| `trackShipment` | `GET /Api/Order/Tracking/{trackingNumber}` | `{ params: { trackingNumber } }` |

[Upstream contract reference](https://github.com/karrioapi/community/tree/4d5303d8c66bee2b605f1d9ea35c105cb5725471/plugins/hay_post). The methods send one request each. Reconcile uncertain writes before retrying. No Karrio runtime required.
