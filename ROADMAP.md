# Roadmap

OpenCarriers is currently a development-stage TypeScript SDK. A listed provider package is not a certification of live carrier compatibility.

## Release readiness

- [ ] Verify project name, npm scope, domain, trademark and carrier distribution permissions.
- [ ] Enable GitHub private security reporting and review the license and third-party notices.
- [ ] Run CI with a fresh dependency install; measure production bundle sizes.
- [ ] Validate authorized sandbox contracts and live integration behavior without accidental bookings.
- [ ] Publish independent packages and provider documentation.

## Carrier coverage

- [ ] ParcelPoint and CouriersPlease native APIs (authorized specifications required).
- [ ] Border Express response decoder and freight pricing.
- [x] FedEx single-parcel cancellation and UPS shipment void / label recovery (mock-tested).
- [x] FedEx selected international multi-piece cancellation.
- [ ] Other FedEx multi-piece workflows, DHL Express and remaining cancellation where supported.
- [x] Aramex native tracking.
- [ ] Broader cancellation coverage.
- [ ] Hermes HSI booking and labels; Deutsche Post Internetmarke purchases; DHL Freight bookings.
- [ ] Broader international and multi-parcel workflows for German carriers.
- [ ] Research further UK, French, Dutch and other international providers.

## Label Studio

- [ ] Complete React/Vite production build checks.
- [ ] Add GS1-128, Data Matrix and QR encoding, scanner and printer verification.
- [ ] Verify and approve carrier-specific templates before operational use.

The roadmap is directional rather than a delivery commitment. See README for current capabilities.

## Global orchestration milestone

- [x] Multi-carrier rate comparison, exact price ordering, custom/fastest strategy and bounded batch booking.
- [x] Initial USPS, Canada Post, Royal Mail, PostNL, Ninja Van, Colissimo and J&T Indonesia integrations.
- [x] GHN domestic quotes, booking, tracking, A5 print links and pre-pickup cancellation.
- [x] GHTK district-based domestic quotes and booking, tracking, A6 PDF labels and pre-pickup cancellation.
- [ ] Verify GHTK’s two-level booking address contract.
- [x] Evri gateway. Native API remains pending.
- [x] Static docs, package release planning and read-only sandbox runner.
- [x] FedEx selected cross-border multi-piece cancellation; Aramex native scan events.
- [ ] Full DHL Express lifecycle and Border Express response mapping.
- [x] Preserve carrier-specific quote tokens in comparison result types.
- [x] PostNL normalized tracking, MyDHL native proof of delivery and initial date-based estimates.
- [ ] Other carrier delivery estimate mapping and remaining native booking capabilities.
- [ ] Live sandbox runs, bundle measurements, npm publication.

## Release hardening

- [x] Offline npm package audit and required README/license checks.
- [x] Exclude incremental build caches from packed artifacts.
- [x] Mark uncertain mutation outcomes on HTTP 408.
- [ ] Complete the remaining release gates in [docs/release-hardening.md](docs/release-hardening.md).
