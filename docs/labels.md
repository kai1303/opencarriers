# Shipping labels

Label support is optional and composable. Consumers may use the official carrier label, or explicitly request carrier metadata and plug in their own approved rendering engine. The two Australia Post flows create different shipments; choose before creating the shipment.

## Carrier-generated labels

```ts
const api = carrier.version('v1');
const shipment = await api.createShipment(request);
const jobs = await api.createLabels({
  targets: [{ shipment: shipment.ref }],
  format: 'pdf',
  wait: false,
  groups: [{ group: 'Parcel Post', layout: 'A4-1pp', branded: true }]
});
for (const job of jobs) {
  const current = job.status === 'pending'
    ? await api.getLabel(job) : job;
  // If still pending, schedule another GET with rate-limit-aware backoff.
  // If completed, download document.content.url without API auth headers.
  // If failed, handle the error; do not recreate the shipment automatically.
}
```

Select `zpl` for supported thermal printer workflows. Choose carrier-specific groups, layouts and branding appropriate to your products and stationery. The documented 50-parcel ZPL limit is enforced for explicit parcel selections; full shipment counts are checked by the carrier. Jobs may be pending, completed or failed, and one request may return several jobs. Persist job references and returned documents securely. Label URLs may expire and contain sensitive access tokens; do not log them or forward carrier auth headers. Download with an appropriate trusted-host policy, and store files securely if needed. No automatic polling, downloading or printing is provided in this starter.

## Custom label construction

```ts
import { renderLabels } from '@opencarriers/core';

const prepared = await api.prepareCustomLabels(request);
// IMPORTANT: this creates the shipment. Save prepared securely immediately.
// Do not also call shipments.create for the same parcel.
// approvedRenderer is supplied by your application or a third-party plugin.
const labels = await renderLabels(prepared, approvedRenderer);
```

`LabelRenderer<M>` has an ID, independent template version and async render method. It receives original request, shipment reference and per-parcel native metadata. A renderer can use a PDF library, ZPL, SVG or a custom print pipeline without adding any of those dependencies to core. `examples/preview-renderer.mjs` illustrates this extension contract with non-shippable preview output only.

Australia Post's `generate_label_metadata` flag is domestic-only and eligible products/accounts may vary. With this flag enabled, Create Label is rejected; Get Shipment does not return the metadata again. Do not reconstruct or guess tracking IDs, GS1 barcode contents or routing codes. Approved production templates need carrier-specific dimensions, barcodes, routing, logo permissions and physical print validation. Custom labels also require the appropriate tracking details when lodging/manifesting shipments. This starter does not implement a carrier-approved renderer or normalized custom-label manifest flow. Use the native order operation only after verifying the required payload for your approved workflow. A timeout or a malformed response after shipment creation can mean the shipment exists; reconcile rather than retry blindly.

## Official references

- https://developers.auspost.com.au/apis/shipping-and-tracking/reference/create-labels
- https://developers.auspost.com.au/content/apis/shipping-and-tracking/reference-get-label.html
- https://developers.auspost.com.au/content/apis/shipping-and-tracking/info/api-resources/generate-label-metadata.html
- https://developers.auspost.com.au/apis/shipping-and-tracking/info/api-resources/labels
- https://developers.auspost.com.au/apis/shipping-and-tracking/info/api-resources/faq
