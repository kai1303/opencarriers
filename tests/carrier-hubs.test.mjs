import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createShipmentProvider } from '@opencarriers/sdk';

const contact = { name: 'Example', phone: '5551234567', countryCode: 'US', region: 'CA', locality: 'Oakland',
  postalCode: '94601', lines: ['1 Example Street'] };
const input = { from: contact, to: contact, parcels: [{ weight: { value: 1, unit: 'lb' },
  dimensions: { length: 12, width: 4, height: 3, unit: 'in' } }], serviceId: 'S', carrierIds: ['se-1'] };
const epRate = { id: 'rate_1', service: 'S', carrier: 'USPS', carrier_account_id: 'ca_1',
  rate: '5.15', currency: 'USD', shipment_id: 'shp_1' };
const epQuote = { mode: 'test', id: 'shp_1', rates: [epRate] };
const epPurchase = { mode: 'test', id: 'shp_1', selected_rate: epRate, tracking_code: 'T',
  tracker: { id: 'trk_1', shipment_id: 'shp_1', tracking_code: 'T' },
  postage_label: { label_file_type: 'image/png', label_url: 'https://labels.example.test/file.png' } };
const seRate = { carrier_id: 'se-1', rate_id: 'se-2', service_code: 'S', shipping_amount: { currency: 'usd', amount: 5.1 },
  other_amount: { currency: 'usd', amount: 0.2 } };
const seQuote = { rate_response: { status: 'completed', rates: [seRate] } };
const sePurchase = { status: 'completed', label_id: 'se-3', tracking_number: 'T', label_format: 'pdf',
  label_download: { pdf: 'https://labels.example.test/label.pdf' } };

function hub(provider, responses, overrides = {}) {
  const requests = [];
  const config = { environment: 'test', accountId: 'A', apiKey: provider === 'easypost' ? 'EZTK_example' : 'TEST_example',
    transport: async request => {
      requests.push(request);
      const response = responses.shift();
      if (response instanceof Error) throw response;
      return response instanceof Response ? response : Response.json(response);
    }, ...overrides };
  return { client: createShipmentProvider({ provider, config }), requests };
}

test('EasyPost quotes without auto-buy, then buys only the selected rate and tracks the associated tracker', async () => {
  const { client, requests } = hub('easypost', [epQuote, epPurchase, {
    id: 'trk_1', tracking_code: 'T', mode: 'test', status: 'delivered', tracking_details: []
  }, { id: 'shp_1', mode: 'test', refund_status: 'submitted' }]);
  const [rate] = await client.getRates(input);
  assert.equal(rate.carrierAccountId, 'ca_1');
  assert.equal(rate.total.amount, '5.15');
  const shipment = await client.createShipment({ rate: rate.rateRef });
  assert.equal(shipment.labels[0].content.url, epPurchase.postage_label.label_url);
  assert.equal((await client.trackShipment(shipment.trackerRef.id)).status, 'delivered');
  assert.equal(await client.requestRefund(shipment.ref), 'submitted');
  assert.equal(client.cancelShipment, undefined);
  assert.deepEqual(requests.map(r => [r.method, new URL(r.url).pathname]), [
    ['POST','/v2/shipments'], ['POST','/v2/shipments/shp_1/buy'], ['GET','/v2/trackers/trk_1'], ['POST','/v2/shipments/shp_1/refund']
  ]);
  assert.equal(requests[0].headers.get('Authorization'), 'Basic ' + btoa('EZTK_example:'));
  const { shipment: request } = await requests[0].json();
  assert.equal(request.service, undefined);
  assert.equal(request.parcel.weight, 16);
  assert.deepEqual(await requests[1].json(), { rate: { id: 'rate_1' } });
});

