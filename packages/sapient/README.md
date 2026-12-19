# @opencarriers/sapient

SAPIENT · `v4` · experimental native client, tested with simulated responses.

Use your authorized HTTPS endpoint for the selected environment. Supply any OAuth tokens yourself. Use the carrier's payload schema and check its business status in `data`. HTTP success alone does not confirm a booking.

```ts
import { createSapient } from '@opencarriers/sapient';

const client = createSapient({ accountId, environment, baseUrl, credentials: { accessToken } });
```

| Method on `client.native` | HTTP request relative to the configured endpoint | Required input |
| --- | --- | --- |
| `createShipment` | `POST /v4/shipments/{carrierCode}` | `{ params: { carrierCode }, body: JSON }` |
| `cancelShipment` | `PUT /v4/shipments/status` | `{ body: JSON }` |
| `schedulePickup` | `POST /v4/collections/{carrierCode}/{shipmentId}` | `{ params: { carrierCode, shipmentId }, body: JSON }` |
| `cancelPickup` | `PUT /v4/collections/{carrierCode}/{shipmentId}/cancel` | `{ params: { carrierCode, shipmentId } }` |

[Upstream contract reference](https://github.com/karrioapi/community/tree/4d5303d8c66bee2b605f1d9ea35c105cb5725471/plugins/sapient). The methods send one request each. Reconcile uncertain writes before retrying. No Karrio runtime required.
