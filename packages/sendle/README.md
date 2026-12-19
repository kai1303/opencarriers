# @opencarriers/sendle

Sendle · `tracking` · experimental native client, tested with simulated responses.

Historical tracking only, subject to endpoint availability. [Sendle ceased shipping operations](https://help.shopify.com/en/manual/fulfillment/fulfilling-orders/shipping-labels/shipping-carriers/sendle). No new bookings.

Use your authorized HTTPS endpoint for the selected environment. Supply any OAuth tokens yourself. Use the carrier's payload schema and check its business status in `data`. HTTP success alone does not confirm a booking.

```ts
import { createSendle } from '@opencarriers/sendle';

const client = createSendle({ accountId, environment, baseUrl, credentials: { username, password } });
```

| Method on `client.native` | HTTP request relative to the configured endpoint | Required input |
| --- | --- | --- |
| `trackShipment` | `GET /api/tracking/{reference}` | `{ params: { reference } }` |

[Upstream contract reference](https://github.com/karrioapi/karrio/tree/15f724fe5f192b3ff83b669829f7d8bd07bba147/modules/connectors/sendle). The methods send one request each. Reconcile uncertain writes before retrying. No Karrio runtime required.