test('ShipEngine adds charges precisely, buys the selected rate and requires approval for voids', async () => {
  const { client, requests } = hub('shipengine', [seQuote, sePurchase, {
    tracking_number: 'T', status_code: 'SP', events: [{ description: 'Available', occurred_at: '2026-01-01T15:00Z' }]
  }, { approved: false }, { approved: true }]);
  const [rate] = await client.getRates(input);
  assert.deepEqual(rate.total, { currency: 'USD', amount: '5.3' });
  const shipment = await client.createShipment({ rate: rate.rateRef });
  assert.equal(shipment.labels[0].format, 'pdf');
  assert.equal((await client.trackShipment(shipment.ref.id)).status, 'awaiting_collection');
  await assert.rejects(client.cancelShipment(shipment.ref), { code: 'PROVIDER_ERROR' });
  await client.cancelShipment(shipment.ref);
  assert.deepEqual(requests.map(r => [r.method, new URL(r.url).pathname]), [
    ['POST','/v1/rates'], ['POST','/v1/labels/rates/se-2'], ['GET','/v1/labels/se-3/track'],
    ['PUT','/v1/labels/se-3/void'], ['PUT','/v1/labels/se-3/void']
  ]);
  assert.equal(requests[0].headers.get('API-Key'), 'TEST_example');
  const body = await requests[0].json();
  assert.deepEqual(body.rate_options.carrier_ids, ['se-1']);
  assert.equal(body.shipment.packages[0].weight.value, 454);
  assert.deepEqual(await requests[1].json(), { label_format: 'pdf', label_layout: '4x6' });
});

for (const [provider, quote, invalidPurchase] of [
  ['easypost', epQuote, { ...epPurchase, selected_rate: { id: 'rate_2' } }],
  ['shipengine', seQuote, { ...sePurchase, label_download: { pdf: 'http://unsafe.example/label' } }]
]) {
  test(provider + ' isolates account, environment and rate references before billing', async () => {
    const { client, requests } = hub(provider, [quote]);
    assert.throws(() => hub(provider, [], { environment: 'production' }), { code: 'INVALID_REQUEST' });
    await assert.rejects(client.getRates({ ...input, to: { ...contact, countryCode: 'CA' } }), { code: 'INVALID_REQUEST' });
    await assert.rejects(client.getRates({ ...input, parcels: [] }), { code: 'INVALID_REQUEST' });
    const [{ rateRef: rate }] = await client.getRates(input);
    for (const change of [{ apiFamily: 'shipment' }, { accountScope: 'wrong' }, { providerId: 'other' }]) {
      await assert.rejects(client.createShipment({ rate: { ...rate, ...change } }), { code: 'RESOURCE_VERSION_MISMATCH' });
    }
    await assert.rejects(client.createShipment({ rate }, { signal: AbortSignal.abort() }),
      error => error.code === 'ABORTED' && !error.context.outcomeUnknown);
    assert.equal(requests.length, 1);
  });
  test(provider + ' never replays a purchase on network failure, bad labels or unknown outcomes', async () => {
    for (const response of [invalidPurchase, new Error('secret'), new Response('bad JSON'), new Response('', { status: 503 })]) {
      const { client, requests } = hub(provider, [quote, response]);
      const [{ rateRef: rate }] = await client.getRates(input);
      await assert.rejects(client.createShipment({ rate }), e =>
        e.context.outcomeUnknown && e.context.providerId === provider && !e.message.includes('secret'));
      assert.equal(requests.length, 2);
    }
  });
}
test('both hubs reject foreign rates and inconsistent currency totals', async () => {
  for (const row of [{ ...seRate, carrier_id: 'se-9' }, { ...seRate, insurance_amount: { currency: 'cad', amount: 1 } }]) {
    await assert.rejects(hub('shipengine', [{ rate_response: { rates: [row] } }]).client.getRates(input), { code: 'INVALID_RESPONSE' });
  }
  await assert.rejects(hub('easypost', [{ ...epQuote, rates: [{ ...epRate, shipment_id: 'shp_2' }] }])
    .client.getRates(input), { code: 'INVALID_RESPONSE' });
});
