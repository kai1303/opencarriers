# @opencarriers/easyship

Easyship · `2023-01` · experimental native client, tested with simulated responses.

Use your authorized HTTPS endpoint for the selected environment. Supply any OAuth tokens yourself. Use the carrier's payload schema and check its business status in `data`. HTTP success alone does not confirm a booking.

```ts
import { createEasyship } from '@opencarriers/easyship';

const client = createEasyship({ accountId, environment, baseUrl, credentials: { accessToken } });
```

| Method on `client.native` | HTTP request relative to the configured endpoint | Required input |
| --- | --- | --- |
| `getRates` | `POST /2023-01/rates` | `{ body: JSON }` |
| `createShipment` | `POST /2023-01/shipments` | `{ body: JSON }` |
| `cancelShipment` | `POST /2023-01/shipments/{shipmentId}/cancel` | `{ params: { shipmentId } }` |
| `getShipment` | `GET /2023-01/shipments/{shipmentId}` | `{ params: { shipmentId } }` |
| `schedulePickup` | `POST /2023-01/pickups` | `{ body: JSON }` |
| `cancelPickup` | `POST /2023-01/pickups/{pickupId}/cancel` | `{ params: { pickupId } }` |
| `createManifest` | `POST /2023-01/manifests` | `{ body: JSON }` |

[Upstream contract reference](https://github.com/karrioapi/community/tree/4d5303d8c66bee2b605f1d9ea35c105cb5725471/plugins/easyship). The methods send one request each. Reconcile uncertain writes before retrying. No Karrio runtime required.
