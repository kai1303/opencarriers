# @opencarriers/easypost

[EasyPost API](https://docs.easypost.com/docs/shipments) · `v2` · domestic single-parcel quotes, rate purchase, label URLs and tracking. Tested offline. No live certification.

Use a EZTK test key. Pass contact names, phone numbers, street lines, cities, region codes, postal codes and two-letter countries. Supply weight and dimensions.

```ts
import { createEasyPost } from '@opencarriers/easypost';

const client = createEasyPost({ accountId, apiKey, environment: 'test' });
const rates = await client.getRates({ from, to, parcels: [parcel] });
const selected = rates.find(r => r.serviceId === serviceId && r.carrierId === carrierId);
if (!selected) throw new Error('No matching rate');
// Explicit purchase. A production key may incur charges.
const shipment = await client.createShipment({ rate: selected.rateRef });
const tracking = await client.trackShipment(shipment.trackerRef.id);
```

Use `requestRefund(shipment.ref)` and inspect its status. Submission does not confirm a refund. Rates create unpurchased shipment records. The default label is PNG.

Keep the entire rate reference. The account ID must identify the same carrier account across calls. A rate cannot be reused across accounts, hosts or environments. The client returns the carrier label URL without fetching it. Keep it private. No automatic retries or invented idempotency headers. Reconcile unknown outcomes with the provider before resubmitting.
