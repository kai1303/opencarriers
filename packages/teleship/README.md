# @opencarriers/teleship

Teleship · `rest` · experimental native client, tested with simulated responses.

Use your authorized HTTPS endpoint for the selected environment. Supply any OAuth tokens yourself. Use the carrier's payload schema and check its business status in `data`. HTTP success alone does not confirm a booking.

```ts
import { createTeleship } from '@opencarriers/teleship';

const client = createTeleship({ accountId, environment, baseUrl, credentials: { accessToken } });
```

| Method on `client.native` | HTTP request relative to the configured endpoint | Required input |
| --- | --- | --- |
| `getRates` | `POST /api/rates/quotes` | `{ body: JSON }` |
| `createShipment` | `POST /api/shipments/labels` | `{ body: JSON }` |
| `cancelShipment` | `POST /api/shipments/labels/{shipmentId}/void` | `{ params: { shipmentId } }` |
| `trackShipment` | `GET /api/tracking/{trackingNumber}` | `{ params: { trackingNumber } }` |
| `schedulePickup` | `POST /api/pickups` | `{ body: JSON }` |
| `cancelPickup` | `POST /api/pickups/{pickupId}/cancel` | `{ params: { pickupId } }` |
| `createManifest` | `POST /api/manifests` | `{ body: JSON }` |
| `calculateDuties` | `POST /api/trade-engine/duties-taxes` | `{ body: JSON }` |

[Upstream contract reference](https://github.com/karrioapi/karrio/tree/15f724fe5f192b3ff83b669829f7d8bd07bba147/modules/connectors/teleship). The methods send one request each. Reconcile uncertain writes before retrying. No Karrio runtime required.
