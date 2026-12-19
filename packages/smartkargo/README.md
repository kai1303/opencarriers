# @opencarriers/smartkargo

SmartKargo · `exchange-v2` · experimental native client, tested with simulated responses.

Cancellation is a mutating GET. Do not cache or replay it.

Use your authorized HTTPS endpoint for the selected environment. Supply any OAuth tokens yourself. Use the carrier's payload schema and check its business status in `data`. HTTP success alone does not confirm a booking.

```ts
import { createSmartKargo } from '@opencarriers/smartkargo';

const client = createSmartKargo({ accountId, environment, baseUrl, credentials: { apiKey, siteId } });
```

| Method on `client.native` | HTTP request relative to the configured endpoint | Required input |
| --- | --- | --- |
| `getRates` | `POST /quotation` | `{ body: JSON }` |
| `createShipment` | `POST /exchange/single?version=2.0` | `{ body: JSON }` |
| `cancelShipment` | `GET /shipment/void` | `{ query }` |
| `trackShipment` | `GET /tracking` | `{ query }` |

[Upstream contract reference](https://github.com/karrioapi/karrio/tree/15f724fe5f192b3ff83b669829f7d8bd07bba147/modules/connectors/smartkargo). The methods send one request each. Reconcile uncertain writes before retrying. No Karrio runtime required.
