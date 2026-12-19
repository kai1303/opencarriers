# @opencarriers/open-logistics

Client adapter for the shared REST shipping endpoints in [Open Logistics Specs draft 0.1](https://openshipping.dankobina.com/). Use an HTTPS origin operated by a provider that implements the draft, including a 3PL or multi-carrier platform. The specification's example host does not provide bookings. The adapter is mock-tested against the documented contract.

## Connect

```ts
import { createShipmentProvider } from '@opencarriers/sdk/open-logistics';
import type { OpenLogisticsRate } from '@opencarriers/sdk/open-logistics';

const shipping = createShipmentProvider({
  provider: 'open-logistics',
  config: {
    baseUrl: process.env.OPEN_LOGISTICS_BASE_URL!,
    apiKey: process.env.OPEN_LOGISTICS_TEST_KEY!,
    accountId: 'warehouse-account',
  },
});
```

Use the provider's origin without the `/v1` suffix. Keep the key on your server. Test and live keys determine the environment. Keep `accountId` stable and unique to the API account across key rotation. Set `connectedAccount` to send `Shipping-Account` when acting on behalf of a connected account. The implementer selects its pinned version unless you supply a supported date in `shippingVersion`.

## Quote and buy a label

Include a name or company for each contact. Supply the subdivision code without a country prefix and the postal code for US, CA, AU, MX, BR, IN and CN. Pass domestic addresses and measured parcels to `getRates` or `getRateQuote`. The latter also returns the quote expiry and each reported carrier connection error. Rates preserve the underlying carrier and the scoped `rateRef` you need to buy the exact quote. Amounts are converted from minor units to decimal strings in the original currency.

```ts
const rates = await shipping.getRates({
  from: { company: 'Demo Shop', countryCode: 'US', locality: 'Origin', region: 'CA', postalCode: '90001', lines: ['1 Demo St'] },
  to: { name: 'Alex Lee', countryCode: 'US', locality: 'Destination', region: 'CA', postalCode: '90002', lines: ['2 Demo Rd'] },
  parcels: [{ weight: { value: 700, unit: 'g' } }],
});

// Call after your application selects a rate and stores the key for this purchase.
function buySelectedRate(selectedRate: OpenLogisticsRate, purchaseKey: string) {
  if (selectedRate.requires.length) throw new Error('Complete the missing fields and request a new quote');
  return shipping.createShipment({
    rate: selectedRate.rateRef,
    idempotencyKey: purchaseKey,
    labelFormat: 'pdf',
    reference: 'order-42',
  });
}
```

The purchase response contains available carrier labels. Labels are returned as base64 or as the provider's HTTPS URL. To refresh the stored shipment record, call `getShipment(shipment.ref)`. To read tracking events, pass its `trackerRef` to `getTracking`. These reads do not create trackers or download label URLs.

Supply a separate stable `idempotencyKey` for each purchase or void. Quotes also accept an optional key. The SDK sends it unchanged in the `Idempotency-Key` header. HTTP 409 `request_in_progress` means an earlier attempt may still complete. Respect `context.retryAfter` and reuse the same key and payload on a retry. If the purchase is pending, the adapter returns an error with `outcomeUnknown` and the shipment ID in `context.resourceId`. Check it with `getShipment(id)`. Carrier rejections can also include the ID of a failed purchase. Use the implementer's draft-purchase workflow to recover that shipment. This adapter makes one write attempt per call.

Call `cancelShipment(shipment.ref, { idempotencyKey: voidKey })` or `cancelShipment(shipment.ref, voidKey)` for a full void. The adapter reports success when the implementer confirms the void. Poll the shipment record if the void is pending.

## Scope

This adapter covers domestic parcel rates, purchase from a rate, shipment and label retrieval, tracking on an existing tracker, and full void. Inventory, fulfillment, customs, webhooks, and other profile-specific operations are separate parts of the specification.

- [REST OpenAPI](https://openshipping.dankobina.com/openapi/3pl.yaml)
- [Live rates](https://openshipping.dankobina.com/spec/02-rates/)
- [Shipments and labels](https://openshipping.dankobina.com/spec/03-shipments/)
- [Tracking](https://openshipping.dankobina.com/spec/07-tracking/)
