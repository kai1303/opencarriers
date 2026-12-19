# @opencarriers/la-poste

[Carrier reference](https://developer.laposte.fr/catalog-apis/suivi%402) · `suivi-v2` · tracking only. Tested offline with simulated responses.

Suivi v2 accepts one 11–15 character alphanumeric tracking number. Language defaults to fr_FR and also accepts en_GB. Include /suivi/v2 in the custom API root.

```ts
import { createLaPoste } from '@opencarriers/la-poste';

const client = createLaPoste({
  accountId, environment: 'test', baseUrl, apiKey
});
const result = await client.trackShipment(trackingNumber);
```

Use the authorized HTTPS API root for your environment. Production has a default endpoint. Unknown carrier statuses remain `unknown`. No shipment creation, labels or cancellation.
