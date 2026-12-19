# @opencarriers/ghn

GHN shipping for domestic shipments in Vietnam. The `shipping-v2` profile supports quotes, booking, current tracking status, A5 print links, and pre-pickup cancellation. Tests use synthetic carrier responses. Live compatibility requires validation with an authorized GHN shop.

## Configure the provider

Provide the GHN API token and numeric shop ID from the same environment. The default environment is `test`, which uses GHN staging. Select `production` explicitly for live requests. Keep the token on your server.

```ts
import { createShipmentProvider } from '@opencarriers/sdk/ghn';

const ghn = createShipmentProvider({
  provider: 'ghn',
  config: {
    token: process.env.GHN_TOKEN!,
    shopId: Number(process.env.GHN_SHOP_ID),
    environment: 'test',
  },
});
```

## Quote and book

Use the current two-level GHN address catalogue. Set `region` to the province or municipality name, `locality` to the ward or commune name, and `lines` to the street address. Quotes also require the numeric GHN ward ID in `wardId`. Booking uses the catalogue names and also requires a name and phone number at each end. Both flows accept one measured parcel under 20 kg on GHN service type `2`.

`getRates` returns a fee in VND. For `createShipment`, provide a unique shop-level `reference` of up to 50 characters, a goods description in `content`, the fee payer in `paymentBy`, and GHN's inspection instruction in `requiredNote`. Optional `codAmount` and `insuranceValue` are whole amounts in VND.

If GHN returns an uncertain booking outcome, call `getShipmentByReference(reference)` to look up the original order before submitting again. When a malformed booking response contains a tracking code, the SDK preserves it in `ShippingError.context.resourceId`. You can supply an abort signal as the last argument to bound the wait.

You may supply `idempotencyKey` in place of `reference` for booking. Both map to `client_order_code` and must match if supplied together. Use that same value for lookup and reconciliation.

## Track, print, and cancel

- `trackShipment(trackingNumber)` returns the current status and GHN's original status code.
- `getLabel(shipment.ref)` returns a carrier-hosted A5 HTML print link. Generate it just before printing because it expires after about 30 minutes.
- `cancelShipment(shipment.ref)` requires the GHN shipment reference from the same shop and environment. GHN allows cancellation before pickup.
- Store the shipment reference and your client order reference for later reconciliation.

## GHN API references

- [Addresses and ward IDs](https://developer.ghn.vn/en/docs/master-data/get-ward-new)
- [Fee calculation](https://developer.ghn.vn/en/docs/order/calculate-fee)
- [Order creation](https://developer.ghn.vn/en/docs/order/create)
- [Tracking by order code](https://developer.ghn.vn/en/docs/order/info) and [lookup by client reference](https://developer.ghn.vn/en/docs/order/info-by-client-code)
- [A5 print links](https://developer.ghn.vn/en/docs/order/print)
- [Cancellation](https://developer.ghn.vn/en/docs/order/cancel)
