# @opencarriers/purolator

Purolator · `ews-pws` · experimental native client, tested with simulated responses.

Use your authorized HTTPS endpoint for the selected environment. Supply any OAuth tokens yourself. Use the carrier's payload schema and check its business status in `data`. HTTP success alone does not confirm a booking.

```ts
import { createPurolator } from '@opencarriers/purolator';

const client = createPurolator({ accountId, environment, baseUrl, credentials: { username, password } });
```

| Method on `client.native` | HTTP request relative to the configured endpoint | Required input |
| --- | --- | --- |
| `validateAddress` | `POST /EWS/V2/ServiceAvailability/ServiceAvailabilityService.asmx` | `{ body: XML string }` |
| `getRates` | `POST /EWS/V2/Estimating/EstimatingService.asmx` | `{ body: XML string }` |
| `trackShipment` | `POST /PWS/V1/Tracking/TrackingService.asmx` | `{ body: XML string }` |
| `createShipment` | `POST /EWS/V2/Shipping/ShippingService.asmx` | `{ body: XML string }` |
| `getDocuments` | `POST /EWS/V1/ShippingDocuments/ShippingDocumentsService.asmx` | `{ body: XML string }` |
| `cancelShipment` | `POST /EWS/V2/Shipping/ShippingService.asmx` | `{ body: XML string }` |
| `validatePickup` | `POST /EWS/V1/PickUp/PickUpService.asmx` | `{ body: XML string }` |
| `schedulePickup` | `POST /EWS/V1/PickUp/PickUpService.asmx` | `{ body: XML string }` |
| `modifyPickup` | `POST /EWS/V1/PickUp/PickUpService.asmx` | `{ body: XML string }` |
| `cancelPickup` | `POST /EWS/V1/PickUp/PickUpService.asmx` | `{ body: XML string }` |

[Upstream contract reference](https://github.com/karrioapi/karrio/tree/15f724fe5f192b3ff83b669829f7d8bd07bba147/modules/connectors/purolator). The methods send one request each. Reconcile uncertain writes before retrying. No Karrio runtime required.
