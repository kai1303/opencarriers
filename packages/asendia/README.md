# @opencarriers/asendia

Asendia · `parcels` · experimental native client, tested with simulated responses.

Use your authorized HTTPS endpoint for the selected environment. Supply any OAuth tokens yourself. Use the carrier's payload schema and check its business status in `data`. HTTP success alone does not confirm a booking.

```ts
import { createAsendia } from '@opencarriers/asendia';

const client = createAsendia({ accountId, environment, baseUrl, credentials: { accessToken } });
```

| Method on `client.native` | HTTP request relative to the configured endpoint | Required input |
| --- | --- | --- |
| `createShipment` | `POST /api/parcels` | `{ body: JSON }` |
| `getLabel` | `GET /api/parcels/{parcelId}/label` | `{ params: { parcelId } }` |
| `getReturnLabel` | `GET /api/parcels/{parcelId}/return-label` | `{ params: { parcelId } }` |
| `cancelShipment` | `DELETE /api/parcels/{parcelId}` | `{ params: { parcelId } }` |
| `trackShipment` | `GET /api/customers/{customerId}/tracking/{trackingNumber}` | `{ params: { customerId, trackingNumber } }` |
| `createManifest` | `POST /api/manifests` | `{ body: JSON }` |
| `getManifest` | `GET /api/manifests/{manifestId}/document` | `{ params: { manifestId } }` |

[Upstream contract reference](https://github.com/karrioapi/karrio/tree/15f724fe5f192b3ff83b669829f7d8bd07bba147/modules/connectors/asendia). The methods send one request each. Reconcile uncertain writes before retrying. No Karrio runtime required.
