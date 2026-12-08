# Global carrier research — initial expansion and P0 follow-up

> The original inventory below is historical. [P0 follow-up](../docs/global-shipping.md) records the new shipment and label implementations and updated limitations.

Scope: DHL Express (MyDHL REST), FedEx parcel REST, and UPS REST. These are distinct from DHL eCommerce, FedEx Freight and other product families. Public documentation and synthetic fixtures only; no authenticated testing. Version IDs below are OpenCarriers profiles, not promises of arbitrary upstream versions.

| Carrier | Profile | Authentication | Implemented normalized methods | Next work |
|---|---|---|---|---|
| DHL Express | `mydhl` | Basic | Multi-piece rates, single waybill tracking, limited non-declarable shipment creation with inline PDF labels | Customs declarations, trade documents, pickups, POD, response validation with actual account |
| FedEx | `rest-v1` | OAuth client credentials; optional separate tracking project credentials | Account rates, single and up to 30 tracking numbers | Ship API, label formats, returns, pickup, other OAuth grant types |
| UPS | `rating-v2409` | OAuth client credentials | Rating v2409 Rate/Shop, negotiated rate selection, tracking v1 | Shipping and void API, labels, international forms, OAuth authorization code for delegated integrations |

## Sources and observed contracts

- DHL official product catalogue: https://developer.dhl.com/api-reference/mydhl-api-dhl-express (indexed reference listed GET/POST rates, landed cost, shipment document operations; opening full portal was blocked during review).
- DHL official description: https://www.dhl.de/en/geschaeftskunden/express/business-loesungen/mydhlapi.html (REST, shipment creation, tracking, pickup and POD).
- Supplemental REST payload references: https://portal.nbox.qa/help/dhl-api ; https://docs.intelligent.page/connectors/dhl ; https://github.com/mohamedhekal/shipbridge-dhl/blob/main/docs/API.md . These are third-party descriptions, not authoritative specifications. DHL test `/mydhlapi/test`, production `/mydhlapi`; POST `/rates`, POST `/shipments`, GET `/shipments/{waybill}/tracking`. Full official schemas and label response details must be checked before production use.
- FedEx authorization: https://developer.fedex.com/api/en-ag/catalog/authorization/docs.html ; environments: https://developer.fedex.com/api/en-mw/guides/best-practices.html ; rates: https://developer.fedex.com/api/en-us/catalog/rate.html ; tracking: https://developer.fedex.com/api/en-py/catalog/track/v1/docs.html ; detailed scans change effective October 20, 2026: https://developer.fedex.com/api/en-lc/catalog/track.html . REST `/oauth/token`, `/rate/v1/rates/quotes`, `/track/v1/trackingnumbers`. Complete field-level contract and live responses remain unverified.
- UPS official published OpenAPI references: https://github.com/UPS-API/api-documentation/blob/main/Rating.yaml ; https://github.com/UPS-API/api-documentation/blob/main/Tracking.yaml ; https://github.com/UPS-API/api-documentation/blob/main/OAuthClientCredentials.yaml . `/security/v1/oauth/token`, `/api/rating/v2409/{Rate|Shop}`, `/api/track/v1/details/{id}`. Carrier spec names v2409; other versions are not implemented. OAuth access keys deprecated; delegated third-party access has different authorization requirements: https://developer.ups.com/get-started .

## Constraints and decisions

- Test endpoints default for these three additions; production requires explicit environment. Base URL override and injectable fetch transport are supported; a custom base URL must be trusted because credentials are sent there.
- Rates require explicit units, nonzero package dimensions and valid carrier-specific inputs. Metric measurements round dimensions up to whole cm. DHL selects billing-currency quote, FedEx account rates, UPS published unless negotiated is requested. Rate quotes do not establish final customs charges or entitlement.
- Native API escape hatch returns unknown; no fabricated coverage. DHL normalized creation is intentionally limited to non-customs-declarable shipments with no pickup requested. Carrier may return labels inline. Do not use for goods requiring customs declarations. No automatic retry of creation; reconcile ambiguous outcomes first.
- Unknown status codes remain unknown; mapping is deliberately small. Event times without a zone are local/unspecified, not UTC. Do not infer exact chronological ordering between different zones.
- OAuth cached per client, concurrent reads share acquisition; one retry after unauthorized only for read-only operations. Provider-specific error payloads are not comprehensively mapped.
- No permission to redistribute proprietary specs is assumed. Review terms, certification and onboarding before public release. Existing Australian adapter limitations remain.

## Next research queue (not implemented or newly verified)

DHL eCommerce, Aramex international, DPD/Geopost, GLS, Royal Mail, USPS, Canada Post, Singapore Post, SF Express, Japan Post, Ninja Van and J&T Express. Treat each as independently versioned and verify geographical product eligibility and API access.
