# Advanced Germany integrations

Experimental, offline-tested SDK operations. No authenticated carrier calls or postage purchases have been made. The carrier's terms, service eligibility and account authorization remain controlling.

## DPD Cloud SOAP

The built-in restricted XML decoder is the default; `decodeSoap` remains an optional override. It preserves leading zeros, handles repeated children and standard XML character references, rejects DTDs and unsupported/malformed structures, and has size/depth limits. It is not a complete XML or WSDL validator. Production responses must be verified with authorized credentials.

```ts
const tracking = await dpd.trackShipment('YOUR_PARCEL_NUMBER', {
  deliveryPostalCode: '10115',
});
```

The normalized operation reads the current `getOrderStatus` checkpoint. Unknown native status codes remain `unknown`; timestamps lacking explicit timezones are not converted. `getTrackingDetails()` preserves native `getParcelLifeCycle` data for advanced use. Full normalized tracking history, DPD Web Connect, pricing, cancellation and parcel-shop delivery remain separate work.

## Shared service points

Core exports `ServicePoint` and `ServicePointSearch`. DPD, Hermes, ParcelPoint and DHL location results share provider ID, ID, kind and address. Carrier-specific search inputs are retained; they are not yet interchangeable. ParcelPoint is still an injected gateway. The location lookup ID may differ from the number used to address a shipment; `deliveryIdentifier` represents the latter when available. Do not use it interchangeably with the lookup ID.

## DHL Postfiliale and Packstation

```ts
await dhl.createShipment({
  ...shipmentRequest,
  serviceId: 'V01PAK',
  deliveryPoint: { kind: 'post_office', retailId: 502, postNumber: '123456789' },
});
```

Use the location's locality and postcode and the actual recipient's name. This is German domestic single-parcel delivery. The adapter currently requires a 6–10 digit Postnummer, no recipient company, and a retail ID of 401–999. Packstation is still selected with `kind: 'locker'` and `lockerId`. Account-specific rules and exact field mappings require carrier verification.

## DHL Location Finder and Returns

Both are independent API subscriptions on the existing DHL Paket facade. Configure `locations` and/or `returns` in addition to shipping credentials. Location Finder requires an explicitly supplied test URL in test mode, because the default endpoint is live. Methods report missing subscription configuration rather than silently falling back.

```ts
const dhl = createShipmentProvider({
  provider: 'dhl-paket',
  config: {
    credentials: { apiKey: '...', apiSecret: '...', username: '...', password: '...' },
    billingNumber: '...', accountId: 'warehouse-de', environment: 'test',
    version: 'shipping-v2',
    locations: { apiKey: '...', baseUrl: 'https://your-authorized-test-host.example' },
    returns: { apiKey: '...', apiSecret: '...', username: '...', password: '...', receiverId: '...' },
  },
});
const points = await dhl.findServicePoints({
  latitude: 52.52, longitude: 13.405, kind: 'locker', radiusKm: 5, limit: 10,
});
const returnShipment = await dhl.createReturn({ from: customerAddress, reference: 'RMA-001' });
```

`getServicePoint(id)` retrieves a matching location; `getReturnReceivers()` returns the native receiver catalogue. Return creation targets a configured receiver and returns a carrier-generated PDF. It may create a chargeable resource. No automatic write retry; reconcile ambiguous failures before creating another return. Return resource references are scoped to the returns API, not outbound label endpoints. QR returns, international returns and return cancellation are not implemented. The full official return specification was unavailable; mappings use supplementary published examples and require live validation.

Location data is subject to DHL's API terms, including restrictions on storage, modification, use and competitive analysis. Do not assume an open-source software license grants rights to redistribute carrier data.

## Deutsche Post

```ts
const post = createShipmentProvider({
  provider: 'deutsche-post',
  config: { apiKey: '...', accountId: 'warehouse-de', environment: 'production', version: 'products-v1' },
});
const products = await post.getProducts();
```

Only the Internetmarke partner products catalogue is implemented. The response is native, typed `unknown` pending schema validation. Production-only default endpoint; a test/mock URL must be explicit. No digital postage purchase, stamp generation or wallet operation is implemented.

## DHL Freight

```ts
const freight = createShipmentProvider({
  provider: 'dhl-freight',
  config: { apiKey: '...', accountId: 'warehouse-de', environment: 'production', version: 'unified-tracking' },
});
const tracking = await freight.trackShipment('YOUR_FREIGHT_ID');
```

This is an independent read-only Unified Tracking profile for freight shipments. The separate Freight booking and rating APIs are not yet implemented. Both new providers support full, selective and lazy factory entry points. No unsupported booking methods are advertised.

## Hermes HSI

Hermes PSF remains a native parcel-shop/locker lookup integration. Shipment booking and shipping labels require the authorized HSI schema; these operations remain blocked. No guessed endpoints or stub methods are exposed.

## Verification

Run `npm install`, `npm test`, `npm run test:bundles`. Offline runtime tests and actual TypeScript language-service completion checks pass. The React editor and actual esbuild/Rollup builds were not rerun. Live responses, account eligibility, carrier terms, physical label and scanner validation remain outstanding. See [research](../research/germany-advanced.md).
