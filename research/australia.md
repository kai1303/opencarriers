# Australia integration research — 2026-12-07

Scope: parcel, freight, on-demand, and shipping intermediaries operating in Australia. This is a prioritized research set, not a market census. API documentation and SDK support are different things. No live API calls were made.

| Provider | API evidence | Current SDK scope / next action |
|---|---|---|
| Australia Post / StarTrack | https://developers.auspost.com.au/apis | Existing Australia Post v1 adapter; StarTrack coverage not independently verified. |
| SEKO | https://seko.atlassian.net/wiki/spaces/RSC/pages/2470118820/API%2BDocumentation | Existing OmniParcel adapter; webhook verification pending. |
| ParcelPoint | Direct specifications unavailable to this project | Existing injectable gateway only. |
| Interparcel | https://au.interparcel.com/docs/api | New direct API: quotes, domestic bookings, order retrieval, tracking, PDF labels. |
| Border Express | https://apidocumentation.borderexpress.com.au/ | New read-only direct API: tracking and POD, native JSON consignment/label retrieval. |
| Aramex Australia | https://www.aramex.com.au/tools/integrations/business-api/ | Next: OAuth client credentials (AU scope), quotes, consignments, labels, address validation; confirm native response models and service rules. |
| Sherpa | https://deliveries.sherpa.net.au/api/swagger | Next: OAuth, on-demand quote/create/track, vehicles, live location, label, delivery windows. |
| CouriersPlease | Candidate from prior discovery | Obtain official authorized API specification before implementing. |
| Direct Freight Express | Candidate from prior discovery | Obtain modern customer API schemas, assess SOAP compatibility separately. |
| Team Global Express | Candidate from prior discovery | Request direct integration specification. |
| DHL Express, FedEx, UPS | Candidates from prior discovery | Confirm product/region-specific APIs, authentication and version matrices. |
| MyPost Business, Shippit, Starshipit, MachShip | Candidates from prior discovery | Separate partner/platform research; do not assume postal or direct carrier contracts. |

## Interparcel

Source links: [authentication](https://au.interparcel.com/docs/api/authentication), [quotes](https://au.interparcel.com/docs/api/quote/get-a-quote), [booking](https://au.interparcel.com/docs/api/orders/create), [order retrieval](https://au.interparcel.com/docs/api/orders/get), [labels](https://au.interparcel.com/docs/api/orders/labels), [tracking](https://au.interparcel.com/docs/api/tracking/track).

API key and version headers. Quote v3; Orders v1/v2 seen in older indexed and current documentation respectively; tracking v1; label download documentation explicitly specifies v1 even though newer order retrieval examples return a v2 label URL. The SDK pins the documented v1 label endpoint/header, not URLs returned by the service. Confirm that the v1 label operation works for v2 orders and confirm legacy order-v1 availability with Interparcel before relying on either combination. Default is explicitly orders-v2. No automatic fallback. No documented sandbox established in this research; the default endpoint is live, and booking can charge money. All test fixtures are synthetic. Booking requires an explicit payment method and idempotency key. Scope is domestic AU bookings; international quotes permitted, international bookings not implemented. Raw card credentials not accepted by typed API. Quote price is preserved as provided; confirm tax-inclusive/exclusive semantics before cross-carrier comparison. Pickup slots must be verified by caller. Label download returns either pending or binary PDF. No cancellation endpoint implemented. No automatic polling or retries.

## Border Express

Sources: [customer API](https://apidocumentation.borderexpress.com.au/), [integration guidance](https://www.borderexpress.com.au/border-express-api-documentation/). Customer OAuth client credentials via /token; test host documented; obtain production host from carrier. Mixed-version customer profile: tracking and native labels v2, consignment detail and POD v1. No invented global v1/v2 profile. Shared access-token cache per instance, one retry of rejected read after reauthentication. Native consignment detail and label retrieval return unknown JSON, not normalized SDK shipments or shipping labels. No rate or creation methods yet: freight models and complete response schemas require additional work and integration validation. POD is a delivery document, not a shipping label. No write requests other than token acquisition.

## Aramex and Sherpa

Aramex documentation linked from the carrier: https://github.com/mindfulsoftware/myFastway.ApiClient/wiki . AU identity endpoint and scope differ from NZ and South Africa. Consignment workflows require contact address validation, parcel/satchel differences, service selection and carrier-side delete reason IDs. Sherpa Swagger describes deliveries, quotes, vehicle discovery and courier location; the on-demand domain should remain optional, rather than forcing a fixed parcel flow. Neither adapter is implemented in this release.

## Release gates

Confirm distribution rights and API licence terms for every provider. Do not publish credentials or copied carrier samples. Validate contracts with authorized accounts, sandbox if offered, and explicit consent for paid live bookings. Record current native versions, sunset announcements, and permitted combinations in each provider's documentation.
