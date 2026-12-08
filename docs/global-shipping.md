# Global shipment creation, carrier labels and customs

## Status and scope

All examples are workspace TypeScript examples, not proof of successful live bookings. The three carrier constructors default to test environments. Production creation may incur charges. Use eligible services returned by your account and confirm carrier onboarding, route-specific data requirements and certification before production. No live requests were made in this release.

| Provider | Native shipping endpoint | SDK profile | Inline label formats | Customs workflow |
| --- | --- | --- | --- | --- |
| FedEx | POST `/ship/v1/shipments` | `rest-v1` | PDF, PNG, ZPL (ZPLII) | Standard goods, DAP / DDP, explicit payer account, optional commercial invoice |
| UPS | POST `/api/shipments/v2409/ship` | `rating-v2409` | GIF, PNG, ZPL | Standard goods, DAP / DDP, explicit payer account and DAP billing postcode, commercial invoice request |
| DHL Express | POST `/mydhlapi/shipments` (test uses `/mydhlapi/test/shipments`) | `mydhl` | PDF | Non-declarable or standard declarable goods, DAP / DDP, optional commercial invoice |

These are intentionally bounded normalized workflows, not the complete carriers' APIs. FedEx synchronous creation supports up to 40 packages. Asynchronous shipping, cancellation, label recovery, returns, tax IDs, special product services, duties/landed-cost quotes, ETD/paperless upload, export licences, dangerous goods, third-party freight billing, non-goods international FedEx/UPS shipments and route-specific mandatory forms remain outside this release. Existing rate methods are preserved and do not yet support every customs-heavy rate request. UPS paperless invoice service can return a form group reference instead of document bytes; check the returned documents and carrier requirements before dispatch. No claim of label approval or customs compliance is made.

## Quick start

```ts
import { createShipmentProvider } from '@opencarriers/sdk/fedex';
import type { CreateShipmentRequest } from '@opencarriers/core';

const fedex = createShipmentProvider({provider:'fedex',config:{
  credentials:{clientId:'...',clientSecret:'...',accountNumber:'...'},
  environment:'test',version:'rest-v1'
}});

declare const request: CreateShipmentRequest; // Real contacts, parcels and eligible FedEx service ID.
const shipment = await fedex.createShipment({
  ...request,
  shipDateStamp:'2026-12-09', // Replace with the desired date.
  pickupType:'USE_SCHEDULED_PICKUP',
  labelFormat:'pdf'
});
console.log(shipment.ref, shipment.trackingNumber, shipment.labels);
```

UPS uses `labelFormat: 'gif' | 'png' | 'zpl'` and `version('rating-v2409')`; DHL takes `plannedShippingDateAndTime`, `description` and `isCustomsDeclarable` instead. For valid ZPL stock, FedEx defaults to `STOCK_4X6`; paper labels default to `PAPER_4X6`. Options remain discoverable by TypeScript, including after lazy or selective import.

## Shared customs model

```ts
import type { CustomsDeclaration } from '@opencarriers/core';

const customs = {
  incoterm:'DAP',
  purpose:'sale',
  declaredValue:{amount:'20.20',currency:'AUD'},
  invoice:{number:'INV-001',date:'2026-12-09'},
  commodities:[{
    description:'Cotton shirt', quantity:2,
    unitValue:{amount:'10.10',currency:'AUD'},
    countryOfOrigin:'VN', hsCode:'610910',
    netWeightKg:0.1, grossWeightKg:0.15
  }]
} satisfies CustomsDeclaration;
```

Use the real goods descriptions, classification, origin and price; the example is synthetic. `unitValue` and weights are per unit. `declaredValue` equals the exact sum of quantity × unit value (decimal arithmetic at up to six fractional digits). This is a goods-only valuation workflow, not a general-purpose customs calculator. No extra freight, insurance or adjustments are silently inserted. Supply `countryOfManufacture` when different from origin; FedEx and DHL's manufacturing-country fields otherwise use origin. UPS sends origin. For routes requiring distinct origin and manufacture on the declaration, tax identifiers, extra charges or licences, use the native API and verified carrier requirements. DAP is recipient duties billing; DDP is sender duties billing. Incoterms do not replace actual customs or payment instructions.

