# Building a community provider

Carrier integrations are independently distributed packages, not plugins that must be registered in a central server.

1. Research the actual API, record sources, and identify supported operations and version profiles.
2. Define a typed config, native client with injectable transport, and mappings to core contracts.
3. Expose a typed provider using `defineProvider`, `withFacade` and `createVersionSelector`; return only implemented methods.
4. Add tests for native wire payloads, normalized outputs, errors, version isolation and ambiguous writes. Use synthetic fixtures.
5. Register bundled providers in full, lazy and selective SDK entry points and update workspace references and IntelliSense tests. External providers can remain independent.

```ts
import { createShipmentProviderFactory } from '@opencarriers/core';
import { createSEKO } from '@opencarriers/seko';

const createShipmentProvider = createShipmentProviderFactory({ seko: createSEKO });
const carrier = createShipmentProvider({
  provider: 'seko',
  config: { accessKey: 'test-key', accountId: 'demo', currency: 'AUD' },
});
```

Review the [factory guide](provider-factory.md), [facade guide](facade.md), and [tree shaking guide](tree-shaking.md). Use `@opencarriers/testing` to check the structural contract. A passing mock suite does not establish live API compatibility.
