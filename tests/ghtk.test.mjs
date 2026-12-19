import assert from 'node:assert/strict';
import test from 'node:test';
import { createShipmentProvider } from '@opencarriers/sdk';

const config = { token: 'test-token', partnerCode: 'TEST-PARTNER', accountId: 'test-shop' };
const from = {
  countryCode: 'VN', region: 'Pickup Province', district: 'Pickup District', locality: 'Pickup Ward',
  lines: ['1 Example Street'], name: 'Test Sender', phone: '0900000001'
};
const to = {
  ...from, region: 'Delivery Province', district: 'Delivery District', locality: 'Delivery Ward',
  lines: ['2 Sample Street'], name: 'Test Receiver', phone: '0900000002'
};
const parcel = { weight: { value: 751.2, unit: 'g' } };
const quote = { from, to, parcels: [parcel], serviceId: 'road', declaredValue: 100000 };
const booking = {
  ...quote, to: { ...to, street: 'Sample Street' }, reference: 'test-order%42',
  products: [{ name: 'Book', weightKg: 0.3, quantity: 2 }],
  paymentBy: 'sender', codAmount: 50000
};
const trackingNumber = 'S1.TEST.99';
const booked = { partner_id: booking.reference, label: trackingNumber, fee: '27500', insurance_fee: 2500, status_id: 2 };
const detail = { partner_id: booking.reference, label_id: trackingNumber, status: '5' };
const ok = data => Response.json({ success: true, ...data });
const provider = (transport, overrides = {}) => createShipmentProvider({ provider: 'ghtk', config: { ...config, transport, ...overrides } });
const pdf = () => new Response('%PDF-1.4\n', { headers: { 'Content-Type': 'application/pdf' } });

test('GHTK quotes carrier totals on staging and skips unserviceable or unpriced routes', async () => {
  const fees = [
    { fee: 30000, insurance_fee: 2500, ship_fee_only: 27500, delivery: true },
    { fee: 30000, delivery: false },
    { fee: 0, delivery: true }
  ];
  const ghtk = provider(async request => {
    const url = new URL(request.url);
    assert.equal(url.origin, 'https://services-staging.ghtklab.com');
    assert.equal(url.pathname, '/services/shipment/fee');
    assert.equal(request.method, 'GET');
    assert.equal(request.headers.get('Token'), config.token);
    assert.equal(request.headers.get('X-Client-Source'), config.partnerCode);
    assert.equal(request.redirect, 'error');
    assert.deepEqual(Object.fromEntries(url.searchParams), {
      pick_address: '1 Example Street', pick_province: 'Pickup Province', pick_district: 'Pickup District',
      pick_ward: 'Pickup Ward', address: '2 Sample Street', province: 'Delivery Province',
      district: 'Delivery District', ward: 'Delivery Ward', weight: '752', value: '100000', transport: 'road'
    });
    return ok({ fee: fees.shift() });
  });
  assert.deepEqual(await ghtk.version('open-api').getRates(quote), [
    { providerId: 'ghtk', serviceId: 'road', total: { amount: '30000', currency: 'VND' } }
  ]);
  assert.deepEqual(await ghtk.getRates(quote), []);
  assert.deepEqual(await ghtk.getRates(quote), []);
});

test('GHTK books the documented district-based order with separate product and parcel weights', async () => {
  const ghtk = provider(async request => {
    assert.equal(request.url, 'https://services.giaohangtietkiem.vn/services/shipment/order');
    assert.equal(request.method, 'POST');
    assert.deepEqual(await request.json(), {
      products: [{ name: 'Book', weight: 0.3, quantity: 2 }],
      order: {
        id: booking.reference, pick_name: from.name, pick_tel: from.phone, pick_address: from.lines[0],
        pick_province: from.region, pick_district: from.district, pick_ward: from.locality,
        name: to.name, tel: to.phone, address: to.lines[0], province: to.region, district: to.district,
        ward: to.locality, street: 'Sample Street', use_return_address: 0, pick_money: 50000,
        value: 100000, is_freeship: 1, transport: 'road', total_weight: 0.752, total_box: 1
      }
    });
    return ok({ order: booked });
  }, { environment: 'production' });
  const shipment = await ghtk.createShipment(booking);
  assert.equal(shipment.ref.id, trackingNumber);
  assert.equal(shipment.reference, booking.reference);
  assert.equal(shipment.trackingNumber, trackingNumber);
  assert.equal(shipment.providerStatus, '2');
  assert.deepEqual(shipment.shippingFee, { amount: '27500', currency: 'VND' });
  assert.deepEqual(shipment.insuranceFee, { amount: '2500', currency: 'VND' });
});

test('GHTK checks tracking identities and looks up a booking by its original reference', async () => {
  const calls = [];
  let response = detail;
  const ghtk = provider(async request => {
    calls.push(new URL(request.url).pathname);
    assert.equal(request.method, 'GET');
    return ok({ order: response });
  });
  const tracked = await ghtk.trackShipment(trackingNumber);
  assert.deepEqual(tracked, { trackingId: trackingNumber, status: 'delivered', providerStatus: '5', events: [] });
  assert.equal((await ghtk.getShipmentByReference(booking.reference)).ref.id, trackingNumber);
  assert.deepEqual(calls, [
    '/services/shipment/v2/' + trackingNumber,
    '/services/shipment/v2/test-order%2542'
  ]);
  response = { ...detail, status: 45 };
  assert.equal((await ghtk.trackShipment(trackingNumber)).status, 'unknown');
  await assert.rejects(ghtk.trackShipment('another-label'), { code: 'INVALID_RESPONSE' });
  await assert.rejects(ghtk.getShipmentByReference('another-order'), { code: 'INVALID_RESPONSE' });
});

