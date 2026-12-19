# @opencarriers/locate2u

Locate2u · `v1` · experimental native client, tested with simulated responses.

Use your authorized HTTPS endpoint for the selected environment. Supply any OAuth tokens yourself. Use the carrier's payload schema and check its business status in `data`. HTTP success alone does not confirm a booking.

```ts
import { createLocate2u } from '@opencarriers/locate2u';

const client = createLocate2u({ accountId, environment, baseUrl, credentials: { accessToken } });
```

| Method on `client.native` | HTTP request relative to the configured endpoint | Required input |
| --- | --- | --- |
| `createShipment` | `POST /api/v1/stops` | `{ body: JSON }` |
| `cancelShipment` | `DELETE /api/v1/stops/{stopId}` | `{ params: { stopId } }` |
| `getStop` | `GET /api/v1/stops/{stopId}?includeItems=false&includeLines=false` | `{ params: { stopId } }` |

[Upstream contract reference](https://github.com/karrioapi/community/tree/4d5303d8c66bee2b605f1d9ea35c105cb5725471/plugins/locate2u). The methods send one request each. Reconcile uncertain writes before retrying. No Karrio runtime required.
