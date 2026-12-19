# @opencarriers/boxknight

BoxKnight · `rest` · experimental native client, tested with simulated responses.

Use your authorized HTTPS endpoint for the selected environment. Supply any OAuth tokens yourself. Use the carrier's payload schema and check its business status in `data`. HTTP success alone does not confirm a booking.

```ts
import { createBoxKnight } from '@opencarriers/boxknight';

const client = createBoxKnight({ accountId, environment, baseUrl, credentials: { authorization } });
```

| Method on `client.native` | HTTP request relative to the configured endpoint | Required input |
| --- | --- | --- |
| `getRates` | `POST /rates` | `{ body: JSON }` |
| `createShipment` | `POST /orders` | `{ body: JSON }` |
| `getLabel` | `GET /labels/{orderId}?format={format}` | `{ params: { orderId, format } }` |
| `cancelShipment` | `DELETE /orders/{orderId}` | `{ params: { orderId } }` |
| `trackShipment` | `GET /orders/{orderId}` | `{ params: { orderId } }` |

[Upstream contract reference](https://github.com/karrioapi/community/tree/4d5303d8c66bee2b605f1d9ea35c105cb5725471/plugins/boxknight). The methods send one request each. Reconcile uncertain writes before retrying. No Karrio runtime required.
