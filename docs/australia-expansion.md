# Additional Australian integrations

## Interparcel (experimental)

```ts
import { createShipmentProvider } from '@opencarriers/sdk';
const carrier = createShipmentProvider({
  provider: 'interparcel',
  config: {apiKey: '...', accountId: 'warehouse-au', version: 'orders-v2'}
});
const old = carrier.version('orders-v1'); // legacy availability must be confirmed
// await carrier.getRates(rateRequest);
// const shipment = await carrier.createShipment({
//   ...shipmentRequest, contents: 'Books', declaredValue: 25,
//   pickup: {date: 'YYYY-MM-DD', earliest: '09:00', latest: '17:00'},
//   payment: {method: 'account'}, idempotencyKey: 'warehouse-order-001'
// });
// const label = await carrier.getLabel(shipment.ref, '6X4');
// if (label.status === 'completed') { /* consume label.document */ }
// await carrier.trackShipment(shipment.trackingNumber);
```

**Warning:** default host is live. `createShipment` is a paid booking, not a draft. Account payment requires eligibility; use a supported explicit payment option. Reconcile unknown outcomes before retrying; reuse an idempotency key only for exactly the same request. The API allows booking with the same key safely according to its documentation. The SDK itself never retries writes. Keep resources in their original API profile and account scope. The label result can be pending; retrieve later, do not rebook. Only domestic AU bookings are supported. Price tax treatment and old-version availability must be confirmed. See research/australia.md for label-version documentation discrepancy.

## Border Express (experimental, read-only)

```ts
const border = createShipmentProvider({
  provider: 'border-express',
  config: {
    credentials: {clientId: '...', clientSecret: '...'},
    accountId: 'warehouse-au', environment: 'test', version: 'customer'
  }
});
// await border.trackShipment('consignment-number');
// await border.getProofOfDelivery('consignment-number');
// await border.extensions?.client.getConsignment('consignment-number');
```

Production requires the authorized base URL. `customer` is a mixed-version integration profile. Tracking/POD are normalized; native read methods expose unknown JSON. No consignment creation, pricing or normalized label methods yet. Tests use injected transports, not live calls. Credentials and tokens are not written to logs by the new adapters.
