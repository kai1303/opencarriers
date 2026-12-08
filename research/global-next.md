# Global expansion research

References checked during implementation; synthetic fixtures are not live validation.

- USPS developer portal: https://developers.usps.com/ — tracking v3r2 and OAuth v3; confirm account-specific access.
- Canada Post tracking summary: https://www.canadapost-postescanada.ca/info/mc/business/productsservices/developers/services/tracking/trackingsummary.jsf — summary nests `pin-summary`; legacy REST v2.
- Canada Post details: https://www.canadapost-postescanada.ca/info/mc/business/productsservices/developers/services/tracking/trackingdetails.jsf
- Royal Mail developer portal: https://developer.royalmail.net/ — tracking subscription and contract URL.
- PostNL developer portal: https://developer.postnl.nl/ — shipping status v2.
- Ninja Van: https://api-docs.ninjavan.co/ — orders v4.2, cancellation v2.2, waybill v2.0; audit and caching required.
- La Poste API portal: https://developer.laposte.fr/ — Suivi v2; supplemental schema used for holder/event fields.
- J&T Indonesia: https://www.jet.co.id/ — account dashboard provides native tracking contract. Country-specific rather than global.
- Evri: https://www.evri.com/ — direct shipment integration contract unavailable for verification; gateway only.
- Fastway v7: https://api.fastway.org/v7/docs/page/MakeAPICall.html — native JSONRAW details; https://api.fastway.org/v7/docs/detail?ActionName=detail&ControllerName=tracktrace — scan structure.
- FedEx: https://developer.fedex.com/api/en-us/catalog/ship/docs.html — multi-piece deletion varies by service.
- DHL Express: https://developer.dhl.com/api-reference/mydhl-api-dhl-express — proof of delivery and additional operations documented, but remaining complete wire contracts not established here.
- Border Express: https://apidocumentation.borderexpress.com.au/ — creation success schema still requires verification.
