# @opencarriers/parcelone

ParcelOne · `rest` · experimental native client, tested with simulated responses.

No quote method. Requesting charges through the shipment endpoint can create a shipment.

Use your authorized HTTPS endpoint for the selected environment. Supply any OAuth tokens yourself. Use the carrier's payload schema and check its business status in `data`. HTTP success alone does not confirm a booking.

```ts
import { createParcelOne } from '@opencarriers/parcelone';

const client = createParcelOne({ accountId, environment, baseUrl, trackingBaseUrl, credentials: { username, password } });
```

| Method on `client.native` | HTTP request relative to the configured endpoint | Required input |
| --- | --- | --- |
| `createShipment` | `POST /shipment` | `{ body: JSON }` |
| `cancelShipment` | `DELETE /shipment/{referenceField}/{reference}` | `{ params: { referenceField, reference } }` |
| `trackShipment` | `GET /tracking/{carrierId}/{trackingId}` | `{ params: { carrierId, trackingId } }` |

[Upstream contract reference](https://github.com/karrioapi/karrio/tree/15f724fe5f192b3ff83b669829f7d8bd07bba147/modules/connectors/parcelone). The methods send one request each. Reconcile uncertain writes before retrying. No Karrio runtime required.
