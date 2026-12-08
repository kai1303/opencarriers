# Changelog

## Unreleased — release hardening

- Preserve carrier-specific rate types through comparison and selection.
- Normalize PostNL status and add MyDHL native proof of delivery and date-based delivery estimates.
- Mark HTTP 408 writes and unexpected normalization failures as uncertain outcomes.
- Add missing package READMEs, move TypeScript caches out of published output, and audit package dry-runs in dependency order.
- Keep all 25 providers, approved branding, and the independent Label Studio.
- Live API access, missing carrier schemas, publication, React/Vite and actual bundler checks remain open.

## Unreleased — global orchestration

- Added typed multi-carrier rate comparison, selection strategies and bounded batch booking.
- Added eight provider packages (seven direct partial integrations and Evri gateway).
- Added scoped FedEx international multi-piece cancellation and Fastway v7 tracking.
- Added static documentation generator, release planning and opt-in read-only sandbox checks.
- Carrier credentials, production certification, remaining booking methods and actual publication remain pending.


## Unreleased — Shipment lifecycle

- Add FedEx single-parcel cancellation and persist sender country and package count on new FedEx shipment references.
- Add UPS whole-shipment void and GIF/ZPL label recovery.
- Validate account, environment, API family and version/profile before shipment resource operations.
- Report uncertain cancellation outcomes with resource IDs; do not replay mutations automatically.
- Add 12 runtime tests and 2 IntelliSense checks.

## Earlier unreleased — OpenCarriers rebrand

- Renamed the workspace and package scope to `opencarriers` / `@opencarriers`.
- Renamed the core registry class to `OpenCarriers`. The typed factory, facade methods, provider IDs and version profiles remain unchanged.
- Added brand assets and updated the standalone and React label editors.
- Added open-source contribution, security, licensing and repository guidance.
- Preserved 17 provider packages and existing operation coverage; no new carrier API capabilities are claimed by this release.

## 0.1.0 — Development baseline

Initial modular TypeScript SDK, Australian/global/German provider adapters, carrier API profiles, selective and lazy imports, webhooks, conformance checks, label templates and React Label Studio. See the provider matrix and linked guides for supported operations and known limitations.
