# P1 — Australian providers and conformance

Experimental SDK. All tests use synthetic fixtures; no live bookings were made. Use authorized carrier test URLs and credentials. All writes may incur charges in production. Do not automatically retry ambiguous bookings.

## Coverage

| Integration | Implemented | Remaining |
|---|---|---|
| Aramex AU / MyFastway | OAuth, rates, create/get/cancel, PDF | Validated location key must be obtained separately; tracking API, live verification |
| Sherpa | OAuth or injected bearer, quotes, create/get/cancel, current status, courier location, vehicles | Label decoding, tracking event history, live verification |
| StarTrack | Explicit network configuration via Australia Post v1, domestic item packaging and service flags | Account-specific products, premium and specialized freight, live verification |
| Border Express | Native create consignment, normalized request + caller-supplied response decoder | Verified response schema, native pricing, normalized labels |
| CouriersPlease | Consumer-defined typed gateway profiles | Native wire specification and adapter |
| ParcelPoint | Existing gateway preserved | Native wire specification and adapter |
| SEKO webhooks | Authenticated processing and stable event IDs | Live validation, consumer persistence/replay policy |
| Conformance | Structural identity, versions, facade expectations, mocked adapter tests | Live carrier certification |

## Usage

```ts
import { createShipmentProvider } from '@opencarriers/sdk/aramex-au';
const aramex = createShipmentProvider({provider:'aramex-au',config:{
  credentials:{clientId: process.env.ARAMEX_CLIENT_ID!, clientSecret: process.env.ARAMEX_CLIENT_SECRET!},
  accountId:'warehouse',environment:'test',baseUrl:process.env.ARAMEX_QA_URL!,tokenBaseUrl:process.env.ARAMEX_QA_AUTH_URL!,version:'myfastway'
}});
// Obtain locationDetailsKey from the authorized carrier address workflow first.
await aramex.getRates({...rateRequest,locationDetailsKey});
// Account-configured sender is used, not arbitrary input sender.
const shipment = await aramex.createShipment({...request,serviceId:'account-default',useAccountSender:true});
await aramex.getLabel(shipment.ref);
```

```ts
import { createShipmentProvider } from '@opencarriers/sdk/sherpa';
const sherpa = createShipmentProvider({provider:'sherpa',config:{
  accessToken: async () => getAuthorizedToken(), accountId:'warehouse',
  environment:'test',baseUrl:process.env.SHERPA_QA_URL!,version:'v1'
}});
const shipment = await sherpa.createShipment({...request,serviceId:'0',vehicleId:1,description:'Carton'});
await sherpa.trackShipment(shipment.ref.id);
// A carrier-defined reason is required; consult account rules before cancelling.
await sherpa.cancelShipment(shipment.ref,5);
```

For both new direct carriers, normalized creation returns a resource reference, not a guarantee of populated parcel details. Sherpa rounds weight to whole kg per its documented delivery item format; current status is not full tracking history. Aramex uses account-default service on creation and does not accept arbitrary sender selection. Both require explicitly configured QA endpoints for test mode.

### StarTrack

Use `provider: 'australia-post'` and `config.network: 'startrack'` with an eligible eight-digit account. The ten-digit network remains Australia Post. Specify `packagingType` on each StarTrack parcel and an appropriate account product ID; authority to leave and partial delivery defaults are false. Network selection is independent of API version `v1`.

### Border Express

`createShipment` requires `decodeCreatedConsignment` in configuration before transmitting any request. Obtain the authenticated response schema from Border Express and implement a decoder returning the confirmed `{id: string}`. Do not guess an ID. Native `extensions.client` methods remain available where exposed; see adapter source. Requests require explicit paying account, despatch date, service and authority to leave. Parcel dimensions are converted to metres; weight to kg. `hasFoodstuffs` defaults to false for ordinary goods; supply actual cargo details. Dangerous goods and specialized freight are not supported. Do not use this workflow for cargo requiring undisclosed attributes. A failed response decoder indicates an ambiguous booking outcome.

### Gateway-only carriers

CouriersPlease and ParcelPoint require authorized native or partner specifications. For CouriersPlease, pass `versions: {contract: authorizedGateway}, defaultVersion:'contract'` and account/environment. Optional facade operations depend on gateway implementations; consumer code must check them. The gateway is not a native carrier API client. Never use guessed endpoints.

### Webhooks

```ts
const events = await seko.processWebhook({headers: request.headers, body: new Uint8Array(await request.arrayBuffer())});
// Persist event IDs transactionally before acknowledging the webhook.
```

Configure `webhookCredentials: {username, password}` on SEKO. Its documented Username and Password headers are verified before JSON parsing. Require HTTPS, keep secrets server-side and limit body size at the HTTP ingress. Event IDs are deterministic hashes of normalized tracking snapshots and account scope, not carrier event IDs; store them to deduplicate repeat snapshots. No built-in persistence or timestamp-based replay prevention. `parseWebhook` is legacy parsing only; never treat it as authentication. Other carriers can inject their own verifier through `@opencarriers/webhooks`.

### Conformance

```ts
import {checkProvider} from '@opencarriers/testing';
const issues = checkProvider(aramex,['createShipment','getRates','getLabel']);
if (issues.length) throw new Error(JSON.stringify(issues));
```

Checks identity, capability presence, expected methods, supported/default versions, independent resolution and unsupported-version rejection. Does not prove real carrier compatibility. `npm test` runs mock integration, structural conformance, strict type and IntelliSense checks. The normal React and production bundler builds were not rerun for this release.

## Public reference documentation

- Aramex Australia: https://www.aramex.com.au/tools/integrations/business-api/ and https://github.com/mindfulsoftware/myFastway.ApiClient/wiki
- Sherpa: https://deliveries.sherpa.net.au/api/swagger
- Australia Post / StarTrack: https://developers.auspost.com.au/apis/shipping-and-tracking/reference
- Border Express: https://apidocumentation.borderexpress.com.au/
- CouriersPlease: https://www.couriersplease.com.au/
- SEKO: https://seko.atlassian.net/wiki/spaces/RSC/pages/2470118820/API%2BDocumentation
- ParcelPoint: authorized contract integration required; see existing SEKO/ParcelPoint guide.

API rights and partner approval must be reviewed before publication. No proprietary carrier credentials or real customer data are included.
