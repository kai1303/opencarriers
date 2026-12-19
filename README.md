<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/branding/logo-dark.svg">
    <img src="assets/branding/logo-light.svg" alt="OpenCarriers" width="480">
  </picture>
</p>

<h1 align="center">OpenCarriers</h1>
<p align="center"><strong>One SDK. Any carrier.</strong></p>
<p align="center">
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-blue.svg"></a>
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-first-3178C6.svg">
  <img alt="Node.js 20 or newer" src="https://img.shields.io/badge/Node.js-20%2B-339933.svg">
  <img alt="70 provider packages" src="https://img.shields.io/badge/provider%20packages-70-2563eb.svg">
</p>

An open-source, TypeScript-first toolkit for integrating shipping providers through a consistent, type-safe API. Use your own carrier accounts, choose your API versions, and keep shipping logic inside your application.

**Status:** Early development · v0.1.0 · Node.js 20+ · 70 provider packages (including partial and gateway integrations).

[Quick start](#quick-start) · [Providers](#providers) · [Tree shaking](#tree-shaking-and-selective-imports) · [Versioning](#carrier-api-versioning) · [Label Studio](#label-studio) · [Contributing](#contributing)

> OpenCarriers is experimental and is not yet published to npm. Carrier adapters are tested with mocked responses, not certified against live carrier systems. Carrier accounts, credentials, charges and contractual restrictions still apply.

## Why OpenCarriers?

Every carrier has its own authentication, request formats, tracking statuses and API lifecycle. OpenCarriers puts a consistent interface over those differences without hiding carrier-specific functionality.

- **TypeScript-first:** IntelliSense for provider names, credentials, API versions and available methods.
- **Direct integrations:** Bring your own carrier credentials; no mandatory intermediary or hosted service.
- **Version control:** Select the carrier API version or profile your application needs.
- **Modular:** Use the unified SDK or install only the provider packages you need when published.
- **Extensible:** Add community providers, transports and label renderers without modifying the core.
- **Labels:** Retrieve carrier-generated labels or design custom templates using Label Studio.

## Quick start

For now, run from a local copy of the repository using Node.js 20 or newer:

```bash
npm install
npm run build
```

The workspace exposes `@opencarriers/sdk` for the built-in providers. In a TypeScript application inside the workspace:

```ts
import { createShipmentProvider } from '@opencarriers/sdk';

const shipping = createShipmentProvider({
  provider: 'australia-post',
  config: {
    credentials: {
      apiKey: process.env.AUSPOST_API_KEY!,
      apiPassword: process.env.AUSPOST_API_PASSWORD!,
      accountNumber: process.env.AUSPOST_ACCOUNT_NUMBER!,
    },
    environment: 'test',
    version: 'v1',
  },
});

const tracking = await shipping.trackShipment('YOUR_TRACKING_ID');
console.log(tracking.status);
```

Supply your own valid test credentials and tracking ID. Keep credentials on the server. When published, the intended installation command is `npm install @opencarriers/sdk`; that command is not a current distribution method.

## Tree shaking and selective imports

For production applications that use one carrier, import a selective entry point instead of the all-carrier registry:

```ts
import { createShipmentProvider } from '@opencarriers/sdk/seko';

const shipping = createShipmentProvider({
  provider: 'seko',
  config: { accessKey: '...', accountId: 'warehouse-au', currency: 'AUD' },
});
```

For dynamic carrier selection, use `@opencarriers/sdk/lazy` with `await createShipmentProvider(...)`. The same config inference and facade methods are preserved. The 70 carrier packages and the Open Logistics Specs adapter each have a selective entry point that loads the selected provider. The lazy entry loads carrier modules on demand. The full SDK remains available for convenience.

For smaller installations (not just bundles), use the standalone carrier packages and the core factory builder. See [selective imports and bundler testing](docs/tree-shaking.md) for details and limitations.

## Providers

The [Karrio comparison](docs/karrio-coverage.md) maps all 54 public profiles to their OpenCarriers counterparts. The table below lists implemented operations. **Native** means the method is on `client.native` and uses the carrier's own payload and response schema. See [native API clients](docs/native-clients.md) for authentication, examples and limitations. All direct integrations still need live validation.

| Provider ID | API profile | Rates | Create | Tracking | Labels | Cancel |
| --- | --- | --- | --- | --- | --- | --- |
| `australia-post` | `v1` | Yes¹ | Yes¹ | Yes | PDF / ZPL | Yes |
| `seko` | `omniparcel` | Yes | Yes | Yes | Inline PDF / PNG | Yes |
| `parcelpoint` | Consumer-defined | Gateway | Gateway | Gateway | Gateway | Gateway |
| `interparcel` | `orders-v1`, `orders-v2` | Yes | Yes² | Yes | PDF | — |
| `border-express` | `customer` | — | Caller decoder required | Yes | Native only | — |
| `dhl-express` | `mydhl` | Yes | Domestic / international³ | Yes | Inline PDF | — |
| `fedex` | `rest-v1` | Yes | Domestic / international³ | Yes | Inline PDF / PNG / ZPL | Single parcel / selected international multi-piece, before tender |
| `ups` | `rating-v2409` | Yes | Domestic / international³ | Yes | Inline GIF / PNG / ZPL; recovery GIF / ZPL | Whole shipment, before tender |
| `aramex-au` | `myfastway` | Yes | Domestic | Fastway v7 events (separate key) | PDF | Yes |
| `sherpa` | `v1` | Yes | Domestic | Current status | — | Yes |
| `couriersplease` | Consumer-defined | Gateway | Gateway | Gateway | Gateway | Gateway |
| `dhl-paket` | `shipping-v2` | — | German domestic, single parcel / Packstation / Postfiliale | Optional Unified API subscription | PDF / ZPL | Before closeout |
| `gls-de` | `shipit-5.2.5` | — | German domestic, single parcel | ShipIT backend | Inline PDF / PNG | Confirmed cancellation |
| `dpd-de` | `cloud-soap-v1` | — | Domestic Classic | Current status / native details | Inline PDF | — |
| `hermes-de` | `psf-v3` | — | — (parcel-shop/locker lookup) | — | — | — |
| `deutsche-post` | `products-v1` | — | — (product catalogue only) | — | — | — |
| `dhl-freight` | `unified-tracking` | — | — | Yes | — | — |
| `usps` | `tracking-v3r2` | — | — | Yes | — | — |
| `canada-post` | `tracking-rest-v2` | — | — | Summary / native details | — | — |
| `royal-mail` | `tracking-v2` | — | — | Normalized + native | — | — |
| `postnl` | `shipping-status-v2` | — | — | Normalized + native | — | — |
| `ninja-van` | `orders-v4.2` | — | Domestic single parcel | — | PDF waybill | Pending pickup |
| `ghn` | `shipping-v2` | Yes | Vietnam domestic, single parcel under 20 kg | Current status | A5 HTML print URL | Before pickup |
| `ghtk` | `open-api` | Yes | Vietnam domestic, single parcel, district-based addresses | Current status | A6 PDF | Before pickup |
| `colissimo` | `suivi-v2` | — | — | Limited normalized status | — | — |
| `jt-express-id` | `dashboard-tracking` | — | — | Events, status unknown | — | — |
| `evri` | Consumer-defined | Gateway | Gateway | Gateway | Gateway | Gateway |
| `aramex` | `tracking-v2` | — | — | SOAP | — | — |
| `dhl-universal` | `unified-tracking` | — | — | All divisions, optional service | — | — |
| `la-poste` | `suivi-v2` | — | — | Suivi | — | — |
| `gls-ca` | `smart4i-v1` | — | — | GLS Canada / Dicom | — | — |
| `easypost` | `v2` | Domestic | Selected rate | Tracker ID | PNG URL | Refund request |
| `shipengine` | `v1` | Domestic | Selected rate | Label ID | PDF / PNG / ZPL URL | Void |
| `allied-express` | `rest` | Native | Native | Native | — | Native |
| `allied-express-local` | `rest` | Native | Native | Native | — | Native |
| `amazon-shipping` | `shipping-v2` | Native | Native | Native | — | Native |
| `asendia` | `parcels` | — | Native | Native | Native | Native |
| `asendia-us` | `a1-v1` | Native | Native | — | — | Native |
| `boxknight` | `rest` | Native | Native | Native | Native | Native |
| `bpost` | `shm-v5` | — | Native | Native | Native | Native |
| `canpar` | `soap` | Native | Native | Native | Native | Native |
| `chronopost` | `cxf` | Native | Native | Native | — | Native |
| `dhl-express-xml` | `xml-pi` | — | Native XML document | — | — | — |
| `dhl-poland` | `webapi2` | — | Native | Native | — | Native |
| `dpd-benelux` | `soap` | — | Native | Native | — | — |
| `dpd-meta` | `meta` | — | Native | — | — | — |
| `easyship` | `2023-01` | Native | Native | Native shipment lookup | — | Native |
| `eshipper` | `v2` | Native | Native | Native | — | Native |
| `freightcom` | `legacy-xml` | — | Native XML document (deprecated) | — | — | — |
| `geodis` | `wsclient` | — | Native | Native | — | Native |
| `gls-group` | `shipit-rest` | — | Native | Native | — | Native |
| `hay-post` | `order` | Native | Native | Native | — | — |
| `hermes-hsi` | `hsi` | — | Native | Native | — | — |
| `landmark` | `xml` | — | Native | Native | — | Native |
| `locate2u` | `v1` | — | Native | Native stop lookup | — | Native |
| `nationex` | `rest` | Native | Native | Native | — | Native |
| `parcelone` | `rest` | — | Native | Native | — | Native |
| `austrian-post` | `shipping-soap` | — | Native | — | — | Native |
| `purolator` | `ews-pws` | Native | Native | Native | — | Native |
| `roadie` | `v1` | Native | Native | Native | — | Native |
| `sapient` | `v4` | — | Native | — | — | Native |
| `sendle` | `tracking` | — | — | Historical only | — | — |
| `smartkargo` | `exchange-v2` | Native | Native | Native | — | Native |
| `spring` | `mtapi` | — | Native | Native | — | Native |
| `teleship` | `rest` | Native | Native | Native | — | Native |
| `tge` | `mytoll` | Native | Native | — | — | — |
| `tnt` | `expressconnect` | Native | Native | Native | Native | — |
| `usps-international` | `v3` | Native | Native | Native | — | Native |
| `veho` | `rest` | Native | Native | Native | — | Native |
| `zoom2u` | `v1` | Native | Native | Native | — | Native |

¹ Australia Post normalized rates and creation currently cover domestic shipments with an explicit service ID. ² Interparcel supports domestic paid booking and defaults to its live endpoint; verify legacy profile availability. ³ Global normalized shipment creation covers standard parcels and a bounded DAP/DDP goods declaration workflow; special routes, customs filings and carrier-specific services are not covered. FedEx is synchronous only (up to 40 parcels). Rate quoting for customs-heavy routes remains incomplete. See [global shipment guide](docs/global-shipping.md). Gateway = user-supplied authorized ParcelPoint, CouriersPlease or Evri implementation; native HTTP APIs are not implemented. StarTrack is an explicit network configuration of `australia-post`, not another package. See [P1 Australian integrations](docs/p1-australia.md). See [German integrations](docs/germany.md) for the DHL Paket and GLS workflows, account requirements and limitations. See [DPD, Hermes and Packstation](docs/germany-next.md) for SOAP integration and service point lookup. See [advanced Germany integrations](docs/germany-advanced.md) for the bundled DPD decoder, DHL locations and returns, Postfiliale, Deutsche Post and DHL Freight. A dash means not implemented in the normalized API.

See the [GHN guide](packages/ghn/README.md) and [GHTK guide](packages/ghtk/README.md) for address requirements and booking recovery.

**Open Logistics Specs** is supported through a separate [protocol adapter](packages/open-logistics/README.md) for provider-hosted endpoints that implement the draft.

## Usage

### Compare carrier rates and book in batches

Register carrier instances by account alias, then pass the appropriate typed request to each.

```ts
import { OpenCarriers } from '@opencarriers/core';

const network = new OpenCarriers()
  .register('local', australiaPost)
  .register('express', fedex);

const comparison = await network.compareRates([
  { provider: 'local', request: australiaPostRateRequest },
  { provider: 'express', request: fedexRateRequest },
], { concurrency: 2 });
const cheapest = network.selectRate(comparison, {
  strategy: 'cheapest', currency: 'AUD',
});
```

For supported providers, pass an `idempotencyKey` in the booking request. See [caller-provided keys and carrier behavior](docs/orchestration.md#caller-provided-idempotency-keys).

The variables above are configured instances and carrier-specific requests. No exchange-rate conversion, automatic booking, retries or fallback are performed. See [orchestration](docs/orchestration.md), [new global providers](docs/global-next.md), and [release readiness](docs/release.md).

### Cancel shipments and recover existing labels

Use the original shipment reference returned by `createShipment()` to cancel a supported shipment. UPS also supports recovering a specific existing package label. See the [shipment lifecycle guide](docs/shipment-lifecycle.md) for typed examples, carrier restrictions and reconciliation of uncertain outcomes.

### Get rates

```ts
const rates = await shipping.getRates({
  from: { countryCode: 'AU', locality: 'Melbourne', region: 'VIC', postalCode: '3000' },
  to: { countryCode: 'AU', locality: 'Sydney', region: 'NSW', postalCode: '2000' },
  parcels: [{
    weight: { value: 500, unit: 'g' },
    dimensions: { length: 20, width: 15, height: 10, unit: 'cm' },
  }],
  serviceId: 'YOUR_ACCOUNT_PRODUCT_ID',
});
```

Use a product ID available on your carrier account. Rate requests and supported fields are inferred from the selected provider.

### Create shipments and retrieve labels

```ts
// After reviewing your selected carrier's required shipment fields:
const shipment = await shipping.createShipment(shipmentRequest);
const jobs = await shipping.createLabels({
  targets: [{ shipment: shipment.ref }],
  format: 'pdf',
  wait: false,
  groups: [{ group: 'Parcel Post', layout: 'A4-1pp', branded: true }],
});
```

The `shipmentRequest` is your typed, complete shipment input. See [label documentation](docs/labels.md) for layout options and asynchronous retrieval. Other providers can return labels inline, including DHL, FedEx and UPS. See [global shipment guide](docs/global-shipping.md) for typed customs and inline labels. Shipment creation can incur charges in production; reconcile ambiguous write failures instead of blindly retrying.

### Switch providers

```ts
const seko = createShipmentProvider({
  provider: 'seko',
  config: {
    accessKey: process.env.SEKO_ACCESS_KEY!,
    accountId: 'warehouse-au',
    currency: 'AUD',
    environment: 'test',
    version: 'omniparcel',
  },
});

const result = await seko.trackShipment('YOUR_SEKO_TRACKING_ID');
```

No generic annotations or casts are required for normal usage. Not all operations exist on every carrier, and carrier-specific required inputs remain typed.

## Carrier API versioning

```ts
const v1 = shipping.version('v1');
console.log(shipping.supportedVersions);
await v1.trackShipment('YOUR_TRACKING_ID');
```

Version selection returns a version-bound interface without mutating the original provider. Each adapter defines its own available profiles; these can group multiple native API families. Unsupported profile names fail explicitly. Carrier API versions are independent of OpenCarriers package releases.

## TypeScript

The factory uses discriminated configuration types and preserves the concrete return type. Your IDE suggests the selected provider's available fields, versions and facade methods. Unsupported methods are not exposed by static provider implementations. ParcelPoint and CouriersPlease gateway-dependent operations are optional and must be checked at runtime.

## Label Studio

Use portable JSON templates, millimetre-based layout and safe data bindings to design labels visually or generate them from code. Rendering engines are pluggable.

```bash
npm run build:editor
```

Open `packages/label-editor/studio.html` in a modern browser. The legacy HTML editor uses placeholder barcodes. The newer React editor supports Code 128 B preview encoding and SVG/PNG/PDF/ZPL preview exports. Carrier-approved templates and printer integrations are not included. Carrier-generated labels are separate from the template engine.

See the [Label Studio guide](docs/label-studio.md).

## Custom providers

Build a typed factory with only the carrier packages you need. The same mechanism accepts your own provider constructor.

```ts
import { createShipmentProviderFactory } from '@opencarriers/core';
import { createSEKO } from '@opencarriers/seko';

const createProvider = createShipmentProviderFactory({
  seko: createSEKO,
});
```

Community adapters can use structural contracts, `defineProvider`, `withFacade` and `createVersionSelector`. No mandatory base class or central registration. See the [factory guide](docs/provider-factory.md).

## Packages

| Package | Purpose |
| --- | --- |
| `@opencarriers/sdk` | Unified typed factory |
| `@opencarriers/core` | Contracts, facade, registry and version resolution |
| `@opencarriers/carrier-http` | Optional transport and authentication helpers |
| `@opencarriers/<provider-id>` | Independently usable carrier adapters |
| `@opencarriers/webhooks` | Optional verified tracking webhook processing |
| `@opencarriers/testing` | Offline provider conformance checks |
| `@opencarriers/labels` | Template engine and rendering contracts |
| `@opencarriers/label-editor-react` | Optional embeddable React label designer |
| `packages/label-editor` | Standalone visual editor prototype |

## Documentation

- [Provider factory](docs/provider-factory.md)
- [Facade API](docs/facade.md)
- [Shipping labels](docs/labels.md) and [Label Studio](docs/label-studio.md)
- [SEKO and ParcelPoint](docs/seko-parcelpoint.md)
- [Australian providers](docs/australia-expansion.md) and [market research](research/australia.md)
- [P1 Australian integrations](docs/p1-australia.md)
- [Global providers](docs/global-expansion.md) and [research](research/global.md)
- [Germany](docs/germany.md), [service points](docs/germany-next.md) and [advanced Germany integrations](docs/germany-advanced.md)
- [Brand guidelines](BRANDING.md) · [Migration notes](docs/rename.md) · [Changelog](CHANGELOG.md)

## Contributing

Contributions are welcome, especially carrier API research, additional adapters, tests and documentation. Read the [contribution guide](CONTRIBUTING.md), [code of conduct](CODE_OF_CONDUCT.md), and [provider development guide](docs/provider-development.md) before opening a pull request. See the [roadmap](ROADMAP.md) for open work.

```bash
npm install
npm test
npm run build
```

Tests include mocked HTTP responses, compile-time assertions and TypeScript language-service completion checks. New providers should document actual endpoints, version profiles, authentication, limitations and carrier-specific rules; include synthetic fixtures; preserve provider type inference; and avoid changes to the core unless a genuinely reusable contract is missing. Never commit live credentials or customer shipment data.

## Security and license

Run carrier operations on trusted servers. Do not expose credentials in browser applications or logs. Webhook payload parsing is not proof of authenticity.

Project source code is available under the [MIT License](LICENSE), subject to confirmation of the rights to publish it. See [SECURITY.md](SECURITY.md) for vulnerability reporting and [third-party notices](THIRD_PARTY_NOTICES.md). Carrier APIs, documentation, trademarks and labels remain subject to their own terms, including potential partner or certification requirements. OpenCarriers is not affiliated with or endorsed by any listed carrier.

### React Label Studio (experimental)

An optional React editor with source-owned shadcn/ui-inspired controls is available in [`packages/label-editor-react`](packages/label-editor-react). It uses the same portable templates and preview engine as the original standalone HTML editor. Run `npm run dev:editor:react` after installing dependencies. The editor is not included in the shipping SDK's dependency graph. The standalone React 18 demo has been browser-tested. Open `packages/label-editor-react/demo/offline.html` without installation. Normal Vite build and full React declaration typechecking remain pending.

## Release hardening

See [release hardening](docs/release-hardening.md) for typed quote results, PostNL tracking, DHL native proof-of-delivery details, conservative write-error handling and the offline package audit. Run `npm run release:audit` after building all libraries, including the optional React editor.
