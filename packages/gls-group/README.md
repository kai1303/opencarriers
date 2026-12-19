# @opencarriers/gls-group

GLS Group · `shipit-rest` · experimental native client, tested with simulated responses.

Use your authorized HTTPS endpoint for the selected environment. Supply any OAuth tokens yourself. Use the carrier's payload schema and check its business status in `data`. HTTP success alone does not confirm a booking.

```ts
import { createGLSGroup } from '@opencarriers/gls-group';

const client = createGLSGroup({ accountId, environment, baseUrl, trackingBaseUrl, credentials: { accessToken } });
```

| Method on `client.native` | HTTP request relative to the configured endpoint | Required input |
| --- | --- | --- |
| `createShipment` | `POST /rs/shipments` | `{ body: JSON }` |
| `cancelShipment` | `POST /rs/shipments/cancel/{trackId}` | `{ params: { trackId } }` |
| `trackShipment` | `GET /tracking/simple/trackids/{trackId}` | `{ params: { trackId } }` |
| `schedulePickup` | `POST /rs/sporadiccollection` | `{ body: JSON }` |

[Upstream contract reference](https://github.com/karrioapi/karrio/tree/15f724fe5f192b3ff83b669829f7d8bd07bba147/modules/connectors/gls). The methods send one request each. Reconcile uncertain writes before retrying. No Karrio runtime required.
