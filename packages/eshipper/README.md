# @opencarriers/eshipper

eShipper · `v2` · experimental native client, tested with simulated responses.

Use your authorized HTTPS endpoint for the selected environment. Supply any OAuth tokens yourself. Use the carrier's payload schema and check its business status in `data`. HTTP success alone does not confirm a booking.

```ts
import { createEShipper } from '@opencarriers/eshipper';

const client = createEShipper({ accountId, environment, baseUrl, credentials: { accessToken } });
```

| Method on `client.native` | HTTP request relative to the configured endpoint | Required input |
| --- | --- | --- |
| `getRates` | `POST /api/v2/quote` | `{ body: JSON }` |
| `createShipment` | `PUT /api/v2/ship` | `{ body: JSON }` |
| `cancelShipment` | `DELETE /api/v2/ship/cancel` | `{ body: JSON }` |
| `trackShipment` | `GET /api/v2/track/events` | `{ query }` |

[Upstream contract reference](https://github.com/karrioapi/community/tree/4d5303d8c66bee2b605f1d9ea35c105cb5725471/plugins/eshipper). The methods send one request each. Reconcile uncertain writes before retrying. No Karrio runtime required.
