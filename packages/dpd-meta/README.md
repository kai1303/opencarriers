# @opencarriers/dpd-meta

DPD Global · `meta` · experimental native client, tested with simulated responses.

Use your authorized HTTPS endpoint for the selected environment. Supply any OAuth tokens yourself. Use the carrier's payload schema and check its business status in `data`. HTTP success alone does not confirm a booking.

```ts
import { createDPDMeta } from '@opencarriers/dpd-meta';

const client = createDPDMeta({ accountId, environment, baseUrl, credentials: { accessToken } });
```

| Method on `client.native` | HTTP request relative to the configured endpoint | Required input |
| --- | --- | --- |
| `createShipment` | `POST /shipment?LabelPrintFormat={format}` | `{ params: { format }, body: JSON }` |
| `schedulePickup` | `POST /pickupscheduling` | `{ body: JSON }` |

[Upstream contract reference](https://github.com/karrioapi/karrio/tree/15f724fe5f192b3ff83b669829f7d8bd07bba147/modules/connectors/dpd_meta). The methods send one request each. Reconcile uncertain writes before retrying. No Karrio runtime required.
