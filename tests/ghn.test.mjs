import assert from 'node:assert/strict';
import test from 'node:test';
import { createShipmentProvider } from '@opencarriers/sdk';

const config = { token: 'test-token', shopId: 49 };
const from = {
  countryCode: 'VN', region: 'Example Province', locality: 'Example Ward', lines: ['1 Example Street'],
  wardId: 100001, name: 'Test Sender', phone: '0900000001'
};
const to = {
  ...from, locality: 'Other Ward', lines: ['2 Sample Street'], wardId: 100002,
  name: 'Test Receiver', phone: '0900000002'
};
const parcel = { weight: { value: 751.2, unit: 'g' }, dimensions: { length: 205, width: 91, height: 51, unit: 'mm' } };
const quote = { from, to, parcels: [parcel], codAmount: 125000, insuranceValue: 300000 };
const booking = {
  ...quote, serviceId: '2', reference: 'test-42', content: 'Books',
  paymentBy: 'sender', requiredNote: 'KHONGCHOXEMHANG'
};
const created = { order_code: 'TEST42', total_fee: 30000 };
const detail = { order_code: 'TEST42', client_order_code: 'test-42', shop_id: 49, service_type_id: 2, status: 'delivering' };
const ok = data => Response.json({ code: 200, data });
const provider = (transport, overrides = {}) => createShipmentProvider({ provider: 'ghn', config: { ...config, transport, ...overrides } });
const endpoints = '/shiip/public-api/v2';

test('GHN quotes VND using the new ward IDs and complete addresses in staging', async () => {
  const ghn = provider(async request => {
    assert.equal(request.url, 'https://dev-online-gateway.ghn.vn' + endpoints + '/shipping-order/fee');
    assert.equal(request.method, 'POST');
    assert.equal(request.headers.get('Token'), config.token);
    assert.equal(request.headers.get('ShopId'), '49');
    assert.equal(request.redirect, 'error');
    assert.deepEqual(await request.json(), {
      is_new_from_address: true, from_ward_id_v2: 100001, from_address_v2: '1 Example Street, Example Ward, Example Province',
      is_new_to_address: true, to_ward_id_v2: 100002, to_address_v2: '2 Sample Street, Other Ward, Example Province',
      weight: 752, length: 21, width: 10, height: 6, service_type_id: 2, cod_value: 125000, insurance_value: 300000
    });
    return ok({ total: 30000 });
  });
  assert.deepEqual(await ghn.version('shipping-v2').getRates(quote), [
    { providerId: 'ghn', serviceId: '2', total: { currency: 'VND', amount: '30000' } }
  ]);
});

test('GHN books by current ward and province names, preserving the client order code', async () => {
  const ghn = provider(async request => {
    assert.equal(request.url, 'https://online-gateway.ghn.vn' + endpoints + '/shipping-order/create');
    assert.deepEqual(await request.json(), {
      from_name: from.name, from_phone: from.phone, from_address: '1 Example Street, Example Ward, Example Province',
      from_ward_name: from.locality, from_province_name: from.region, is_new_from_address: true,
      to_name: to.name, to_phone: to.phone, to_address: '2 Sample Street, Other Ward, Example Province',
      to_ward_name: to.locality, to_province_name: to.region, is_new_to_address: true,
      weight: 752, length: 21, width: 10, height: 6, service_type_id: 2, client_order_code: 'test-42',
      content: 'Books', payment_type_id: 1, required_note: 'KHONGCHOXEMHANG', cod_amount: 125000, insurance_value: 300000
    });
    return ok(created);
  }, { environment: 'production' });
  const shipment = await ghn.createShipment(booking);
  assert.equal(shipment.ref.id, 'TEST42');
  assert.equal(shipment.ref.providerId, 'ghn');
  assert.equal(shipment.trackingNumber, 'TEST42');
  assert.equal(shipment.reference, 'test-42');
  assert.deepEqual(shipment.total, { currency: 'VND', amount: '30000' });
});

test('GHN reads current status and looks up the scoped shipment by the original reference', async () => {
  const refs = [];
  const ghn = provider(async request => {
    assert.equal(request.method, 'GET');
    const url = new URL(request.url);
    refs.push(url.pathname + url.search);
    return ok(detail);
  });
  assert.deepEqual(await ghn.trackShipment('TEST42'), {
    trackingId: 'TEST42', status: 'out_for_delivery', providerStatus: 'delivering', events: []
  });
  const shipment = await ghn.getShipmentByReference('test-42');
  assert.equal(shipment.ref.id, 'TEST42');
  assert.equal(shipment.reference, 'test-42');
  assert.equal(shipment.providerStatus, 'delivering');
  assert.deepEqual(refs, [
    endpoints + '/shipping-order/detail?order_code=TEST42',
    endpoints + '/shipping-order/detail-by-client-code?client_order_code=test-42'
  ]);
  await assert.rejects(ghn.trackShipment('OTHER'), { code: 'INVALID_RESPONSE' });
  await assert.rejects(ghn.getShipmentByReference('other'), { code: 'INVALID_RESPONSE' });
  const otherShop = provider(async () => ok({ ...detail, shop_id: 50 }));
  await assert.rejects(otherShop.trackShipment('TEST42'), { code: 'INVALID_RESPONSE' });
});

