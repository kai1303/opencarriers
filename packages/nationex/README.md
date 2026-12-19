# @opencarriers/nationex

Nationex · `rest` · experimental native client, tested with simulated responses.

Use your authorized HTTPS endpoint for the selected environment. Supply any OAuth tokens yourself. Use the carrier's payload schema and check its business status in `data`. HTTP success alone does not confirm a booking.

```ts
import { createNationex } from '@opencarriers/nationex';

const client = createNationex({ accountId, environment, baseUrl, credentials: { username, password } });
```

| Method on `client.native` | HTTP request relative to the configured endpoint | Required input |
| --- | --- | --- |
| `getRates` | `POST /Customers/{customerId}/rates` | `{ params: { customerId }, body: JSON }` |
| `createShipment` | `POST /Shipments` | `{ body: JSON }` |
| `cancelShipment` | `DELETE /Shipments/{shipmentId}` | `{ params: { shipmentId } }` |
| `trackShipment` | `GET /Shipments/{shipmentId}?tracking=true` | `{ params: { shipmentId } }` |

[Upstream contract reference](https://github.com/karrioapi/community/tree/4d5303d8c66bee2b605f1d9ea35c105cb5725471/plugins/nationex). The methods send one request each. Reconcile uncertain writes before retrying. No Karrio runtime required.
