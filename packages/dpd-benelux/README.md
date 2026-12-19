# @opencarriers/dpd-benelux

DPD · `soap` · experimental native client, tested with simulated responses.

Use your authorized HTTPS endpoint for the selected environment. Supply any OAuth tokens yourself. Include authentication in the carrier document. Use the carrier's payload schema and check its business status in `data`. HTTP success alone does not confirm a booking.

```ts
import { createDPDBenelux } from '@opencarriers/dpd-benelux';

const client = createDPDBenelux({ accountId, environment, baseUrl });
```

| Method on `client.native` | HTTP request relative to the configured endpoint | Required input |
| --- | --- | --- |
| `login` | `POST /soap/services/LoginService/V2_1` | `{ body: XML string }` |
| `createShipment` | `POST /soap/services/ShipmentService/V3_3` | `{ body: XML string }` |
| `trackShipment` | `POST /soap/services/ParcelLifeCycleService/V2_0` | `{ body: XML string }` |

[Upstream contract reference](https://github.com/karrioapi/karrio/tree/15f724fe5f192b3ff83b669829f7d8bd07bba147/modules/connectors/dpd). The methods send one request each. Reconcile uncertain writes before retrying. No Karrio runtime required.
