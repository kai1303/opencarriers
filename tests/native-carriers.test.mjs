import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createShipmentProvider } from '@opencarriers/sdk';
import { createShipmentProvider as lazy } from '@opencarriers/sdk/lazy';

const credentials = {
  username: 'user', password: 'pass', apiKey: 'key', accessToken: 'token', authorization: 'custom',
  businessId: 'business', identifier: 'sender', language: 'fr', rateUsername: 'r', ratePassword: 'p',
  identity: 'identity', token: 'mytoken', siteId: 'site'
};
const config = { environment: 'test', accountId: 'account', baseUrl: 'https://api.example.test',
  trackingBaseUrl: 'https://tracking.example.test', credentials };
const json = { body: { shipment: '1' } };
const xml = { body: '<Envelope><Body/></Envelope>' };
const basic = 'Basic ' + btoa('user:pass');
const bearer = 'Bearer token';
const cases = [
  ['asendia', 'trackShipment', 'GET', '/api/customers/C/tracking/T', { params: { customerId: 'C', trackingNumber: 'T' } }, bearer],
  ['bpost', 'getLabel', 'GET', '/A/orders/R/labels/A6', { params: { accountId: 'A', reference: 'R', format: 'A6' } }, basic],
  ['chronopost', 'getRates', 'POST', '/quickcost-cxf/QuickcostServiceWS', xml],
  ['dhl-express-xml', 'submitDocument', 'POST', '/XMLShippingServlet', xml],
  ['dhl-poland', 'trackShipment', 'POST', '/webapi2/provider/service.html?ws=1', xml],
  ['dpd-benelux', 'createShipment', 'POST', '/soap/services/ShipmentService/V3_3', xml],
  ['dpd-meta', 'createShipment', 'POST', '/shipment?LabelPrintFormat=PDF', { ...json, params: { format: 'PDF' } }, bearer],
  ['gls-group', 'trackShipment', 'GET', '/tracking/simple/trackids/X', { params: { trackId: 'X' } }, bearer],
  ['hermes-hsi', 'trackShipment', 'GET', '/shipmentinfo?shipmentID=42', { params: { shipmentId: '42' } }, bearer],
  ['landmark', 'trackShipment', 'POST', '/Track.php', xml],
  ['parcelone', 'cancelShipment', 'DELETE', '/shipment/ShipmentID/11', { params: { referenceField: 'ShipmentID', reference: '11' } }, basic],
  ['austrian-post', 'createShipment', 'POST', '/', xml],
  ['purolator', 'getRates', 'POST', '/EWS/V2/Estimating/EstimatingService.asmx', xml, basic],
  ['smartkargo', 'getRates', 'POST', '/quotation', json],
  ['spring', 'trackShipment', 'POST', '/?testMode=1', { body: { Command: 'OrderShipment', Apikey: 'bad' } }],
  ['teleship', 'calculateDuties', 'POST', '/api/trade-engine/duties-taxes', json, bearer],
  ['usps-international', 'createShipment', 'POST', '/international-labels/v3/international-label', { ...json, paymentToken: 'payment' }, bearer],
  ['allied-express', 'getRates', 'POST', '/calculatePrice', json, basic],
  ['allied-express-local', 'cancelShipment', 'POST', '/cancelJob/123/456', { params: { shipmentNumber: '123', postalCode: '456' } }, basic],
  ['amazon-shipping', 'trackShipment', 'GET', '/shipping/v2/tracking?trackingId=T%2B1&carrierId=C', { params: { trackingId: 'T+1', carrierId: 'C' } }],
  ['asendia-us', 'getRates', 'GET', '/api/A1/v1.0/ShippingPlatform/ShippingRate?city=New+York', { query: { city: 'New York' } }, basic],
  ['boxknight', 'getLabel', 'GET', '/labels/123?format=PDF', { params: { orderId: '123', format: 'PDF' } }, 'custom'],
  ['canpar', 'trackShipment', 'POST', '/CanparAddonsService.CanparAddonsServiceHttpSoap12Endpoint/', xml],
  ['easyship', 'getShipment', 'GET', '/2023-01/shipments/123', { params: { shipmentId: '123' } }, bearer],
  ['eshipper', 'createShipment', 'PUT', '/api/v2/ship', json, bearer],
  ['freightcom', 'submitDocument', 'POST', '/', xml],
  ['geodis', 'trackShipment', 'POST', '/api/zoomclient/recherche-envoi', json],
  ['hay-post', 'getRates', 'POST', '/Api/Order/CalculateTariff', { body: [{ tariff: 1 }] }, 'custom'],
  ['locate2u', 'getStop', 'GET', '/api/v1/stops/X?includeItems=false&includeLines=false', { params: { stopId: 'X' } }, bearer],
  ['nationex', 'trackShipment', 'GET', '/Shipments/123?tracking=true', { params: { shipmentId: '123' } }, basic],
  ['roadie', 'cancelShipment', 'DELETE', '/v1/shipments/123', { params: { shipmentId: '123' } }, bearer],
  ['sapient', 'cancelShipment', 'PUT', '/v4/shipments/status', json, bearer],
  ['tge', 'createManifest', 'POST', '/printmanifest', json, basic],
  ['tnt', 'trackShipment', 'POST', '/ectrack/track', xml, basic],
  ['veho', 'trackShipment', 'POST', '/tracking', { body: { trackingNumbers: ['123'] } }],
  ['zoom2u', 'trackShipment', 'GET', '/api/v1/delivery/status/abc%20def', { params: { reference: 'abc def' } }, bearer],
  ['sendle', 'trackShipment', 'GET', '/api/tracking/A', { params: { reference: 'A' } }, basic]
];

