# SEKO and ParcelPoint integration

Experimental implementation; public API documentation reviewed 2026-12-07. All automated tests use synthetic data and mock transports. Do not use live credentials in test fixtures or commit them. Neither provider is affiliated with or endorses OpenCarriers.

## SEKO OmniParcel

```ts
import { createSEKO } from '@opencarriers/seko';
const seko = createSEKO({
  accessKey: process.env.SEKO_ACCESS_KEY!,
  accountId: 'warehouse-au', // unique, non-secret local account alias
  currency: 'AUD', // confirm billing currency with SEKO
  environment: 'test',
  version: 'omniparcel'
});
const api = seko.version('omniparcel');
const rates = await api.getRatesDetailed({
  from, to, parcels, reference: 'ORDER-001', commodities
});
const selected = rates.rates[0]; // validate selection before use
const shipment = await api.createShipment({
  from, to, parcels, reference: 'ORDER-001',
  carrierName: selected.carrierName,
  serviceId: selected.serviceId,
  labelFormat: 'pdf', commodities
});
// Persist the official label payload and shipment references immediately.
console.log(shipment.ref.id, shipment.labels.length);
```

`from` and `to` are complete contact addresses (name, phone, email, address lines, locality, postcode, country code, region when appropriate). Parcel dimensions are required. Use the documented native commodity objects for international shipments; country-specific customs, tax IDs and other special options may require the native client. Do not assume all cross-border routes have been validated. `shipments.create` accepts one parcel, while `shipments.createConsignments` returns every consignment for multi-parcel requests. If creation reports ambiguous or partial results, reconcile them before retrying. `rates.quoteDetailed` keeps hidden rates, rejected rates and validation errors; do not treat hidden rates as eligible without account-specific review.

`omniparcel` is an SDK profile ID, not a claim that the carrier has a global API version. The native version identifiers and routes differ by operation:

| Operation | POST path |
| --- | --- |
| Create | `/labels/printshipment` |
| Quote | `/ratesqueryv1/availablerates` |
| Cancel | `/labels/delete` |
| Track | `/labels/statusv2` |
| Manifest | `/v2/publishmanifestv4` |

The direct client supports staging/production, configurable trusted HTTPS base URL and injected transport. It uses the `access_key` header. No silent fallback, no redirect, no automatic write retries. Account aliases must be unique for each credential/site combination. Use `api.extensions.client` for advanced native calls. Labels are returned at creation, not via a separate label download call. Persist them; reprint is a printer operation, not a retrieval API. This SDK requests PDF/PNG 100×150 mm; ZPL is documented but account/carrier-dependent and not implemented. Tracking uses consignment identifiers. Webhook parsing is available but **does not authenticate** requests; verify the configured Username/Password headers at your server before parsing and apply deduplication there. No webhook registration, live testing, full customs validation, rate limiting middleware, printer integration or carrier-approved custom label template is supplied.

Sources: [SEKO API index](https://seko.atlassian.net/wiki/spaces/RSC/pages/2470118820/API%2BDocumentation), [creation](https://seko.atlassian.net/wiki/spaces/RSC/pages/2470118881), [parameters](https://seko.atlassian.net/wiki/spaces/RSC/pages/2470118866), [rates](https://seko.atlassian.net/wiki/spaces/RSC/pages/2470118933), [delete](https://seko.atlassian.net/wiki/spaces/RSC/pages/2470118969), [manifest](https://seko.atlassian.net/wiki/spaces/RSC/pages/2470118988), [tracking](https://seko.atlassian.net/wiki/spaces/RSC/pages/2470119007).

## ParcelPoint (Hubbed)

Public sources describe domestic Click & Collect, drop-off delivery, returns, and distinct service credentials. They do not establish native endpoint paths, wire formats, authentication schemes or supported native API versions. This package provides an adapter **boundary**, not a direct HTTP client. No forced aggregator dependency.

```ts
import { createParcelPoint, type ParcelPointGateway } from '@opencarriers/parcelpoint';
// Implement authorized native calls (or a chosen aggregator) in your own gateway.
const gateway: ParcelPointGateway = myAuthorizedGateway;
const pp = createParcelPoint({
  accountId: 'warehouse-au', environment: 'test',
  versions: { 'my-contract': gateway }, defaultVersion: 'my-contract'
});
const api = pp.version('my-contract');
const locations = await api.findServicePoints?.({
  postcode: '3000', service: 'click_collect'
});
if (api.createShipment && locations?.length) {
  const delivery = await api.createShipment({
    from, to, parcels, serviceId: 'click_collect',
    service: 'click_collect', servicePointId: locations[0].id
  });
  // Persist delivery.ref and delivery.labels.
}
```

The gateway provides whichever functions it supports: `findPoints`, `quote`, `createDelivery`, `createReturn`, `track`, `cancel`. Pass function properties or already-bound methods. Only corresponding capabilities are exposed; cancellation belongs to delivery capability. Gateway handles credentials, request mapping, network behavior, and actual native response validation. Scope aliases must be unique per account. `my-contract` is a user-selected gateway profile name, not a documented ParcelPoint version. Multiple profile names and independent gateways may coexist. The bridge currently enforces a domestic, single-parcel workflow and explicit service point; verify native service-specific requirements before extending it. Direct integration requires ParcelPoint's authorized API specification, test credentials for each service, and examples of label, tracking, location, return and booking responses.

Sources: [ParcelPoint business FAQ](https://parcelpoint.com.au/about-us/), [ShipStation ParcelPoint integration guide](https://docs.shipstation.com/apis/docs/carriers/parcelpoint-guide). ShipStation service codes are aggregator codes, not verified native ParcelPoint codes.

## Label Studio

Existing template and renderer packages are unchanged. Official carrier labels returned from SEKO and the ParcelPoint gateway use the shared `ShippingLabel` format. Do not reconstruct or modify a carrier shipping label without approval. Preview SVGs remain non-shippable.
