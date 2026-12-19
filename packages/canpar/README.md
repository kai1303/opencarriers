# @opencarriers/canpar

Canpar · `soap` · experimental native client, tested with simulated responses.

Use your authorized HTTPS endpoint for the selected environment. Supply any OAuth tokens yourself. Include authentication in the carrier document. Use the carrier's payload schema and check its business status in `data`. HTTP success alone does not confirm a booking.

```ts
import { createCanpar } from '@opencarriers/canpar';

const client = createCanpar({ accountId, environment, baseUrl });
```

| Method on `client.native` | HTTP request relative to the configured endpoint | Required input |
| --- | --- | --- |
| `validateAddress` | `POST /CanparRatingService.CanparRatingServiceHttpSoap12Endpoint/` | `{ body: XML string }` |
| `getRates` | `POST /CanparRatingService.CanparRatingServiceHttpSoap12Endpoint/` | `{ body: XML string }` |
| `trackShipment` | `POST /CanparAddonsService.CanparAddonsServiceHttpSoap12Endpoint/` | `{ body: XML string }` |
| `createShipment` | `POST /CanshipBusinessService.CanshipBusinessServiceHttpSoap12Endpoint/` | `{ body: XML string }` |
| `getLabel` | `POST /CanshipBusinessService.CanshipBusinessServiceHttpSoap12Endpoint/` | `{ body: XML string }` |
| `cancelShipment` | `POST /CanshipBusinessService.CanshipBusinessServiceHttpSoap12Endpoint/` | `{ body: XML string }` |
| `schedulePickup` | `POST /CanparAddonsService.CanparAddonsServiceHttpSoap12Endpoint/` | `{ body: XML string }` |
| `cancelPickup` | `POST /CanparAddonsService.CanparAddonsServiceHttpSoap12Endpoint/` | `{ body: XML string }` |

[Upstream contract reference](https://github.com/karrioapi/community/tree/4d5303d8c66bee2b605f1d9ea35c105cb5725471/plugins/canpar). The methods send one request each. Reconcile uncertain writes before retrying. No Karrio runtime required.
