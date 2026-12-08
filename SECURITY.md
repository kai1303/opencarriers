# Security policy

OpenCarriers is an early-development SDK. Only the current source revision is maintained; there is no published security support or response-time guarantee yet.

## Reporting a vulnerability

When the public repository is launched, use its GitHub private vulnerability reporting feature if enabled, or contact a maintainer through a verified private channel. Do not post exploitable details, credentials, shipment addresses, tokens, or real webhook payloads in public issues. If no private reporting channel is available, ask publicly only for a private contact route, without disclosing the vulnerability.

Include affected package and version, a minimal sanitized reproduction, impact, and any suggested remediation. Coordinate disclosure with the maintainers.

## Safe integration defaults

- Keep carrier credentials on trusted servers; do not embed them in browser applications or Label Studio.
- Verify webhook authenticity before parsing or processing events; persist deduplication keys as needed.
- Use test environments and synthetic fixtures. Do not retry ambiguous shipment writes automatically.
- Treat document URLs, external payloads and native provider responses as untrusted.
- Review carrier terms, permissions and certification before making live bookings or generating operational labels.

Before publication, enable private vulnerability reporting, establish maintainer ownership and review package publishing permissions.
