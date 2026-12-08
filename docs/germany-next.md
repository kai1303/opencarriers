# German expansion — DPD Cloud, Hermes PSF, DHL Packstation

These adapters are experimental and tested offline, not certified. They add two distinct German API families without modifying the core contracts. No carrier credentials or production bookings were used.

## DPD Germany Cloud SOAP v1

Use the Cloud Service (partner + user credentials), not DPD Web Connect's Delis login and ShipmentService. `cloud-soap-v1` is an OpenCarriers profile for the Cloud SOAP endpoint and request Version 100. The stage endpoint defaults to the documented Cloud stage URL; production requires the authorized endpoint supplied by DPD. A different native API family will require a separate implementation.

```ts
import { createShipmentProvider } from '@opencarriers/sdk/dpd-de';

const dpd = createShipmentProvider({
  provider: 'dpd-de',
  config: {
    credentials: {
      partnerName: '...', partnerToken: '...',
      cloudUserId: 123, userToken: '...',
    },
    accountId: 'warehouse-de',
    environment: 'test',
    version: 'cloud-soap-v1',
  },
});
const shipment = await dpd.createShipment({
  ...shipmentRequest,
  serviceId: 'Classic',
  useAccountSender: true,
  recipientStreet: 'Example street',
  recipientHouseNumber: '1',
  shipDate: '2026-12-09T10:00:00+01:00',
  contents: 'Clothing',
  labelFormat: 'pdf',
  labelSize: 'A6',
});
const label = shipment.labels[0];
```

A restricted built-in XML decoder is now the default. Optionally override `decodeSoap` with a hardened application XML parser. The built-in parser rejects DTDs, entities beyond predefined/numeric references, malformed structures, SOAP faults and unsupported response shapes; it preserves identifiers as strings. It is designed for DPD's SOAP data subset, not a general XML implementation. Never log raw credentials, XML or labels. See [advanced Germany integrations](germany-advanced.md).

- `validateShipment(request)` sends `checkOrderData` instead of `startOrder`. A carrier rejection throws; it is not a successful validation result.
- `findServicePoints({latitude,longitude,service:'ConsigneePickup',limit:10})` uses `getParcelShopFinder` and returns German points. `ReturnService` and `Standard` are also accepted.
- `getTrackingDetails(id)` returns native decoded `getParcelLifeCycle` data. `trackShipment(id, {deliveryPostalCode})` now maps the current order status, without inventing full tracking history.
- Only single-parcel domestic Classic, account sender, explicit street/house number, PDF A4/A6 are supported. The account sender must match the actual warehouse. Dimensions are checked locally; the documented Classic sample transmits weight rather than dimensions. Rates, cancellation, delivery to a ParcelShop, cross-border shipments, ZPL, and Web Connect are pending. No automatic booking retries; reconcile uncertain outcomes before retrying.

## Hermes Germany PSF

```ts
import { createShipmentProvider } from '@opencarriers/sdk/hermes-de';
const hermes = createShipmentProvider({
  provider: 'hermes-de',
  config: { apiKey: '...', accountId: 'warehouse-de',
    environment: 'test', baseUrl: 'https://your-authorized-test-host.example/psfinder-api', version: 'psf-v3' },
});
const points = await hermes.findServicePoints({
  address: '10115 Berlin', kind: 'locker', limit: 10, radiusKm: 5,
});
const details = await hermes.getServicePoint(points[0]!.id);
```

The `psf-v3` string is an SDK profile referring to the published OpenAPI documentation route, not a claim that the request paths are versioned `/v3`. Searches support address strings or coordinates, HermesBox/PaketShop filters, radius, result limit and open-now filter. Germany only. Production defaults to the documented PSF base; test requires an explicitly authorized test URL. API keys travel in a header, not query parameters. A separate HSI booking contract is required for shipment creation and labels; those operations are not present. No polling-based tracking implementation.

## DHL Packstation

The existing `dhl-paket` `shipping-v2` provider accepts a typed locker destination on its German domestic shipment request:

```ts
await dhl.createShipment({
  ...shipmentRequest,
  serviceId: 'V01PAK',
  deliveryPoint: {kind: 'locker', lockerId: 123, postNumber: '123456789'},
});
```

The recipient `to.locality` and `to.postalCode` must be the locker locality and postal code. `to.name` is the private recipient name; do not supply a company. The locker ID is a three-digit integer and Postnummer a 6–10 digit string. The typed destination maps to the native Locker object rather than a street address. Verify account eligibility and the locker/customer combination in the DHL testbed. Location Finder and Postfiliale are implemented in the [advanced Germany integration guide](germany-advanced.md). Source for the Locker wire schema is a supplementary published schema, not an authenticated response.

## Research sources

- DPD Cloud documentation: https://esolutions.dpd.com/dokumente/DPD_Cloud_Service_Webservice_Dokumentation_DE.pdf (reviewed pages 7, 14 and 33–34; SOAP request examples and response structures).
- DPD native service: https://cloud.dpd.com/services/v1/DPDCloudService.asmx?op=setOrder
- DPD Web Connect: https://esolutions.dpd.com/entwickler/dpdwebservices/dokumentationen.aspx
- Hermes integration guide: https://de-api.hermesworld.com/docs/
- Hermes PSF: https://de-api.hermesworld.com/docs/applications/psf
- Hermes official OpenAPI schema: https://psf.hermesworld.com/psfinder-api/v3/api-docs
- DHL Parcel DE Shipping: https://developer.dhl.com/api-reference/parcel-de-shipping-post-parcel-germany-v2
- Supplemental DHL Locker schema: https://apis.io/schemas/dhl/dhl-shipment-order-request/

## Verification

Run `npm install`, `npm test`, `npm run test:bundles` from the workspace. The offline runtime and language-service tests use synthetic SOAP decoder results and mocked HTTP responses. They verify XML generation, request dispatch, validation, unsafe XML rejection, error handling, Hermes query mapping and Packstation request mapping. They include restricted SOAP parser tests with synthetic XML but do not verify actual carrier responses, production pricing, physical labels or account authorization. Independent module-loading checks cover all 17 selective entries; actual bundler tests and React production build were not run.
