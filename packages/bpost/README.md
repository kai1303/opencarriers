# @opencarriers/bpost

Belgian Post · `shm-v5` · experimental native client, tested with simulated responses.

Use your authorized HTTPS endpoint for the selected environment. Supply any OAuth tokens yourself. Use the carrier's payload schema and check its business status in `data`. HTTP success alone does not confirm a booking.

```ts
import { createBpost } from '@opencarriers/bpost';

const client = createBpost({ accountId, environment, baseUrl, trackingBaseUrl, credentials: { username, password } });
```

| Method on `client.native` | HTTP request relative to the configured endpoint | Required input |
| --- | --- | --- |
| `createShipment` | `POST /{accountId}/orders/` | `{ params: { accountId }, body: XML string }` |
| `getLabel` | `GET /{accountId}/orders/{reference}/labels/{format}` | `{ params: { accountId, reference, format } }` |
| `cancelShipment` | `POST /{accountId}/orders/{reference}` | `{ params: { accountId, reference }, body: XML string }` |
| `trackShipment` | `GET /services/trackedmail/item/{itemNumber}/trackingInfo` | `{ params: { itemNumber } }` |

[Upstream contract reference](https://github.com/karrioapi/karrio/tree/15f724fe5f192b3ff83b669829f7d8bd07bba147/modules/connectors/bpost). The methods send one request each. Reconcile uncertain writes before retrying. No Karrio runtime required.
