# @opencarriers/tnt

TNT · `expressconnect` · experimental native client, tested with simulated responses.

Use your authorized HTTPS endpoint for the selected environment. Supply any OAuth tokens yourself. Use the carrier's payload schema and check its business status in `data`. HTTP success alone does not confirm a booking.

```ts
import { createTNT } from '@opencarriers/tnt';

const client = createTNT({ accountId, environment, baseUrl, trackingBaseUrl, credentials: { username, password } });
```

| Method on `client.native` | HTTP request relative to the configured endpoint | Required input |
| --- | --- | --- |
| `getRates` | `POST /expressconnect/pricing/getprice` | `{ body: XML string }` |
| `createShipment` | `POST /expressconnect/shipping/ship` | `{ body: XML string }` |
| `getLabel` | `POST /expresslabel/documentation/getlabel` | `{ body: XML string }` |
| `trackShipment` | `POST /ectrack/track` | `{ body: XML string }` |

[Upstream contract reference](https://github.com/karrioapi/community/tree/4d5303d8c66bee2b605f1d9ea35c105cb5725471/plugins/tnt). The methods send one request each. Reconcile uncertain writes before retrying. No Karrio runtime required.
