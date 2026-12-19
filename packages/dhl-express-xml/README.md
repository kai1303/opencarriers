# @opencarriers/dhl-express-xml

DHL Express · `xml-pi` · experimental native client, tested with simulated responses.

Legacy XML-PI. The XML document determines the requested operation. Treat every submission as a possible write.

Use your authorized HTTPS endpoint for the selected environment. Supply any OAuth tokens yourself. Include authentication in the carrier document. Use the carrier's payload schema and check its business status in `data`. HTTP success alone does not confirm a booking.

```ts
import { createDHLExpressXML } from '@opencarriers/dhl-express-xml';

const client = createDHLExpressXML({ accountId, environment, baseUrl });
```

| Method on `client.native` | HTTP request relative to the configured endpoint | Required input |
| --- | --- | --- |
| `submitDocument` | `POST /XMLShippingServlet` | `{ body: XML string }` |

[Upstream contract reference](https://github.com/karrioapi/karrio/tree/15f724fe5f192b3ff83b669829f7d8bd07bba147/modules/connectors/dhl_express). The methods send one request each. Reconcile uncertain writes before retrying. No Karrio runtime required.
