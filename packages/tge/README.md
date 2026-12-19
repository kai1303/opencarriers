# @opencarriers/tge

TGE · `mytoll` · experimental native client, tested with simulated responses.

Use your authorized HTTPS endpoint for the selected environment. Supply any OAuth tokens yourself. Use the carrier's payload schema and check its business status in `data`. HTTP success alone does not confirm a booking.

```ts
import { createTGE } from '@opencarriers/tge';

const client = createTGE({ accountId, environment, baseUrl, credentials: { username, password, rateUsername, ratePassword, identity, token, apiKey } });
```

| Method on `client.native` | HTTP request relative to the configured endpoint | Required input |
| --- | --- | --- |
| `getRates` | `POST /calculatePrice` | `{ body: JSON }` |
| `createShipment` | `POST /printlabel` | `{ body: JSON }` |
| `createManifest` | `POST /printmanifest` | `{ body: JSON }` |

[Upstream contract reference](https://github.com/karrioapi/community/tree/4d5303d8c66bee2b605f1d9ea35c105cb5725471/plugins/tge). The methods send one request each. Reconcile uncertain writes before retrying. No Karrio runtime required.
