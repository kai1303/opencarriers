# @opencarriers/landmark

Landmark Global · `xml` · experimental native client, tested with simulated responses.

Use your authorized HTTPS endpoint for the selected environment. Supply any OAuth tokens yourself. Include authentication in the carrier document. Use the carrier's payload schema and check its business status in `data`. HTTP success alone does not confirm a booking.

```ts
import { createLandmark } from '@opencarriers/landmark';

const client = createLandmark({ accountId, environment, baseUrl });
```

| Method on `client.native` | HTTP request relative to the configured endpoint | Required input |
| --- | --- | --- |
| `createShipment` | `POST /Ship.php` | `{ body: XML string }` |
| `importShipment` | `POST /Import.php` | `{ body: XML string }` |
| `cancelShipment` | `POST /Cancel.php` | `{ body: XML string }` |
| `trackShipment` | `POST /Track.php` | `{ body: XML string }` |

[Upstream contract reference](https://github.com/karrioapi/karrio/tree/15f724fe5f192b3ff83b669829f7d8bd07bba147/modules/connectors/landmark). The methods send one request each. Reconcile uncertain writes before retrying. No Karrio runtime required.
