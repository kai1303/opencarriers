# @opencarriers/roadie

Roadie · `v1` · experimental native client, tested with simulated responses.

Use your authorized HTTPS endpoint for the selected environment. Supply any OAuth tokens yourself. Use the carrier's payload schema and check its business status in `data`. HTTP success alone does not confirm a booking.

```ts
import { createRoadie } from '@opencarriers/roadie';

const client = createRoadie({ accountId, environment, baseUrl, credentials: { accessToken } });
```

| Method on `client.native` | HTTP request relative to the configured endpoint | Required input |
| --- | --- | --- |
| `getRates` | `POST /v1/estimates` | `{ body: JSON }` |
| `createShipment` | `POST /v1/shipments` | `{ body: JSON }` |
| `cancelShipment` | `DELETE /v1/shipments/{shipmentId}` | `{ params: { shipmentId } }` |
| `trackShipment` | `GET /v1/shipments?ids={shipmentId}` | `{ params: { shipmentId } }` |

[Upstream contract reference](https://github.com/karrioapi/community/tree/4d5303d8c66bee2b605f1d9ea35c105cb5725471/plugins/roadie). The methods send one request each. Reconcile uncertain writes before retrying. No Karrio runtime required.
