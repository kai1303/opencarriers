# @opencarriers/gls-ca

[Carrier reference](https://smart4i.gls-canada.com) · `smart4i-v1` · tracking only. Tested offline with simulated responses.

GLS Canada, formerly Dicom. The default test host is sandbox-smart4i.gls-canada.com. The newest dated activity determines status.

```ts
import { createGLSCanada } from '@opencarriers/gls-ca';

const client = createGLSCanada({
  accountId, environment: 'test', credentials: { username, password }
});
const result = await client.trackShipment(trackingNumber);
```

Use the authorized HTTPS API root for your environment. Production has a default endpoint. Unknown carrier statuses remain `unknown`. No shipment creation, labels or cancellation.