test('GHN issues an A5 print URL, checks reference scope, and requires explicit cancellation confirmation', async () => {
  let cancellationResult = true;
  const ghn = provider(async request => {
    const path = new URL(request.url).pathname;
    if (path.endsWith('/create')) return ok(created);
    assert.deepEqual(await request.json(), { order_codes: ['TEST42'] });
    if (path === endpoints + '/a5/gen-token') return ok({ token: 'test-print-token' });
    assert.equal(path, endpoints + '/switch-status/cancel');
    return ok([{ order_code: 'TEST42', result: cancellationResult }]);
  });
  const { ref } = await ghn.createShipment(booking);
  const label = await ghn.getLabel(ref);
  assert.equal(label.format, 'html');
  assert.deepEqual(label.content, {
    type: 'url', url: 'https://dev-online-gateway.ghn.vn/a5/public-api/printA5?token=test-print-token'
  });
  await ghn.cancelShipment(ref);
  cancellationResult = false;
  await assert.rejects(ghn.cancelShipment(ref), err => err.code === 'PROVIDER_ERROR' && !err.context.outcomeUnknown);
  const other = provider(() => assert.fail('An out-of-scope reference must fail before dispatch'), { shopId: 50 });
  await assert.rejects(other.getLabel(ref), { code: 'RESOURCE_VERSION_MISMATCH' });
});

test('GHN keeps uncertain booking and cancellation outcomes for reconciliation without retrying', async () => {
  let calls = 0;
  const ghn = provider(async () => {
    calls++;
    return new Response(null, { status: 408 });
  });
  await assert.rejects(ghn.createShipment(booking), err => err.context.httpStatus === 408 && err.context.outcomeUnknown === true);
  assert.equal(calls, 1);
  const malformed = provider(async () => ok({ ...created, total_fee: 'invalid' }));
  await assert.rejects(malformed.createShipment(booking), err =>
    err.code === 'INVALID_RESPONSE' && err.context.outcomeUnknown === true && err.context.resourceId === 'TEST42'
  );
  const valid = provider(async () => ok(created));
  const { ref } = await valid.createShipment(booking);
  await assert.rejects(ghn.cancelShipment(ref), err => err.context.outcomeUnknown && err.context.resourceId === ref.id);
  assert.equal(calls, 2);
});

test('GHN rejects unsupported bookings and pre-aborted writes before dispatch', async () => {
  const ghn = provider(() => assert.fail('Invalid input must fail before dispatch'));
  for (const input of [
    { ...booking, reference: '' },
    { ...booking, to: { ...to, countryCode: 'TH' } },
    { ...booking, parcels: [parcel, parcel] },
    { ...booking, serviceId: '5' },
    { ...booking, parcels: [{ ...parcel, weight: { value: 20, unit: 'kg' } }] }
  ]) {
    await assert.rejects(ghn.createShipment(input), { code: 'INVALID_REQUEST' });
  }
  await assert.rejects(ghn.getRates({ ...quote, to: { ...to, wardId: 0 } }), { code: 'INVALID_REQUEST' });
  await assert.rejects(ghn.createShipment(booking, { signal: AbortSignal.abort() }),
    err => err.code === 'ABORTED' && !err.context.outcomeUnknown
  );
});

test('GHN sends consistent grams for equivalent units and rounds fractions up once', async () => {
  const weights = [];
  const p = provider(async req => {
    weights.push((await req.json()).weight);
    return ok({ ...created, total: 100 });
  });
  for (const [value, unit] of [[700, 'g'], [0.7, 'kg'], [2.007, 'kg'], [700.01, 'g']]) {
    const parcels = [{ ...parcel, weight: { value, unit } }];
    await p.getRates({ ...quote, parcels });
    await p.createShipment({ ...booking, parcels });
  }
  assert.deepEqual(weights, [700, 700, 700, 700, 2007, 2007, 701, 701]);
});

test('GHN sends the caller key unchanged as the client order code on each attempt', async () => {
  const { reference, ...fields } = booking;
  const codes = [];
  const p = provider(async req => {
    codes.push((await req.json()).client_order_code);
    return ok(created);
  });
  const request = { ...fields, idempotencyKey: 'merchant-42' };
  assert.equal((await p.createShipment(request)).reference, request.idempotencyKey);
  await p.createShipment({ ...request, reference: request.idempotencyKey });
  await assert.rejects(p.createShipment({ ...request, reference }), { code: 'INVALID_REQUEST' });
  await assert.rejects(p.createShipment({ ...fields, idempotencyKey: 'x'.repeat(51) }), { code: 'INVALID_REQUEST' });
  assert.deepEqual(codes, ['merchant-42', 'merchant-42']);
});
