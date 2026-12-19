# Native carrier API clients

37 experimental clients expose carrier-specific methods through `client.native`. The [comparison](karrio-coverage.md) lists the exact operations and links to each package. These TypeScript clients connect directly to the carrier. They have no dependency on a Karrio server or Python.

## Example

```ts
import { createShipmentProvider } from '@opencarriers/sdk/amazon-shipping';

const client = createShipmentProvider({
  provider: 'amazon-shipping',
  config: {
    accountId: 'store-1',
    environment: 'test',
    baseUrl: 'https://sandbox.sellingpartnerapi-na.amazon.com',
    credentials: { accessToken, businessId }
  }
});

const result = await client.native.trackShipment({
  params: { trackingId, carrierId }
}, { signal });
```

The native response contains HTTP status, content type and data. Validate the carrier's response schema and business status before recording success. Data can be parsed JSON, raw XML, document bytes or null for an empty response. Some carriers return a rejection in a successful HTTP response.

## Configuration and requests

- Use an authorized HTTPS API root. Include any account-specific base path. The package README shows the suffix added by each method. An empty suffix targets the configured endpoint itself. The caller controls the endpoint for **both** environments. Setting `test` alone cannot protect against live charges.
- Configure a separate `trackingBaseUrl` for bpost, GLS Group, ParcelOne and TNT. Both URLs must be trusted to receive the configured credentials. Keep credentials on the server. Never populate endpoints from end-user input.
- Provide OAuth access tokens yourself and recreate the client on rotation. For embedded credentials use the carrier's complete XML request including authentication and SOAP envelope where applicable. TNT applies form encoding to the XML. Spring supplies the command and API key. GEODIS signs the serialized body.
- Pass named `params` for identifiers and `query` for native query parameters. Pass `body` for the carrier's own JSON object, array or XML string. For USPS International label creation and cancellation also supply `paymentToken`. TypeScript checks operation names, path fields, transport types and required inputs. It does not validate the entire carrier business schema.
- Invoke only with trusted, validated data. Do not proxy arbitrary documents. XML documents may select the operation, including a billable shipment. The legacy DHL Express and Freightcom clients expose document submission only.
- Each call makes one HTTP request. A booking, document retrieval and manifest can require separate calls. The clients avoid redirect following and automatic replay. Preserve provider identifiers for reconciliation. If a response is lost or `error.context.outcomeUnknown` is true, check the carrier before trying again.
- There is no universal idempotency guarantee. Use a documented carrier-specific request field where available. Existing OpenCarriers adapters with explicit `idempotencyKey` inputs retain those contracts.
- Native clients have no normalized rate or batch booking facade. Rate sheets and credentials are not supplied. Test each operation with approved fixtures and a carrier sandbox before production use.
