# @opencarriers/zoom2u

Zoom2u · `v1` · experimental native client, tested with simulated responses.

Use your authorized HTTPS endpoint for the selected environment. Supply any OAuth tokens yourself. Use the carrier's payload schema and check its business status in `data`. HTTP success alone does not confirm a booking.

```ts
import { createZoom2u } from '@opencarriers/zoom2u';

const client = createZoom2u({ accountId, environment, baseUrl, credentials: { accessToken } });
```

| Method on `client.native` | HTTP request relative to the configured endpoint | Required input |
| --- | --- | --- |
| `getRates` | `POST /api/v1/delivery/quote` | `{ body: JSON }` |
| `createShipment` | `POST /api/v1/delivery/create` | `{ body: JSON }` |
| `cancelShipment` | `POST /api/v1/delivery/cancel/{reference}` | `{ params: { reference } }` |
| `trackShipment` | `GET /api/v1/delivery/status/{reference}` | `{ params: { reference } }` |

[Upstream contract reference](https://github.com/karrioapi/community/tree/4d5303d8c66bee2b605f1d9ea35c105cb5725471/plugins/zoom2u). The methods send one request each. Reconcile uncertain writes before retrying. No Karrio runtime required.