test('GHTK downloads a PDF and cancels through the documented POST method with scoped references', async () => {
  let labelResponse = pdf;
  let approved = true;
  const ghtk = provider(async request => {
    const url = new URL(request.url);
    if (url.pathname === '/services/shipment/order') return ok({ order: booked });
    if (url.pathname === '/services/label/' + trackingNumber) {
      assert.equal(request.method, 'GET');
      assert.equal(request.headers.get('Accept'), 'application/pdf');
      assert.equal(url.searchParams.get('page_size'), 'A6');
      return labelResponse();
    }
    assert.equal(request.method, 'POST');
    assert.equal(url.pathname, '/services/shipment/cancel/' + trackingNumber);
    assert.equal(await request.text(), '');
    return Response.json({ success: approved });
  });
  const { ref } = await ghtk.createShipment(booking);
  const label = await ghtk.getLabel(ref);
  assert.equal(label.format, 'pdf');
  assert.equal(new TextDecoder().decode(label.content.data), '%PDF-1.4\n');
  labelResponse = () => new Response('not a PDF', { headers: { 'Content-Type': 'application/pdf' } });
  await assert.rejects(ghtk.getLabel(ref), { code: 'INVALID_RESPONSE' });
  await ghtk.cancelShipment(ref);
  approved = false;
  await assert.rejects(ghtk.cancelShipment(ref), err => err.code === 'PROVIDER_ERROR' && !err.context.outcomeUnknown);
  const other = provider(() => assert.fail('Wrong scope must not dispatch'), { accountId: 'other-shop' });
  await assert.rejects(other.cancelShipment(ref), { code: 'RESOURCE_VERSION_MISMATCH' });
});

test('GHTK preserves duplicate and uncertain booking IDs without replaying writes', async () => {
  let attempts = 0;
  const timeout = provider(async () => {
    attempts++;
    return new Response(null, { status: 408 });
  });
  await assert.rejects(timeout.createShipment(booking), err => err.context.httpStatus === 408 && err.context.outcomeUnknown);
  assert.equal(attempts, 1);
  const duplicate = provider(async () => Response.json({
    success: false, error: { code: 'ORDER_ID_EXIST', partner_id: booking.reference, ghtk_label: trackingNumber }
  }));
  await assert.rejects(duplicate.createShipment(booking), err =>
    err.context.providerCode === 'ORDER_ID_EXIST' && err.context.resourceId === trackingNumber);
  const invalid = provider(async () => ok({ order: { ...booked, fee: 'invalid' } }));
  await assert.rejects(invalid.createShipment(booking), err =>
    err.code === 'INVALID_RESPONSE' && err.context.outcomeUnknown && err.context.resourceId === trackingNumber);
  const ghtk = provider(async () => ok({ order: booked }));
  const { ref } = await ghtk.createShipment(booking);
  await assert.rejects(timeout.cancelShipment(ref), err => err.context.outcomeUnknown && err.context.resourceId === trackingNumber);
  assert.equal(attempts, 2);
});

test('GHTK rejects incomplete addresses, incompatible parcels and pre-aborted writes before dispatch', async () => {
  const ghtk = provider(() => assert.fail('Invalid input must fail before dispatch'));
  await assert.rejects(ghtk.getRates({ ...quote, to: { ...to, district: '' } }), { code: 'INVALID_REQUEST' });
  for (const input of [
    { ...booking, to },
    { ...booking, from: { ...from, countryCode: 'TH' } },
    { ...booking, parcels: [parcel, parcel] },
    { ...booking, products: [{ name: 'Book', weightKg: 1, quantity: 1 }] },
    { ...booking, codAmount: -1 }
  ]) {
    await assert.rejects(ghtk.createShipment(input), { code: 'INVALID_REQUEST' });
  }
  await assert.rejects(ghtk.createShipment(booking, { signal: AbortSignal.abort() }),
    err => err.code === 'ABORTED' && !err.context.outcomeUnknown);
});

test('GHTK normalizes interrupted label streams, including aborts after headers', async () => {
  for (const abort of [false, true]) {
    const controller = new AbortController();
    const p = provider(async req => {
      if (req.method === 'POST') return ok({ order: booked });
      return new Response(new ReadableStream({ pull(stream) {
        if (abort) controller.abort();
        stream.error(new TypeError('terminated'));
      } }), { headers: { 'Content-Type': 'application/pdf' } });
    });
    const { ref } = await p.createShipment(booking);
    await assert.rejects(p.getLabel(ref, { signal: controller.signal }),
      { name: 'ShippingError', code: abort ? 'ABORTED' : 'NETWORK_ERROR' });
  }
});

test('GHTK uses caller keys as merchant order IDs and retains duplicate-order recovery', async () => {
  const { reference, ...fields } = booking;
  const ids = [];
  const p = provider(async req => {
    const { order } = await req.json();
    ids.push(order.id);
    if (ids.length === 1) return ok({ order: { ...booked, partner_id: order.id } });
    return Response.json({ success: false,
      error: { code: 'ORDER_ID_EXIST', partner_id: order.id, ghtk_label: trackingNumber } });
  });
  const request = { ...fields, idempotencyKey: 'merchant-43' };
  assert.equal((await p.createShipment(request)).reference, request.idempotencyKey);
  await assert.rejects(p.createShipment(request), e =>
    e.context.providerCode === 'ORDER_ID_EXIST' && e.context.resourceId === trackingNumber);
  await assert.rejects(p.createShipment({ ...request, reference }), { code: 'INVALID_REQUEST' });
  assert.deepEqual(ids, ['merchant-43', 'merchant-43']);
});
