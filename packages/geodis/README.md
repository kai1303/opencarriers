# @opencarriers/geodis

GEODIS · `wsclient` · experimental native client, tested with simulated responses.

Use your authorized HTTPS endpoint for the selected environment. Supply any OAuth tokens yourself. Use the carrier's payload schema and check its business status in `data`. HTTP success alone does not confirm a booking.

```ts
import { createGeodis } from '@opencarriers/geodis';

const client = createGeodis({ accountId, environment, baseUrl, credentials: { apiKey, identifier, language } });
```

| Method on `client.native` | HTTP request relative to the configured endpoint | Required input |
| --- | --- | --- |
| `createShipment` | `POST /api/wsclient/enregistrement-envois` | `{ body: JSON }` |
| `cancelShipment` | `POST /api/wsclient/suppression-envois` | `{ body: JSON }` |
| `trackShipment` | `POST /api/zoomclient/recherche-envoi` | `{ body: JSON }` |

[Upstream contract reference](https://github.com/karrioapi/community/tree/4d5303d8c66bee2b605f1d9ea35c105cb5725471/plugins/geodis). The methods send one request each. Reconcile uncertain writes before retrying. No Karrio runtime required.
