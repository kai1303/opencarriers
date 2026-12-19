# @opencarriers/ninja-van

Domestic single-parcel order and PDF waybill. Experimental, mock-tested; not published or live certified. See the root `docs/global-next.md` for configuration scope and limitations. Use selective `@opencarriers/sdk/ninja-van` imports in the workspace.

For booking, `idempotencyKey` is an alias for `requestedTrackingNumber`. The value is sent as `requested_tracking_number` and can appear on the waybill. Use a valid, non-secret tracking number. If both fields are set, they must match.

MIT — carrier API access is subject to separate terms.