for (const [provider, operation, method, path, input, authorization] of cases) {
  test(provider + ' native ' + operation, async () => {
    let sent;
    const client = await lazy({ provider, config: { ...config,
      transport: async request => { sent = request; return Response.json({ result: 'ok' }); } } });
    assert.equal(client.id, provider);
    assert.equal(client.native, client.capabilities.native);
    assert.throws(() => client.version('invalid'), { code: 'UNSUPPORTED_VERSION' });
    const result = await client.version(client.defaultVersion).native[operation](input);
    assert.deepEqual(result.data, { result: 'ok' });
    assert.equal(sent.redirect, 'error');
    assert.equal(sent.method, method);
    assert.equal(sent.url, (['tnt','gls-group'].includes(provider) ? config.trackingBaseUrl : config.baseUrl) + path);
    const h = key => sent.headers.get(key);
    assert.equal(h('authorization'), authorization ?? null);
    switch (provider) {
      case 'amazon-shipping': assert.equal(h('x-amz-access-token'), 'token'); assert.equal(h('x-amzn-shipping-business-id'), 'business'); break;
      case 'asendia-us': assert.equal(h('X-AsendiaOne-ApiKey'), 'key'); break;
      case 'usps-international': assert.equal(h('X-Payment-Authorization-Token'), 'payment'); break;
      case 'geodis': assert.match(h('X-GEODIS-Service'), /^sender;\d+;fr;[a-f0-9]{64}$/); break;
      case 'purolator': assert.equal(h('SOAPAction'), 'http://purolator.com/pws/service/v2/GetFullEstimate'); break;
      case 'dhl-poland': assert.equal(h('SOAPAction'), sent.url + '#getTrackAndTraceInfo'); break;
      case 'smartkargo': assert.equal(h('code'), 'key'); assert.equal(h('SiteId'), 'site'); break;
      case 'tge': assert.equal(h('x-mytoll-token'), 'mytoken'); assert.equal(h('x-api-key'), 'key'); break;
      case 'veho': assert.equal(h('apikey'), 'key'); break;
      case 'parcelone': assert.equal(client.native.getRates, undefined); break;
      case 'sendle': assert.equal(client.native.createShipment, undefined); break;
    }
    if (provider === 'spring') assert.deepEqual(await sent.json(), { Apikey: 'key', Command: 'TrackShipment' });
    else if (provider === 'tnt') assert.equal(new URLSearchParams(await sent.text()).get('xml_in'), xml.body);
    else if (input.body === xml.body) assert.equal(await sent.text(), xml.body);
    else if (input.body) assert.deepEqual(await sent.json(), input.body);
    else assert.equal(sent.body, null);
  });
}

const native = (provider, transport) => createShipmentProvider({ provider, config: { ...config, transport } }).native;
test('native operations reject unsafe paths, invalid bodies, absent credentials and missing tokens before dispatch', async () => {
  let calls = 0;
  const client = provider => native(provider, async () => { calls++; });
  const invalid = { code: 'INVALID_REQUEST' };
  assert.throws(() => createShipmentProvider({ provider: 'roadie', config: { ...config, credentials: {} } }), invalid);
  assert.throws(() => createShipmentProvider({ provider: 'roadie', config: { ...config, baseUrl: 'http://example.org' } }), invalid);
  for (const shipmentId of ['..', '/', 'abc/def', '', undefined]) {
    await assert.rejects(client('roadie').cancelShipment({ params: { shipmentId } }), invalid);
  }
  await assert.rejects(client('usps-international').createShipment(json), invalid);
  await assert.rejects(client('dpd-benelux').login({ body: '<!DOCTYPE doc><doc/>' }), invalid);
  await assert.rejects(client('roadie').createShipment({}), invalid);
  await assert.rejects(client('roadie').createShipment(json, { signal: AbortSignal.abort() }), { code: 'ABORTED' });
  assert.equal(calls, 0);
});

test('native failed writes are attempted once, redacted and classified for reconciliation', async () => {
  for (const [status, uncertain] of [[200,true], [401,false], [408,true], [429,false], [500,true]]) {
    let calls = 0;
    const client = native('roadie', async () => {
      calls++;
      return new Response('sensitive response', { status });
    });
    await assert.rejects(client.createShipment(json), error =>
      Boolean(error.context.outcomeUnknown) === uncertain && !error.message.includes('sensitive'));
    assert.equal(calls, 1);
  }
  await assert.rejects(native('smartkargo', async () => { throw Error('network'); })
    .cancelShipment({ query: { id: '123' } }), { code: 'NETWORK_ERROR', context: { outcomeUnknown: true, providerId: 'smartkargo' } });
});

test('native decoding preserves XML, document bytes and empty responses, and rejects SOAP faults', async () => {
  const data = '<Envelope><Body><Data>ok</Data></Body></Envelope>';
  const service = result => native('purolator', async () => new Response(result));
  assert.equal((await service(data).getRates(xml)).data, data);
  await assert.rejects(service('<Envelope><Body><Fault/></Body></Envelope>').getRates(xml), { code: 'PROVIDER_ERROR' });
  const labels = native('asendia', async () => new Response(new Uint8Array([1,2,3])));
  assert.deepEqual((await labels.getLabel({ params: { parcelId: 'r' } })).data, new Uint8Array([1,2,3]));
  const client = native('roadie', async () => new Response(null, { status: 204 }));
  assert.equal((await client.cancelShipment({ params: { shipmentId: '123' } })).data, null);
});
