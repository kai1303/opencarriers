import assert from 'node:assert/strict';
import test from 'node:test';
import { createShipmentProvider } from '@opencarriers/sdk';

const config = {
  baseUrl: 'https://shipping.example.test',
  apiKey: 'sk_test_fixture',
  accountId: 'merchant-a',
  connectedAccount: 'acct_test',
  shippingVersion: '2026-10-01'
};
const setup = (transport, overrides = {}) => createShipmentProvider({
  provider: 'open-logistics', config: { ...config, transport, ...overrides }
});
const from = { countryCode: 'US', locality: 'Origin', region: 'CA', postalCode: '90001', lines: ['1 Demo St'], name: 'Sender' };
const to = { countryCode: 'US', locality: 'Destination', company: 'Demo', region: 'CA', postalCode: '90002', lines: ['2 Demo Rd', 'Suite 4'] };
const quoteRequest = {
  from, to, serviceId: 'demo_ground', carrierId: 'demo',
  parcels: [{ weight: { value: 700, unit: 'g' }, dimensions: { length: 0.2, width: 0.1, height: 0.05, unit: 'm' } }]
};
const context = { livemode: false, account: 'acct_test', created: 1791302400 };
const rateQuote = {
  ...context, id: 'rq_fixture', object: 'rate_quote', expires_at: 1791304200,
  rates: [
    { object: 'rate', id: 'rate_us', service: { carrier: 'demo', code: 'demo_ground' }, expires_at: 1791304200, total: { amount: 1205, currency: 'usd' }, delivery: { days: 2, business_days: true } },
    { object: 'rate', id: 'rate_jp', service: { carrier: 'demo', code: 'demo_ground' }, expires_at: 1791304200, total: { amount: 900, currency: 'jpy' } },
    { object: 'rate', id: 'rate_kw', service: { carrier: 'demo', code: 'demo_ground' }, expires_at: 1791304200, total: { amount: 1875, currency: 'kwd' } }
  ],
  errors: [{ connection: 'conn_fixture', code: 'carrier_timeout', carrier: 'another_carrier', message: 'Timed out' }]
};
const shipment = {
  ...context, object: 'shipment', id: 'shp_fixture', status: 'purchased', reference: 'order-42',
  handling_units: [{ id: 'hu_fixture', tracking_number: 'DEMO42' }],
  purchase: { amount: { amount: 1100, currency: 'usd' } },
  tracking: { tracker: 'trk_fixture', number: 'DEMO42' },
  documents: [
    { id: 'doc_label', object: 'document', type: 'label', format: 'pdf', handling_unit: 'hu_fixture',
      url: 'https://labels.example.test/label' },
    { id: 'doc_other', object: 'document', type: 'commercial_invoice', format: 'pdf',
      url: 'https://labels.example.test/invoice' }
  ]
};
const purchase = rate => ({ rate: rate.rateRef, idempotencyKey: 'test-purchase-1', labelFormat: 'pdf', reference: 'order-42' });

test('Open Logistics quotes rates in the draft wire format and preserves partial carrier errors', async () => {
  const provider = setup(async request => {
    assert.equal(request.url, config.baseUrl + '/v1/rates');
    assert.equal(request.method, 'POST');
    assert.equal(request.headers.get('Authorization'), 'Bearer ' + config.apiKey);
    assert.equal(request.headers.get('Shipping-Account'), 'acct_test');
    assert.equal(request.headers.get('Shipping-Version'), '2026-10-01');
    assert.equal(request.redirect, 'error');
    assert.deepEqual(await request.json(), {
      ship_from: { name: 'Sender', address: { country: 'US', city: 'Origin', state: 'CA', postal_code: '90001', line1: '1 Demo St' } },
      ship_to: { company: 'Demo', address: { country: 'US', city: 'Destination', state: 'CA', postal_code: '90002', line1: '2 Demo Rd', line2: 'Suite 4' } },
      handling_units: [{ weight: { value: 700, unit: 'g' }, dimensions: { length: 20, width: 10, height: 5, unit: 'cm' } }],
      carrier_configs: { demo: { service: 'demo_ground' } }
    });
    return Response.json(rateQuote);
  });
  const result = await provider.getRateQuote(quoteRequest);
  assert.equal(result.id, 'rq_fixture');
  assert.deepEqual(result.rates.map(rate => rate.total), [
    { amount: '12.05', currency: 'USD' }, { amount: '900', currency: 'JPY' }, { amount: '1.875', currency: 'KWD' }
  ]);
  assert.equal(result.rates[0].rateRef.id, 'rate_us');
  assert.equal(result.rates[0].carrierId, 'demo');
  assert.equal(result.rates[0].estimatedDelivery, undefined);
  assert.deepEqual(result.errors, [{ connection: 'conn_fixture', code: 'carrier_timeout', carrier: 'another_carrier' }]);
});

