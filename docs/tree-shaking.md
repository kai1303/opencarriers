# Selective imports and lazy loading

The synchronous `@opencarriers/sdk` factory is a convenience entry point. It intentionally references all built-in carrier constructors. `sideEffects: false` cannot remove constructors still referenced by a runtime registry.

## Selective synchronous entry points

```ts
import { createShipmentProvider } from '@opencarriers/sdk/seko';
const seko = createShipmentProvider({
  provider: 'seko',
  config: { accessKey: '...', accountId: 'warehouse-au', currency: 'AUD' },
});
```

Available subpaths: `australia-post`, `seko`, `parcelpoint`, `interparcel`, `border-express`, `dhl-express`, `fedex`, `ups`, `aramex-au`, `sherpa`, `couriersplease`, `dhl-paket`, `gls-de`. Each imports one provider and shared dependencies only. The factory retains the original configuration envelope, typed facade, and version selection. The SDK package still declares all thirteen carrier packages as installation dependencies; selective imports reduce loaded/bundled code, not the installed dependency set.

To minimize installed dependencies after publication, install only `@opencarriers/core` and individual carrier packages, then use `createShipmentProviderFactory({seko: createSEKO})`. Community providers remain supported with this factory. The packages are not yet published.

## Lazy loading

```ts
import { createShipmentProvider } from '@opencarriers/sdk/lazy';
const seko = await createShipmentProvider({
  provider: 'seko',
  config: { accessKey: '...', accountId: 'warehouse-au', currency: 'AUD' },
});
```

The lazy entry uses literal dynamic imports and selects a carrier at runtime. All provider IDs and config types remain available at compile time. Native ESM caches modules, not provider instances or credentials. Unsupported IDs are rejected; no fallback occurs. With code splitting, other carriers can remain in separately emitted chunks: lazy loading is not the same as excluding them from the distribution. Do not mutate a configuration while asynchronous construction is in progress.

## Version entry points

`@opencarriers/australia-post/shipping/v1` exports the existing `createAustraliaPostV1` version-bound constructor and native client. Other carriers currently use either a single profile or shared logic (e.g. Interparcel order versions); we do not claim independent version bundles where implementations are shared. Future substantially distinct versions should live in separate modules and receive their own explicit exports. The label engine is independent and the editor is a separate HTML artifact.

## Tests and measurements

- `npm test`: runtime, type, IntelliSense and actual Node ESM module-loading tests. Each selective entry loads exactly one carrier; the full SDK loads all thirteen; lazy loads zero before invocation and only requested carriers afterwards. The version-specific and labels-only entry points are checked too.
- `npm run test:bundles`: esbuild and Rollup regression tests covering all selective paths, full, lazy, selected registry, version-specific and label-only bundles. Checks actual retained module identities, initial static chunks versus all emitted chunks, and initial sizes relative to the full SDK. Generates `bundle-report.json` with raw and gzipped initial sizes and total output bytes. esbuild output is minified; Rollup output is not, so compare only within each bundler.
- CI runs both tests on Node 20 and 22 and uploads bundle measurements. The CI workflow is included but has not run in GitHub yet.

Local verification: the module-loading, runtime and type/IntelliSense checks passed under Node 22. The environment could not access npm to install esbuild, Rollup and the resolution plugin. The actual bundler tests are included but unexecuted, and no measured bundle sizes or Vite/Webpack/Next.js compatibility claims are made.

## Server-side usage

Tree shaking is not a security boundary. Keep all shipping credentials and authenticated API calls server-side. Browser-based label rendering can be used independently without exposing carrier secrets.
