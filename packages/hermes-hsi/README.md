# @opencarriers/hermes-hsi

Hermes · `hsi` · experimental native client, tested with simulated responses.

Use your authorized HTTPS endpoint for the selected environment. Supply any OAuth tokens yourself. Use the carrier's payload schema and check its business status in `data`. HTTP success alone does not confirm a booking.

```ts
import { createHermesHSI } from '@opencarriers/hermes-hsi';

const client = createHermesHSI({ accountId, environment, baseUrl, credentials: { accessToken } });
```

| Method on `client.native` | HTTP request relative to the configured endpoint | Required input |
| --- | --- | --- |
| `createShipment` | `POST /shipmentorders/labels` | `{ body: JSON }` |
| `schedulePickup` | `POST /pickuporders` | `{ body: JSON }` |
| `cancelPickup` | `DELETE /pickuporders/{pickupId}` | `{ params: { pickupId } }` |
| `trackShipment` | `GET /shipmentinfo?shipmentID={shipmentId}` | `{ params: { shipmentId } }` |

[Upstream contract reference](https://github.com/karrioapi/karrio/tree/15f724fe5f192b3ff83b669829f7d8bd07bba147/modules/connectors/hermes). The methods send one request each. Reconcile uncertain writes before retrying. No Karrio runtime required.
