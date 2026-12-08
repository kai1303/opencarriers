# Shipment cancellation and label recovery

OpenCarriers adds normalized shipment cancellation for FedEx and UPS, plus UPS small-package label recovery. These are independently selectable provider capabilities. The existing factory, version profiles, selective imports and carrier-specific type inference remain unchanged.

## FedEx — single parcel

```ts
import { createShipmentProvider } from '@opencarriers/sdk/fedex';

const fedex = createShipmentProvider({
  provider: 'fedex',
  config: { credentials: { clientId, clientSecret, accountNumber }, environment: 'test', version: 'rest-v1' }
});
const shipment = await fedex.createShipment(shipmentRequest);
// Only after explicitly deciding to cancel a single-parcel shipment before tender:
await fedex.cancelShipment(shipment.ref);
```

Persist the returned `FedExShipmentRef`, including `packageCount` and `senderCountryCode`. Older references lack these two fields; recover them from trustworthy original shipment records before migrating stored references. Do not guess them. The normalized operation requires exactly one parcel because FedEx multi-piece cancellation semantics vary by service and route. It uses `PUT /ship/v1/shipments/cancel`, with the shipping account, master tracking identifier, sender country and `DELETE_ALL_PACKAGES`. A true `output.cancelledShipment` is required. Pending email-label shipments and multi-piece cancellation are outside scope. Carrier confirmation does not establish a refund.

## UPS — whole shipment and existing package label

```ts
import { createShipmentProvider } from '@opencarriers/sdk/ups';

const ups = createShipmentProvider({
  provider: 'ups',
  config: { credentials: { clientId, clientSecret, accountNumber }, environment: 'test', version: 'rating-v2409' }
});
const shipment = await ups.createShipment(shipmentRequest);
// Store the shipment reference separately from each package tracking ID.
const packageId = shipment.labels[0]?.trackingNumbers?.[0];
if (packageId) {
  const label = await ups.getLabel(shipment.ref, packageId, 'gif');
  // Persist the existing carrier-generated document as returned.
}
// Only after explicitly deciding to void the complete shipment before tender:
await ups.cancelShipment(shipment.ref);
```

Whole shipment void uses `DELETE /api/shipments/v2409/void/cancel/{shipmentidentificationnumber}` without a package filter. The normalized operation requires positive transaction and summary confirmations and checks any returned package results. This does not implement partial-package void or specialized Roadie/return scenarios. Do not pass a package tracking number in place of the shipment reference.

Label recovery uses `POST /api/labels/v1/recovery`, with a package tracking number and requested format (`gif` or `zpl`). No shipment creation, printing or email delivery is requested. The response must include the matching shipment identification number and exactly one matching package label, with the requested format and expected file signature. UPS v1 documents the ZPL request example but parts of its response schema describe only GIF/PDF; ZPL availability remains subject to live verification. PDF/PNG recovery and specialized Mail Innovations/Roadie labels are not implemented. A missing shipment ID fails closed, even if the carrier schema permits its omission.

## Failure handling

Both cancellation paths validate carrier, native API version, SDK profile, API family, account and environment before contacting the carrier. These metadata checks prevent accidental misuse, not malicious fabrication of references; carrier authorization remains essential. Do not retry cancellation automatically when a network/HTTP 5xx/invalid response leaves the outcome uncertain. Inspect `ShippingError.context.outcomeUnknown` and `resourceId`, reconcile with the carrier, and decide on any follow-up explicitly. HTTP success alone does not confirm cancellation. Retain labels and audit records until the carrier confirms the final state. The native API client remains an escape hatch, not a normalized workflow.

## Sources and verification

- FedEx official Ship API documentation: https://developer.fedex.com/api/en-vn/catalog/ship/docs.html (cancellation requirements, multi-piece distinctions). Request schema: https://developer.fedex.com/api/fi-fi/catalog/ship/docs.html/1000 ; supplementary response example: https://docs.intelligent.page/connectors/fedex .
- UPS official shipping OpenAPI: https://github.com/UPS-API/api-documentation/blob/main/Shipping.yaml (v2409 void and v1 label recovery; request and response schemas).

All new tests use synthetic mocked responses. No authenticated bookings or cancellations have been made. Verify account entitlements, carrier cutoffs, format availability and refund policies before production deployment. No guarantee of carrier approval or certification is implied. The full local SDK regression suite passed using Node 22 and TypeScript 5.8.3 with workspace symlinks; a clean dependency install, real bundler tests and React production build were not performed for this milestone.