```ts
// Use a cross-border shipment request with a service selected for this carrier.
const shipment = await dhl.createShipment({
  ...internationalRequest,
  plannedShippingDateAndTime:'2026-12-09T10:00:00 GMT+11:00',
  description:'Cotton shirts',
  isCustomsDeclarable:true,
  customs,
  requestCommercialInvoice:true
});
```

With DHL DDP, use `customs: {...customs, incoterm:'DDP'}` and supply `dutyAccountNumber` explicitly. With FedEx DAP or DDP, supply `customs` (including `purpose`), `dutyAccountNumber`, and the desired label/pickup/date options; the invoice date must equal the ship date in the normalized FedEx workflow. UPS DAP also requires `dutyAccountPostalCode` and a shipment description. UPS requests the commercial invoice via InternationalForms and preserves any PDF and `customsFormGroupId`. These options are discriminated unions, not `any`.

## Response contract

`ShipmentWithLabels` extends the existing `Shipment` without forcing other adapters to change. It carries `ref`, `trackingNumber`, `parcels`, `labels`, and optional `documents`. `ShippingLabel` now optionally exposes associated `trackingNumbers` and `copiesToPrint`. `ShipmentDocument` separates customs paperwork from parcel labels. `ResourceRef` distinguishes the native `apiVersion` from optional SDK `apiProfile` when they differ (e.g. UPS `v2409` and `rating-v2409`). Other existing adapters retain their original reference semantics for compatibility.

Carrier labels are returned unmodified as base64. The adapter checks base64 decoding and expected signatures (not full PDF/image/ZPL validation, label scannability, or printer certification). Decode on a trusted backend, preserve the original bytes, and store the label with its shipment/parcel IDs and access controls. Label Studio remains separate and must not modify carrier-issued barcodes or replace approved labels with preview templates.

## Failure semantics

Creation is never automatically replayed after OAuth rejection, network failure, invalid response or HTTP 5xx. Reads retain their existing OAuth refresh behavior. `ShippingError.context.outcomeUnknown` marks potentially committed writes. When a shipment ID is recoverable, `context.resourceId` carries that ID for reconciliation. A timeout or missing label does not imply that no chargeable shipment exists. The caller must reconcile with the carrier before retrying. Native client calls are not normalized and do not provide the same recovery metadata; they are intentionally escape hatches.

## P0 model review

- Preserve `CreateShipmentRequest`, `RateRequest`, `Shipment`, `ShippingLabel` and the flat facade for existing providers. New fields are additive and carrier-specific constraints are expressed with typed request extensions.
- Keep monetary values as decimal strings in common models; convert to number only for native APIs that require it. Units remain explicit and package measurements are normalized at adapter boundaries (existing metric conversion rounds upwards).
- Keep shipment/master tracking, parcel tracking, API family, carrier version/profile and account/environment identifiers distinct.
- Do not require optional labels/documents for every carrier. Keep custom rendering independent and do not generate a replacement carrier label on a missing response.
- Treat customs validation as syntactic/consistency checks, not tariff or compliance validation. Further model review needed for multipiece routing, freight dimensions, country-specific address/tax identifiers, charge breakdowns, event time zones, label recovery and partial write results.

## Reference research

- FedEx official Ship API: https://developer.fedex.com/api/en-ai/catalog/ship/v1/docs.html and https://developer.fedex.com/api/fi-fi/catalog/ship/docs.html/1000 . Synchronous/async workflows and label modes. Supplementary REST fields: https://docs.rocketshipit.com/rs/docs/fedex-api-parameters.html and https://docs.intelligent.page/connectors/fedex . Full current official field schema and authenticated responses still require verification.
- UPS official OpenAPI: https://github.com/UPS-API/api-documentation/blob/main/Shipping.yaml ; official Postman samples: https://www.postman.com/ups-api/ups-apis/documentation/am3xnf8/ups-shipping . Shipping v2409, payment charge types 01/02, international forms, per-package labels.
- DHL official developer portal: https://developer.dhl.com/api-reference/mydhl-api-dhl-express (direct access rejected during review). Supplemental REST example https://gist.github.com/th-shubham/dfe95b296230ed2aece8bcb5754514e5 and https://github.com/sonnenglas/mydhl-php-sdk . REST-specific payload mapping needs official schema and live validation.

Tests use original synthetic fixtures only; no proprietary API specifications are bundled. License and carrier distribution terms need separate review.
