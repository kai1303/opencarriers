# @opencarriers/chronopost

Chronopost · `cxf` · experimental native client, tested with simulated responses.

Use your authorized HTTPS endpoint for the selected environment. Supply any OAuth tokens yourself. Include authentication in the carrier document. Use the carrier's payload schema and check its business status in `data`. HTTP success alone does not confirm a booking.

```ts
import { createChronopost } from '@opencarriers/chronopost';

const client = createChronopost({ accountId, environment, baseUrl });
```

| Method on `client.native` | HTTP request relative to the configured endpoint | Required input |
| --- | --- | --- |
| `getRates` | `POST /quickcost-cxf/QuickcostServiceWS` | `{ body: XML string }` |
| `createShipment` | `POST /shipping-cxf/ShippingServiceWS` | `{ body: XML string }` |
| `trackShipment` | `POST /tracking-cxf/TrackingServiceWS` | `{ body: XML string }` |
| `cancelShipment` | `POST /tracking-cxf/TrackingServiceWS` | `{ body: XML string }` |

[Upstream contract reference](https://github.com/karrioapi/karrio/tree/15f724fe5f192b3ff83b669829f7d8bd07bba147/modules/connectors/chronopost). The methods send one request each. Reconcile uncertain writes before retrying. No Karrio runtime required.
