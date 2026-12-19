# @opencarriers/shipengine

[ShipEngine API](https://docs.shipstation.com/apis/shipengine/docs/labels/create-from-rate) · `v1` · domestic single-parcel quotes, rate purchase, label URLs and tracking. Tested offline. No live certification.

Use a TEST_ test key. Pass contact names, phone numbers, street lines, cities, region codes, postal codes and two-letter countries. Supply weight and dimensions.

```ts
import { createShipEngine } from '@opencarriers/shipengine';

const client = createShipEngine({ accountId, apiKey, environment: 'test' });
const rates = await client.getRates({ from, to, parcels: [parcel], carrierIds });
const selected = rates.find(r => r.serviceId === serviceId && r.carrierId === carrierId);
if (!selected) throw new Error('No matching rate');
// Explicit purchase. A production key may incur charges.
const shipment = await client.createShipment({ rate: selected.rateRef });
const tracking = await client.trackShipment(shipment.ref.id);
```

Use `cancelShipment(shipment.ref)` for an approved label void. Reimbursement is separate. Pass `labelFormat` of pdf, png or zpl at purchase. The default is PDF.

Keep the entire rate reference. The account ID must identify the same carrier account across calls. A rate cannot be reused across accounts, hosts or environments. The client returns the carrier label URL without fetching it. Keep it private. No automatic retries or invented idempotency headers. Reconcile unknown outcomes with the provider before resubmitting.