test('Open Logistics purchases the selected rate once and reads labels and trackers using scoped IDs', async () => {
  const calls = [];
  const provider = setup(async request => {
    const path = new URL(request.url).pathname;
    calls.push(path);
    if (path === '/v1/rates') return Response.json(rateQuote);
    if (path === '/v1/shipments') {
      assert.equal(request.headers.get('Idempotency-Key'), 'test-purchase-1');
      assert.deepEqual(await request.json(), {
        purchase: { rate: 'rate_us', label_format: { format: 'pdf' } }, reference: 'order-42'
      });
      return Response.json(shipment);
    }
    assert.equal(request.method, 'GET');
    if (path === '/v1/shipments/shp_fixture') return Response.json(shipment);
    assert.equal(path, '/v1/trackers/trk_fixture');
    return Response.json({
      ...context, object: 'tracker', id: 'trk_fixture', carrier: 'demo', tracking_number: 'DEMO42',
      status: 'available_for_pickup', events: [{
        status: 'available_for_pickup', description: 'Ready', occurred_at: '2026-10-07T14:00:00Z', carrier_code: 'READY',
        location: { city: 'Destination', state: 'CA', country: 'US' }
      }]
    });
  });
  const [rate] = await provider.getRates(quoteRequest);
  const bought = await provider.createShipment(purchase(rate));
  assert.equal(bought.ref.id, 'shp_fixture');
  assert.equal(bought.trackerRef.id, 'trk_fixture');
  assert.deepEqual(bought.total, { amount: '11.00', currency: 'USD' });
  assert.deepEqual(bought.labels.map(label => [label.content, label.trackingNumbers]), [
    [{ type: 'url', url: 'https://labels.example.test/label' }, ['DEMO42']]
  ]);
  assert.equal((await provider.getShipment(bought.ref)).reference, 'order-42');
  assert.deepEqual(await provider.getTracking(bought.trackerRef), {
    trackingId: 'DEMO42', status: 'awaiting_collection', providerStatus: 'available_for_pickup',
    events: [{ description: 'Ready', occurredAt: '2026-10-07T14:00:00Z', providerCode: 'READY', location: 'Destination, CA, US' }]
  });
  assert.deepEqual(calls, ['/v1/rates', '/v1/shipments', '/v1/shipments/shp_fixture', '/v1/trackers/trk_fixture']);
});

test('Open Logistics preserves shipment IDs on pending purchases and carrier rejections', async () => {
  let result = Response.json({ ...shipment, status: 'purchasing' }, { status: 202 });
  let writes = 0;
  const provider = setup(async request => {
    if (new URL(request.url).pathname === '/v1/rates') return Response.json(rateQuote);
    writes++;
    return result;
  });
  const [rate] = await provider.getRates(quoteRequest);
  await assert.rejects(provider.createShipment(purchase(rate)), err =>
    err.context.outcomeUnknown === true && err.context.resourceId === 'shp_fixture'
  );
  assert.equal(writes, 1);
  result = Response.json({
    error: { type: 'carrier_error', code: 'address_invalid', shipment: 'shp_fixture', message: 'Carrier rejected address' }
  }, { status: 422 });
  await assert.rejects(provider.createShipment(purchase(rate)), err =>
    err.context.httpStatus === 422 && err.context.providerCode === 'address_invalid' &&
    err.context.resourceId === 'shp_fixture' && !err.context.outcomeUnknown
  );
});

test('Open Logistics does not share rate references across accounts or require tracking writes', async () => {
  const provider = setup(async () => Response.json(rateQuote));
  const [rate] = await provider.getRates(quoteRequest);
  const other = setup(() => assert.fail('Mismatched references and invalid input must fail before dispatch'), { connectedAccount: 'acct_other' });
  await assert.rejects(other.createShipment(purchase(rate)), { code: 'RESOURCE_VERSION_MISMATCH' });
  await assert.rejects(other.getTracking(rate.rateRef), { code: 'RESOURCE_VERSION_MISMATCH' });
  await assert.rejects(other.getRates({ ...quoteRequest, to: { ...to, countryCode: 'CA' } }), { code: 'INVALID_REQUEST' });
});

