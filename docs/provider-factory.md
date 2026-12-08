# Unified provider construction

Use the optional `@opencarriers/sdk` package for the built-in providers. The factory is synchronous and does not contact the carrier until an operation is called. Each returned provider retains its facade, configuration-selected API version, native extensions and capabilities.

```ts
import { createShipmentProvider } from '@opencarriers/sdk';

const seko = createShipmentProvider({
  provider: 'seko',
  config: { accessKey: '...', accountId: 'warehouse-au', currency: 'AUD', version: 'omniparcel' }
});
const auspost = createShipmentProvider({
  provider: 'australia-post',
  config: { credentials: { apiKey: '...', apiPassword: '...', accountNumber: '0000000001' }, version: 'v1' }
});
```

The discriminated config type provides suggestions for provider IDs, config properties, and API version literals. Return types retain exact facade signatures. ParcelPoint profiles are inferred from the keys in `config.versions`, and its operations are optional because the supplied gateway determines what exists at runtime. For configs stored separately, use `satisfies` or preserve literal provider IDs and version values.

```ts
import type { BuiltInProviderConfig } from '@opencarriers/sdk';
const config = {
  provider: 'seko',
  config: { accessKey: '...', accountId: 'warehouse-au', currency: 'AUD', version: 'omniparcel' }
} satisfies BuiltInProviderConfig;
const seko = createShipmentProvider(config);
```

## Modular and community integrations

The umbrella SDK imports all three built-in providers. For a smaller dependency footprint, import only the required carrier packages and use the core factory builder. No central registration or changes to core are required.

```ts
import { createShipmentProviderFactory } from '@opencarriers/core';
import { createSEKO } from '@opencarriers/seko';
import { defineProvider, withFacade } from '@opencarriers/core';

const createShipmentProvider = createShipmentProviderFactory({
  seko: createSEKO,
  custom: (config: { token: string }) => withFacade(
    defineProvider({ id: 'custom', name: 'Custom carrier', capabilities: {} }),
    { exampleOperation: () => config.token.length }
  )
});
const custom = createShipmentProvider({ provider: 'custom', config: { token: '...' } });
custom.exampleOperation();
```

The generic core builder preserves concrete constructor parameter and return types. For generic constructors (such as ParcelPoint's inferred gateway-profile keys), TypeScript's `Parameters` and `ReturnType` erase the generic relationship. The built-in SDK adds explicit inference for ParcelPoint; third-party generic providers may supply their own typed wrapper. Direct provider constructors remain supported.

The factory rejects unknown provider IDs and missing configuration envelopes at runtime, delegates provider-specific validation to the existing constructors, and never falls back to another carrier or version. It does not validate arbitrary JSON against a complete runtime config schema. Carrier-specific configuration remains typed, not a loose `Record<string, any>`.

## Verification

`npm test` includes runtime tests, compile-only positive and negative assertions, and TypeScript language-service completion tests for provider IDs, carrier-specific config properties, version values, facade methods and inferred ParcelPoint profiles. No live carrier calls are required.
