# Contributing to OpenCarriers

Thank you for helping build open-source shipping infrastructure. We welcome carrier research, fixes, adapters, tests, and documentation. Follow our [code of conduct](CODE_OF_CONDUCT.md).

## Getting started

Use Node.js 20+ and npm. Fork the repository, create a descriptive branch, and run:

```sh
npm install
npm test
npm run test:bundles
```

For editor changes also run `npm run build:editor:react` and `npm run build:editor:react:demo`. Do not commit generated build caches, dependencies or credentials. If you cannot run a check, explain why in your pull request.

## Adding a carrier

Start with a research note documenting official sources, authentication, environment URLs, API versions, operations, error cases, limits, and distribution terms. Follow the [provider development guide](docs/provider-development.md).

- Keep native DTOs and carrier-specific mappings inside the provider package.
- Use flat typed facade methods and preserve precise factory inference.
- Expose only implemented operations. Distinguish gateway, read-only, conditional and direct implementations.
- Use an immutable, explicit carrier API version profile. Do not silently fall back or retry a booking that could have succeeded.
- Support injectable transports and use synthetic mock fixtures. No live API writes in CI.
- Preserve ESM selective imports and avoid new dependencies in core unless justified.
- Add negative type tests, language-service completions, module-isolation checks and operation-level tests.
- Update the provider matrix and documentation with the actual supported scope.

## Pull requests

Keep changes focused. Explain the problem, approach, sources, compatibility implications, and tests. Include a reproduction for bugs. For breaking contract changes, first discuss the design with maintainers.

Only contribute material you have the right to distribute under the project license. Do not copy proprietary carrier documentation, SDK code, customer data or approved label artwork without permission. Third-party notices must be preserved. By submitting a contribution intended for inclusion, you agree to license your contribution under the repository's MIT license, subject to any disclosed compatible third-party terms.

Security reports should follow [SECURITY.md](SECURITY.md), not public issues.
