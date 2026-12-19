# @opencarriers/asendia-us

Asendia US · `a1-v1` · experimental native client, tested with simulated responses.

Tracking omitted. The pinned connector uses DELETE for the milestone query and needs independent verification.

Use your authorized HTTPS endpoint for the selected environment. Supply any OAuth tokens yourself. Use the carrier's payload schema and check its business status in `data`. HTTP success alone does not confirm a booking.

```ts
import { createAsendiaUS } from '@opencarriers/asendia-us';

const client = createAsendiaUS({ accountId, environment, baseUrl, credentials: { username, password, apiKey } });
```

| Method on `client.native` | HTTP request relative to the configured endpoint | Required input |
| --- | --- | --- |
| `getRates` | `GET /api/A1/v1.0/ShippingPlatform/ShippingRate` | `{ query }` |
| `createShipment` | `POST /api/A1/v1.0/ShippingPlatform/Package` | `{ body: JSON }` |
| `cancelShipment` | `DELETE /api/A1/v1.0/ShippingPlatform/Package` | `{ query }` |

[Upstream contract reference](https://github.com/karrioapi/community/tree/4d5303d8c66bee2b605f1d9ea35c105cb5725471/plugins/asendia_us). The methods send one request each. Reconcile uncertain writes before retrying. No Karrio runtime required.
