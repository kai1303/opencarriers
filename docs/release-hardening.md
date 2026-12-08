# Release hardening

## Implemented

- `compareRates` and `selectRate` retain provider-specific rate types discriminated by registered alias. Rates from mismatched carrier IDs are rejected.
- HTTP 408 after a dispatched mutation is an uncertain outcome, like transport or 5xx errors. Reconcile before retrying. Unexpected response normalization failures retain available shipment IDs.
- MyDHL rates normalize explicit estimated local delivery dates to calendar-day differences. They are estimates, not promises; missing or invalid dates are omitted. MyDHL `getProofOfDeliveryDetails` exposes a native read-only response. Full normalized proof-of-delivery retrieval and booking lifecycle are not certified.
- PostNL tracking validates the matching barcode and maps documented current/complete status codes, preserving native events. Coarse status codes are not a guarantee that the recipient physically has a parcel; detailed contemporaneous locker scans refine the status where available.
- `npm run release:audit` runs offline npm pack dry runs for every public workspace, verifies entry points, license/README, internal dependency order and packaged cache/secret-file exclusions. No publish, registry calls or carrier calls. It exits nonzero if any package is blocked. A pass does not certify publication readiness.

## Open gates

| Item | Required to finish |
| --- | --- |
| Border Express | Authorized create response and price schemas, fixtures and test account. Existing injected decoder retained. |
| ParcelPoint, CouriersPlease, Evri | Native partner API contracts, credentials and consent; gateway integrations remain explicit. |
| DHL Express | Approved remaining mutation schemas (pickup, document upload etc.), operation-specific conditions, certification. Do not conflate cancelling a pickup with cancelling a shipment. |
| Royal Mail, USPS, Canada Post, Colissimo, J&T, Hermes and other partial carriers | Native booking/label contracts and credentialed fixtures; no guessed methods. |
| Deutsche Post / DHL Freight | Postage and freight purchase contracts, pricing/booking permissions. |
| Estimates | Other carriers' documented dates or comparable calendar ranges; do not convert business-day counts without calendars. |
| Release | Fresh npm install, React/Vite builds, esbuild and Rollup measurements, CI, package ownership, API licensing review and authorized publication. |
| Live tests | Explicit credentials and sandbox access, read-only checks first; no shipment bookings automatically. |

## Research references

- https://developer.postnl.nl/integration-with-postnl/api-overview/send-and-track/shippingstatus-webservice/
- https://apis.io/schemas/postnl/postnl-shippingstatus-response/ (supplementary response schema)
- https://docs.p029.aws.cldsvc.net/ (PostNL status and event code reference)
- https://developer.dhl.com/api-reference/mydhl-api-dhl-express (native API catalogue)
- https://apis.io/apis/dhl/dhl-shipment-api/ (supplementary endpoint reference)
- https://apidocumentation.borderexpress.com.au/ (public request contract; create success response not verified)
- https://developer.royalmail.net/index.php/product/175625/api/76888 (tracking API catalogue)