test('Open Logistics distinguishes pending, failed, and confirmed voids', async () => {
  let voided = { ...shipment, status: 'void_pending', purchase: { void: { status: 'pending' } } };
  const provider = setup(async request => {
    const path = new URL(request.url).pathname;
    if (path === '/v1/rates') return Response.json(rateQuote);
    if (path === '/v1/shipments') return Response.json(shipment);
    assert.equal(path, '/v1/shipments/shp_fixture/void');
    assert.equal(request.headers.get('Idempotency-Key'), 'test-cancel-1');
    return Response.json(voided);
  });
  const [rate] = await provider.getRates(quoteRequest);
  const { ref } = await provider.createShipment(purchase(rate));
  await assert.rejects(provider.cancelShipment(ref, 'test-cancel-1'), err =>
    err.context.outcomeUnknown && err.context.resourceId === ref.id
  );
  voided = { ...shipment, status: 'void_failed', purchase: { void: { status: 'failed' } } };
  await assert.rejects(provider.cancelShipment(ref, 'test-cancel-1'), err =>
    err.code === 'PROVIDER_ERROR' && !err.context.outcomeUnknown
  );
  voided = { ...shipment, status: 'voided', purchase: { void: { status: 'succeeded' } } };
  await provider.cancelShipment(ref, 'test-cancel-1');
});

test('Open Logistics preserves purchase requirements and validates both contacts before dispatch', async () => {
  let calls = 0;
  const p = setup(async () => {
    calls++;
    return Response.json({ ...rateQuote, rates: [{ ...rateQuote.rates[0], requires: ['ship_to.phone'] }, rateQuote.rates[1]] });
  });
  for (const invalid of [
    { from: { ...from, name: '  ' } }, { to: { ...to, company: '' } },
    { from: { ...from, region: undefined } }, { to: { ...to, postalCode: '' } },
    { to: { ...to, region: 'US-CA' } }
  ]) await assert.rejects(p.getRates({ ...quoteRequest, ...invalid }), { code: 'INVALID_REQUEST' });
  assert.equal(calls, 0);
  const rates = await p.getRates(quoteRequest);
  assert.deepEqual(rates.map(rate => rate.requires), [['ship_to.phone'], []]);
});

test('Open Logistics distinguishes in-flight key replays from conflicts on purchases and voids', async () => {
  let code = 'request_in_progress';
  let attempts = 0;
  const p = setup(async req => {
    if (req.url.endsWith('/rates')) return Response.json(rateQuote);
    if (req.method === 'GET') return Response.json(shipment);
    attempts++;
    return Response.json({ error: { type: 'idempotency_error', code, message: 'Conflict' } },
      { status: 409, headers: { 'Retry-After': '7' } });
  });
  const [rate] = await p.getRates(quoteRequest);
  const { ref } = await p.getShipment(shipment.id);
  const pending = e => e.context.outcomeUnknown && e.context.httpStatus === 409 &&
    e.context.providerCode === code && e.context.retryAfter === '7';
  await assert.rejects(p.createShipment(purchase(rate)), pending);
  await assert.rejects(p.cancelShipment(ref, 'void'), e => pending(e) && e.context.resourceId === ref.id);
  code = 'idempotency_key_reused';
  await assert.rejects(p.createShipment(purchase(rate)), e => !e.context.outcomeUnknown && e.context.providerCode === code);
  assert.equal(attempts, 3);
});

test('Open Logistics forwards caller keys separately for quotes, batch purchases, and voids', async () => {
  const { OpenCarriers } = await import('@opencarriers/core');
  const sent = [];
  const p = setup(async req => {
    const path = new URL(req.url).pathname;
    sent.push([path, req.headers.get('Idempotency-Key')]);
    if (path === '/v1/rates') return Response.json(rateQuote);
    if (path.endsWith('/void')) return Response.json({ ...shipment, status: 'voided', purchase: { void: { status: 'succeeded' } } });
    if (sent.length === 2) return Response.json({ error: { type: 'idempotency_error', code: 'request_in_progress' } },
      { status: 409, headers: { 'Retry-After': '8' } });
    return Response.json(shipment);
  });
  const [rate] = await p.getRates({ ...quoteRequest, idempotencyKey: 'quote-42' });
  const registry = new OpenCarriers().register('warehouse', p);
  const jobs = [{ provider: 'warehouse', id: 'job', request: purchase(rate) }];
  const [first] = await registry.createShipmentBatch(jobs);
  assert.equal(first.error.providerCode, 'request_in_progress');
  assert.equal(first.error.retryAfter, '8');
  assert.equal(first.error.outcomeUnknown, true);
  assert.equal(sent.length, 2);
  const [again] = await registry.createShipmentBatch(jobs);
  const { ref } = again.shipment;
  await p.cancelShipment(ref, { idempotencyKey: 'void-42' });
  await assert.rejects(p.cancelShipment(ref, { idempotencyKey: 'void-42', signal: AbortSignal.abort() }), { code: 'ABORTED' });
  await assert.rejects(p.getRates({ ...quoteRequest, idempotencyKey: ' ' }), { code: 'INVALID_REQUEST' });
  assert.deepEqual(sent, [
    ['/v1/rates', 'quote-42'], ['/v1/shipments', 'test-purchase-1'],
    ['/v1/shipments', 'test-purchase-1'], ['/v1/shipments/shp_fixture/void', 'void-42']
  ]);
});
