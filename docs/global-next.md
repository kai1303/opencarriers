# Global provider expansion

All examples use authorized credentials, mock fixtures and explicit API versions. No live calls or certification are implied.

| Package | Profile | Current scope |
|---|---|---|
| `usps` | `tracking-v3r2` | OAuth; POST tracking; ZIP and mailing-date options |
| `canada-post` | `tracking-rest-v2` | Legacy Basic/XML tracking summary and native details |
| `royal-mail` | `tracking-v2` | IBM subscription credentials; normalized tracking and native events; explicit authorized sandbox URL |
| `postnl` | `shipping-status-v2` | API key; normalized and native status |
| `ninja-van` | `orders-v4.2` | Domestic single-parcel order, pending-pickup cancellation, PDF waybill |
| `colissimo` | `suivi-v2` | La Poste tracking subscription, Colissimo holder only, limited status mapping |
| `jt-express-id` | `dashboard-tracking` | Indonesia contract tracking URL, Basic authentication, native scan events; status unknown |
| `evri` | User-defined | Injected authorized gateway; not a native Evri HTTP client |

Use `@opencarriers/sdk/<provider-id>` for selective import, `@opencarriers/sdk/lazy` for deferred loading, or standalone carrier packages. Native details may contain private shipment data; do not log or expose them publicly. No unverified booking endpoints are exposed.

Ninja Van: use Singapore for sandbox scenarios; production requires audited access. Persist and scope tokens and waybills; supply `tokenProvider` and `waybillStore` for durable caching. Wait for successful processing/appropriate webhook before requesting a waybill. The SDK does not implement the full integration audit, webhook, or logout workflow. This adapter does not auto-retry writes. Booking only supports a domestic single parcel, no pickup booking. Labels and cancellation require original scoped references.

Aramex AU: separate optional `tracking: {apiKey,baseUrl}` uses Fastway v7, JSONRAW, with Australian country code 1. `trackShipment` preserves scan descriptions and codes but reports unknown normalized aggregate status; native details are available. Do not log the URL (it contains a query credential). Authorized test URL required in test mode.

FedEx: single parcel and selected cross-border multi-piece master cancellation only. The service and destination must be present on a multi-piece reference. No US domestic multi-piece cancellation or package-specific deletion. DHL Express and Border Express remaining workflows are not completed; verify native schemas and authorized booking responses before implementation.

See [research](../research/global-next.md) and [release readiness](release.md).

PostNL now exposes `trackShipment()` as well as native `getTrackingDetails()`.
