# @opencarriers/freightcom

Freightcom · `legacy-xml` · experimental native client, tested with simulated responses.

Deprecated upstream. Legacy XML endpoint only. The document determines the operation. Confirm service availability before use.

Use your authorized HTTPS endpoint for the selected environment. Supply any OAuth tokens yourself. Include authentication in the carrier document. Use the carrier's payload schema and check its business status in `data`. HTTP success alone does not confirm a booking.

```ts
import { createFreightcom } from '@opencarriers/freightcom';

const client = createFreightcom({ accountId, environment, baseUrl });
```

| Method on `client.native` | HTTP request relative to the configured endpoint | Required input |
| --- | --- | --- |
| `submitDocument` | `POST (base URL)` | `{ body: XML string }` |

[Upstream contract reference](https://github.com/karrioapi/community/tree/4d5303d8c66bee2b605f1d9ea35c105cb5725471/plugins/freightcom). The methods send one request each. Reconcile uncertain writes before retrying. No Karrio runtime required.
