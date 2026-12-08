# Migrating to OpenCarriers

This is a pre-publication project rename. Change imports and dependencies from the former `@openshipping/*` scope to `@opencarriers/*`. The exported registry class changes from `OpenShipping` to `OpenCarriers`; the primary `createShipmentProvider` and `createShipmentProviderFactory` functions stay the same.

```ts
import { createShipmentProvider } from '@opencarriers/sdk/seko';
import { OpenCarriers } from '@opencarriers/core';
```

Provider identifiers, API profiles, config properties, normalized resource references, carrier credentials and template schema versions are not renamed. Rebuild after updating dependencies. No npm compatibility aliases are published. Existing applications must update their import paths and registry class name.
