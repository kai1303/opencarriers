# @opencarriers/austrian-post

Austrian Post · `shipping-soap` · experimental native client, tested with simulated responses.

Use your authorized HTTPS endpoint for the selected environment. Supply any OAuth tokens yourself. Include authentication in the carrier document. Use the carrier's payload schema and check its business status in `data`. HTTP success alone does not confirm a booking.

```ts
import { createAustrianPost } from '@opencarriers/austrian-post';

const client = createAustrianPost({ accountId, environment, baseUrl });
```

| Method on `client.native` | HTTP request relative to the configured endpoint | Required input |
| --- | --- | --- |
| `createShipment` | `POST (base URL)` | `{ body: XML string }` |
| `cancelShipment` | `POST (base URL)` | `{ body: XML string }` |

[Upstream contract reference](https://github.com/karrioapi/karrio/tree/15f724fe5f192b3ff83b669829f7d8bd07bba147/modules/connectors/postat). The methods send one request each. Reconcile uncertain writes before retrying. No Karrio runtime required.
