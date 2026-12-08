# Release readiness

The SDK is not published. Confirm scope ownership, trademark, copyright ownership, carrier API distribution rights and credentials before release. The MIT license covers our code, not carrier APIs. Never include real shipments, credentials or proprietary carrier documentation in public fixtures.

- `npm install && npm test`: offline mocked tests, strict types and IntelliSense.
- `npm run test:bundles`: esbuild and Rollup production bundle checks; requires installed dependencies.
- `npm run build:docs`: generates a standalone static docs site in `website/` (guides shown as readable Markdown text).
- `npm run release:plan -- usps`: local per-package dry-run tarball inventory; no publish.
- `npm run test:sandbox`: skipped by default. Set `OPENCARRIERS_LIVE_SANDBOX=1` and `USPS_SANDBOX_CLIENT_ID`, `USPS_SANDBOX_CLIENT_SECRET`, `USPS_SANDBOX_TRACKING_ID` to run a read-only USPS test. No test bookings are performed. Do not log tracking IDs or secrets.

## Independent package releases

Run the tests, bump the chosen package's SemVer, update dependent package constraints and validate the tarball. Internal dependencies must be published at compatible versions first (core, shared HTTP, providers, then SDK). A manual GitHub workflow runs the test suite and creates a local release plan for a selected workspace. Actual npm publication is deliberately not enabled until namespace ownership, registry credentials, licensing and explicit release approval are established. No claim of npm availability is made.

- `npm run release:audit`: audit all public workspace tarball manifests after the SDK and React production builds; verify entry points, license, README, internal dependencies and cache exclusions. The audit fails if any package is not ready to pack. No publication is performed.
