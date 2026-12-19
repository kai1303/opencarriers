# @opencarriers/dhl-poland

DHL Parcel Poland · `webapi2` · experimental native client, tested with simulated responses.

Use your authorized HTTPS endpoint for the selected environment. Supply any OAuth tokens yourself. Include authentication in the carrier document. Use the carrier's payload schema and check its business status in `data`. HTTP success alone does not confirm a booking.

```ts
import { createDHLPoland } from '@opencarriers/dhl-poland';

const client = createDHLPoland({ accountId, environment, baseUrl });
```

| Method on `client.native` | HTTP request relative to the configured endpoint | Required input |
| --- | --- | --- |
| `trackShipment` | `POST /webapi2/provider/service.html?ws=1` | `{ body: XML string }` |
| `createShipment` | `POST /webapi2/provider/service.html?ws=1` | `{ body: XML string }` |
| `cancelShipment` | `POST /webapi2/provider/service.html?ws=1` | `{ body: XML string }` |

[Upstream contract reference](https://github.com/karrioapi/karrio/tree/15f724fe5f192b3ff83b669829f7d8bd07bba147/modules/connectors/dhl_poland). The methods send one request each. Reconcile uncertain writes before retrying. No Karrio runtime required.
