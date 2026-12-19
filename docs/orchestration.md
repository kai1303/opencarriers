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

## Caller-provided idempotency keys

Supply a stable `idempotencyKey` in the request for each supported operation. Persist it in your application before the first call. Reuse it only for the same operation and payload on the same account. Each explicit call makes a new request. The SDK does not generate a key, cache results or automatically retry writes.

```ts
const request = { rate: selectedRate.rateRef, idempotencyKey: purchaseKey };
const shipment = await shipping.createShipment(request);
await shipping.cancelShipment(shipment.ref, { idempotencyKey: voidKey });
```

For a batch, put the key inside each job's `request`. The job's `id` only identifies a row in that batch.

| Adapter | Where the key goes | Behavior |
| --- | --- | --- |
| Open Logistics | `Idempotency-Key` header | Required on purchases and voids. Optional on quotes. Use a different key for each operation. |
| Interparcel | `idempotencyKey` in the booking body | Required, 8–100 characters. |
| GHN | `client_order_code` | The key serves as the shop's order reference, up to 50 characters. GHN can return an existing order code. |
| GHTK | `order.id` | The key serves as the merchant reference, up to 250 characters. A duplicate can return `ORDER_ID_EXIST` with the existing label ID. |
| Ninja Van | `requested_tracking_number` | The key becomes the requested tracking number. Follow the carrier's tracking number rules and use a value safe to print. |

GHN and GHTK still accept `reference`. Ninja Van still accepts `requestedTrackingNumber`. If you supply both the native identifier and the key, they must match. These three providers use carrier-specific duplicate checks. The SDK cannot promise exactly-once execution. Other adapters do not advertise a generic idempotency key.

On `outcomeUnknown`, reconcile before resubmitting. Use the shipment ID when available or call `getShipmentByReference(key)` for GHN and GHTK. For Open Logistics `request_in_progress`, respect `retryAfter` and use the same key if retrying. A different key may purchase a second label.
