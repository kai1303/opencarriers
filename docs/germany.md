# Germany integrations

Initial German release: DHL Paket and GLS ShipIT, independent from DHL Express. All examples are server-side and use your own authorized credentials. Tests are mocked; no production/certification claims. See [research](../research/germany.md).

## DHL Paket

```ts
import { createShipmentProvider } from '@opencarriers/sdk/dhl-paket';
const dhl = createShipmentProvider({
  provider: 'dhl-paket',
  config: {
    credentials: {
      apiKey: process.env.DHL_PAKET_API_KEY!,
      apiSecret: process.env.DHL_PAKET_API_SECRET!,
      username: process.env.DHL_GKP_USERNAME!,
      password: process.env.DHL_GKP_PASSWORD!,
    },
    billingNumber: process.env.DHL_BILLING_NUMBER!,
    accountId: 'de-warehouse', environment: 'test', version: 'shipping-v2',
  },
});
const request = {
  from: { name: 'Sender', countryCode: 'DE', locality: 'Bonn', postalCode: '53113', lines: ['Example Street 1'] },
  to: { name: 'Recipient', countryCode: 'DE', locality: 'Berlin', postalCode: '10115', lines: ['Example Avenue 2'] },
  parcels: [{ weight: { value: 750, unit: 'g' as const }, dimensions: { length: 20, width: 10, height: 5, unit: 'cm' as const } }],
  serviceId: 'V01PAK' as const, labelFormat: 'pdf' as const, reference: 'ORDER-001',
};
const validation = await dhl.validateShipment(request); // dry run; may throw on carrier rejection
if (!validation.valid) throw Error('Carrier validation failed');
const shipment = await dhl.createShipment(request); // can incur charges in production
console.log(shipment.trackingNumber, shipment.labels);
// Only while the resource is eligible for document retrieval:
const label = await dhl.getLabel(shipment.ref, 'pdf');
// Only before closeout, when eligible:
// await dhl.cancelShipment(shipment.ref);
```

`shipping-v2` groups Parcel DE Shipping v2, account OAuth ROPC v1, and optional Unified Tracking. The adapter defaults to test; tracking is not implicitly called against production from a test config. To enable tracking, configure `tracking: { apiKey: '...' }` on a production instance, or explicitly provide your own test transport URL. The separate subscription must be authorized for the tracking data. `baseUrl` and `authBaseUrl` overrides are trusted server-side configuration, not untrusted request parameters. OAuth token state is instance-local. `labelFormat: 'zpl'` maps to native ZPL2; default ZPL print format is 910-300-400. Custom formats must match your product and printer.

Scope: German domestic street-address shipments, one parcel, V01PAK account billing number. No Packstation/Postfiliale, international shipping, manifests, standalone returns, rate quoting, batch shipping or advanced services yet. Label retrieval and cancellation are limited by carrier closeout rules. The official API reference could not be opened during implementation; mappings are based on the official product overview and supplementary published schema/model documentation (see research). Verify live payload and account-specific fields before production.

## GLS Germany

```ts
import { createShipmentProvider } from '@opencarriers/sdk/gls-de';
const gls = createShipmentProvider({
  provider: 'gls-de',
  config: {
    accountId: 'de-warehouse', contactId: process.env.GLS_CONTACT_ID!,
    baseUrl: process.env.GLS_SHIPIT_REST_ROOT!, // approved root ending in /backend/rs
    environment: 'test', version: 'shipit-5.2.5',
    credentials: { username: process.env.GLS_USER!, password: process.env.GLS_PASSWORD! },
  },
});
const result = await gls.createShipment({ ...request, serviceId: 'PARCEL', useAccountSender: true });
const status = await gls.trackShipment(result.trackingNumber);
// Only once available: await gls.getProofOfDelivery(result.trackingNumber);
```

The `request` is the domestic shipment object in the previous example. GLS uses the shipper address bound to the ContactID; `useAccountSender: true` is mandatory to make this explicit. The provided `from` address is not sent to override the account sender. The normalized mapping supports one domestic parcel, PDF/PNG output, and a single street address line. GLS uses Basic authentication on webbackends; for ShipIT Farm you may inject an authorized `credentials: { accessToken: async () => token }` function. Obtain the exact URLs and credentials from GLS; a test environment flag cannot turn an arbitrary production URL into a sandbox. The package does not obtain Farm OAuth tokens itself. GLS tracking is limited to parcels available to the account/backend; proof of delivery requires eligibility. Cancellation succeeds only if the response confirms `CANCELLED`; pending cancellations must be reconciled. The current API does not expose normalized rates, parcel shop search, international customs or end-of-day reports.

## Compatibility and safety

- Both adapters expose the same flat facade, selective imports, full factory and lazy factory. Each currently has one implemented version profile; unsupported profiles fail explicitly.
- Shipment writes are attempted once, never replayed on timeout. Use resource references and reconcile ambiguous writes with your carrier before retrying.
- Mock tests cover wire-format mapping, authentication, label normalization, tracking, resource scope, cancellation and conformance. Live testing, carrier licensing/certification and bundler measurement remain outstanding.
- DPD Germany and Hermes are research candidates, not installed providers. No guessed endpoints or gateway-only placeholders were added in this release.
