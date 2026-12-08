# Multi-carrier orchestration

`OpenCarriers` is an immutable typed registry. Register aliases for each provider/account/profile. `compareRates` accepts one job per alias with that provider's actual request type. It returns ordered successful quotes and per-provider failures. Choose a currency explicitly if quotes have different currencies. Prices are compared as exact nonnegative decimal strings; no FX conversion is performed.

```ts
const result = await registry.compareRates([
  { provider: 'local', request: localRateRequest },
  { provider: 'international', request: expressRateRequest },
], { concurrency: 4 });
const selected = registry.selectRate(result, { strategy: 'cheapest', currency: 'AUD' });
```

`fastest` compares the maximum, then minimum, estimated calendar days; quotes without estimates are excluded. The `Rate.estimatedDelivery` shape is optional, and existing adapters do not necessarily populate it. Do not treat an estimate as a guarantee. A custom strategy receives a read-only array and returns one of its original entries (or undefined). Provider-specific rate properties are preserved in the comparison and selection types. Narrow by the registered alias to access a booking token without a cast. Only compare quotes for equivalent shipments and compatible service terms.

```ts
const results = await registry.createShipmentBatch([
  { id: 'order-001', provider: 'local', request: localShipmentRequest },
  { id: 'order-002', provider: 'international', request: expressShipmentRequest },
], { concurrency: 2 });
```

Batch jobs are explicit purchases/bookings. Unique IDs are checked per invocation, not persisted. Concurrency is limited to 1–32 (default 4), results retain input order, and one failure does not roll back another shipment. There is no automatic retry, fallback, durable idempotency or automatic cancellation. Reconcile uncertain results with the carrier before submitting again. Abort prevents queued dispatch; an in-flight cancellation may still leave a carrier-side shipment. Optional gateway methods need narrowing or an explicit wrapper before registration. Keep credentials on a server.
