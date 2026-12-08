# Provider facade

The default public API is flat: `carrier.createShipment(request)`, `carrier.getRates(request)`, `carrier.trackShipment(id)`. Every version-bound instance exposes only its implemented operations. `capabilities` remains an advanced, backward-compatible interface; `extensions.client` still exposes native APIs where supplied. No new HTTP calls or fallback logic are introduced by a facade.

```ts
const auspost = createAustraliaPost(config);
const api = auspost.version('v1');
const shipment = await api.createShipment(request);
const jobs = await api.createLabels(labelRequest);
```

For SEKO use `createShipment()` and persist the returned `shipment.labels`. Do not call a separate label-generation operation (not implemented for SEKO). For multi-parcel SEKO requests use `createConsignments()`.

ParcelPoint's gateway is dynamic: check `if (pp.createShipment)` or another relevant method before calling it. A profile without a gateway operation has no facade method for that operation. The direct ParcelPoint wire API is not implemented.

| Method | Australia Post | SEKO | ParcelPoint gateway |
|---|---|---|---|
| createShipment | Yes | Yes | Optional |
| getShipment | Yes | — | — |
| cancelShipment | Yes | Yes | Optional |
| getRates | Yes | Yes | Optional |
| trackShipment | Yes | Yes | Optional |
| trackShipments | Yes | Yes | — |
| createLabels | Yes | Inline on creation | Gateway result |
| getLabel | Yes | — | — |
| prepareCustomLabels | Yes | — | — |
| createConsignments | — | Yes | — |
| getRatesDetailed | — | Yes | — |
| createManifest | — | Yes | — |
| parseWebhook | — | Yes | — |
| findServicePoints | — | — | Optional |
| createReturn | — | — | Optional |

## Community providers

`withFacade` adds explicit public methods while preserving inferred types. Pass closures or bound methods to retain their receiver. It rejects collisions with provider properties and reserved version selectors. The returned provider object is shallowly frozen. No base class, mandatory operations, carrier-specific imports or fixed version list.

```ts
const base = defineProvider({
  id: 'community-carrier', name: 'Community Carrier',
  capabilities: { shipments, tracking }, extensions: { nativeClient }
});
return withFacade(base, {
  createShipment: shipments.create.bind(shipments),
  trackShipment: tracking.track.bind(tracking),
  customOperation: customOperation
});
```

Prefer explicit operation references such as `createShipment: shipments.create.bind(shipments)` for inferred signatures. Version factories can each return a different facade with different methods. `createVersionSelector` and `OpenCarriers.register` preserve the selected implementation type. Carrier-specific input requirements remain typed; similar method names do not imply identical carrier workflows. Webhook parsing is not authentication.
