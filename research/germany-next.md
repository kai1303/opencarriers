# Germany continuation — 2026-12-07

See [German integration guide](../docs/germany-next.md) for sources, API profiles, scope and verified offline behaviors.

| API | Status | Gap |
|---|---|---|
| DPD Cloud SOAP v1 | Native HTTP adapter, booking/validation, shop search, current-status tracking and native tracking details | Built-in decoder added; live account verification, full normalized history, delivery to point, rates and cancellation pending |
| DPD Web Connect | Researched | Separate SOAP shipment service and REST login/parcel shop APIs |
| Hermes PSF | Native read-only API adapter | Live key and test URL required |
| Hermes HSI | Researched | Obtain full authorized booking and tracking schemas; no invented routes |
| DHL Parcel DE Shipping v2 Locker | Implemented mapping | Account eligibility and real locker recipient validation |
| DHL Postfiliale / Location Finder | Implemented within scope | Verify native schemas and service credentials |

All new profile identifiers are SDK-specific, not a claim of universal carrier version numbers. No live API calls made. See [advanced Germany research](germany-advanced.md) for the subsequent release.
