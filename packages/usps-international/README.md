# @opencarriers/usps-international

USPS International · `v3` · experimental native client, tested with simulated responses.

Use your authorized HTTPS endpoint for the selected environment. Supply any OAuth tokens yourself. Use the carrier's payload schema and check its business status in `data`. HTTP success alone does not confirm a booking.

```ts
import { createUSPSInternational } from '@opencarriers/usps-international';

const client = createUSPSInternational({ accountId, environment, baseUrl, credentials: { accessToken } });
```

| Method on `client.native` | HTTP request relative to the configured endpoint | Required input |
| --- | --- | --- |
| `getPaymentToken` | `POST /payments/v3/payment-authorization` | `{ body: JSON }` |
| `getRates` | `POST /shipments/v3/options/search` | `{ body: JSON }` |
| `createShipment` | `POST /international-labels/v3/international-label` | `{ body: JSON, paymentToken }` |
| `cancelShipment` | `DELETE /international-labels/v3/international-label/{trackingNumber}` | `{ params: { trackingNumber }, paymentToken }` |
| `trackShipment` | `GET /tracking/v3/tracking/{trackingNumber}?expand=DETAIL` | `{ params: { trackingNumber } }` |
| `schedulePickup` | `POST /pickup/v3/carrier-pickup` | `{ body: JSON }` |
| `createManifest` | `POST /scan-forms/v3/scan-form` | `{ body: JSON }` |

[Upstream contract reference](https://github.com/karrioapi/karrio/tree/15f724fe5f192b3ff83b669829f7d8bd07bba147/modules/connectors/usps_international). The methods send one request each. Reconcile uncertain writes before retrying. No Karrio runtime required.
