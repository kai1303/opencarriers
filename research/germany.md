# German carrier research (2026-12-07)

Scope: German parcel shipping, with road freight and postal products as future work. Priorities are architecture-driven, not market share.

| Provider | API family / version | Status |
|---|---|---|
| DHL Paket | Parcel DE Shipping v2, ROPC account auth v1, Unified Tracking | Initial direct adapter; German domestic single parcel |
| GLS Germany | ShipIT REST 5.2.5 | Initial direct adapter; account-provided endpoint |
| DPD Germany | Web Connect (SOAP bookings, REST/SOAP other operations), Cloud Service REST v1 | Research; select contract-specific family and verify full request/response schemas |
| Hermes Germany | Hermes Shipping Interface (HSI) REST | Research; partner/customer approval and contract details required; do not use retired ProPS |
| Deutsche Post | Internetmarke, postal tracking | Research; distinct postal products |
| DHL Freight | Freight API Farm | Research; distinct freight models |
| GO! Express & Logistics | Express/overnight | Research candidate; API details not established |
| PARCEL ONE | Cross-border e-commerce | Research candidate; API details not established |
| GEL Express Logistik | Bulky freight | Research candidate |
| nox NachtExpress | Overnight logistics | Research candidate |

## References and implementation provenance

- DHL official API family overview: https://www.dhl.de/en/geschaeftskunden/paket/versandsoftware/group-api-developer-portal.html
- DHL developer reference (direct access blocked during review): https://developer.dhl.com/api-reference/parcel-de-shipping-post-parcel-germany
- Supplementary OpenAPI-generated SDK models and endpoint reference: https://github.com/Nogrod/dhl-shipping-php-sdk (used for API field names and response shapes, not copied SDK code).
- Supplementary schema snapshot identifying ZPL2 format: https://github.com/kruegge82/dhl-php-rest-sdk/blob/main/parcel-de-shipping-v2_1_10.yaml
- Supplementary environment and ROPC reference: https://help.merchantcentral.de/en/shipment-dhl/setup-card/
- DHL Unified Tracking status codes: https://support-developer.dhl.com/support/solutions/articles/47001197243-what-are-the-different-status-codes-available-in-the-dhl-shipment-tracking-unified-api-
- DHL Unified Tracking late pre-transit events: https://support-developer.dhl.com/support/solutions/articles/47001271948-i-m-receiving-a-delayed-pre-transit-status-event-once-the-shipment-is-already-in-transit-or-deli
- GLS official REST 5.2.5 reference (auth, media types): https://shipit.gls-group.com/documentation/webservices/5_2_5/WS-REST-API/index.html
- GLS shipment processing, printing and cancellation: https://shipit.gls-group.com/documentation/webservices/5_2_5/WS-REST-API/rest_shipment_processing.html
- GLS tracking and POD: https://shipit.gls-group.com/documentation/webservices/5_2_5/WS-REST-API/rest_tracking.html
- GLS parcel shops (not implemented): https://shipit.gls-group.com/documentation/webservices/5_2_5/WS-REST-API/rest_parcel_shop.html
- DPD official integration overview: https://www.dpd.com/de/en/support/it-anbindung-und-dpd-schnittstellen/
- DPD Web Connect developer guidelines: https://esolutions.dpd.com/dokumente/API_Developer_Guidelines.pdf
- DPD Cloud Service documentation: https://esolutions.dpd.com/dokumente/DPD_Cloud_Service_Webservice_Dokumentation_DE.pdf
- Hermes official integration guide: https://de-api.hermesworld.com/docs/
- Hermes HSI migration FAQ: https://www.myhermes.de/geschaeftskunden/faq-umstellung-hsi/
- GLS API terms: https://dev-portal.gls-group.net/general-terms-and-conditions

No carrier-provided credentials, proprietary examples, live labels, logos, or real customer data are included. The new adapters are independently authored against documented contracts. Full account-specific schemas, commercial approval, distribution rights and live testing must be verified before production/public release. Documented API versions do not imply all versions are implemented or simultaneously active.
