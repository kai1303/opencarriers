# @opencarriers/ghtk

GHTK shipping for domestic shipments in Vietnam. The `open-api` profile supports quotes, booking, current tracking status, A6 PDF labels, and pre-pickup cancellation. Tests use synthetic carrier responses. Live compatibility requires validation with an authorized GHTK account.

## Configure the provider

Provide the GHTK API token and the associated shop or partner code used for `X-Client-Source`. Set `accountId` to a stable ID unique to that GHTK account, including when multiple accounts use the same partner code. The default `test` environment uses GHTK staging. Select `production` explicitly for live requests. Keep the token on your server.

```ts
import { createShipmentProvider } from '@opencarriers/sdk/ghtk';

const ghtk = createShipmentProvider({
  provider: 'ghtk',
  config: {
    token: process.env.GHTK_TOKEN!,
    partnerCode: process.env.GHTK_PARTNER_CODE!,
    accountId: 'warehouse-hanoi',
    environment: 'test',
  },
});
```

## Quote and book

For the district-based format in GHTK's published Open API, set `region` to the province or municipality, `district` to the district, `locality` to the ward or commune, and `lines` to the street address. Booking also requires both contacts' names and phone numbers, plus the recipient's `street` or `hamlet`. Confirm the address values with GHTK for your account. Two-level booking needs a verified carrier contract.

- `getRates` prices one parcel by weight and returns GHTK's reported total in VND. The SDK returns an empty list when GHTK reports an unsupported destination or a zero quote, which its documentation uses for absent pricing.
- `createShipment` books one parcel. Provide the actual packed weight and each product's per-unit `weightKg` and `quantity`. Supply a unique merchant order `reference`, a whole-VND `declaredValue`, the fee payer in `paymentBy`, and a `serviceId` of `road` or `fly`. Optional `codAmount` defaults to zero. Returns use the pickup address.
- `getShipmentByReference(reference)` looks up the carrier shipment after an uncertain response. For a documented duplicate-order response, the SDK reports `ORDER_ID_EXIST` and preserves the existing GHTK label ID when GHTK returns a matching reference. The SDK makes one booking attempt per call.

You may supply `idempotencyKey` in place of `reference` for booking. Both map to `order.id` and must match if supplied together. Use that same value for lookup and reconciliation.

## Track, print, and cancel

- `trackShipment(trackingNumber)` uses the GHTK label ID and returns the current status and original carrier code.
- `getLabel(shipment.ref)` returns the carrier's A6 PDF bytes.
- `cancelShipment(shipment.ref)` uses a scoped GHTK reference from the same account and environment. The carrier allows cancellation before pickup.

## GHTK API references

- [Environments and authentication](https://api.ghtk.vn/en/docs/submit-order/logistic-overview/)
- [Fee calculation](https://api.ghtk.vn/en/docs/submit-order/calculate-shipping-fee/) and [total fee semantics](https://pro-docs.ghtk.vn/3-shipping_api/)
- [Order creation](https://api.ghtk.vn/en/docs/submit-order/submit-order-express/)
- [Order lookup](https://api.ghtk.vn/en/docs/submit-order/tracking-status/) and [order status codes](https://api.ghtk.vn/en/docs/submit-order/webhook/)
- [PDF labels](https://api.ghtk.vn/docs/submit-order/print-label/) and [cancellation](https://pro-docs.ghtk.vn/3-shipping_api/#34-order-cancellation-api)
