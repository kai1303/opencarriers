import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createShipmentProvider } from '@opencarriers/sdk';
import { createShipmentProvider as lazy } from '@opencarriers/sdk/lazy';

const make = (provider, config, transport) => createShipmentProvider({ provider, config: {
  accountId: 'account', environment: 'test', baseUrl: 'https://sandbox.example.test', transport, ...config
} });
const mismatch = { code: 'INVALID_RESPONSE' };
const credentials = { username: 'a', password: 'b', accountNumber: '1', accountPin: '123',
  accountEntity: 'DXB', countryCode: 'AE' };

test('DHL matches the exact division, rejects ambiguous identifiers and retains scans', async () => {
  const data = { shipments: ['express','parcel'].map(service => ({ id: 123, service, status: { statusCode: 'transit' },
    events: [{ description: 'Sorted', location: { address: { addressLocality: 'Bonn', countryCode: 'DE' } } }] })) };
  let request;
  const client = service => make('dhl-universal', { apiKey: 'DHL', service }, async r => {
    request = r;
    return Response.json(data);
  });
  await assert.rejects(client().trackShipment('123'), mismatch);
  await assert.rejects(client('parcel').trackShipment('0123'), mismatch);
  const result = await client('express').version('unified-tracking').trackShipment('123');
  assert.equal(result.status, 'in_transit');
  assert.equal(result.events[0].location, 'Bonn DE');
  assert.equal(request.headers.get('DHL-API-Key'), 'DHL');
  assert.equal(request.url, 'https://sandbox.example.test/track/shipments?trackingNumber=123&service=express');
});

test('La Poste supports non-Colissimo items and rejects missing and unrelated shipments', async () => {
  let request;
  const row = { returnCode: 200, shipment: { idShip: 'AA123456789FR', event: [{ code: 'DI1', label: 'Delivered' }] } };
  const client = make('la-poste', { apiKey: 'key', language: 'en_GB' }, async r => {
    request = r;
    return Response.json([row]);
  });
  await assert.rejects(client.trackShipment('..'), { code: 'INVALID_REQUEST' });
  assert.equal(request, undefined);
  assert.equal((await client.trackShipment('AA123456789FR')).status, 'delivered');
  assert.equal(request.headers.get('X-Okapi-Key'), 'key');
  assert.match(request.url, /idships\/AA123456789FR\?lang=en_GB$/);
  await assert.rejects(client.trackShipment('AB123456789FR'), mismatch);
  row.returnCode = 404;
  await assert.rejects(client.trackShipment('AA123456789FR'), { code: 'PROVIDER_ERROR' });
});

test('GLS Canada sandbox uses Basic and sorts by activity timestamp', async () => {
  let request;
  const shipment = { trackingNumber: 'ID', activities: [
    { activityDate: '2026-01-01T10:00:00Z', status: 'In transit' },
    { activityDate: '2026-01-02T10:00:00Z', status: 'Delivered', terminal: 'Toronto' }
  ] };
  const client = await lazy({ provider: 'gls-ca', config: { environment: 'test', accountId: 'account', credentials,
    transport: async r => { request = r; return Response.json(shipment); } } });
  const result = await client.trackShipment('ID');
  assert.equal(result.status, 'delivered');
  assert.equal(result.events[0].location, 'Toronto');
  assert.equal(request.url, 'https://sandbox-smart4i.gls-canada.com/v1/tracking/ID');
  assert.equal(request.headers.get('Authorization'), 'Basic ' + btoa('a:b'));
  await assert.rejects(client.trackShipment('other'), mismatch);
  await assert.rejects(make('gls-ca', { credentials }, async () => new Response(null, { status: 204 }))
    .trackShipment('none'), { code: 'NOT_FOUND' });
});

test('Aramex escapes SOAP values, validates both waybill keys and handles faults', async () => {
  let request;
  const soap = body => '<s:Envelope><s:Body>' + body + '</s:Body></s:Envelope>';
  const valid = soap('<ShipmentTrackingResponse><HasErrors>false</HasErrors><TrackingResults><a:Pair>' +
    '<a:Key>123</a:Key><a:Value><TrackingResult><WaybillNumber>123</WaybillNumber>' +
    '<UpdateDateTime>2026-01-01T10:00:00Z</UpdateDateTime><UpdateDescription>Delivered</UpdateDescription>' +
    '<UpdateCode>DLV</UpdateCode></TrackingResult></a:Value></a:Pair></TrackingResults></ShipmentTrackingResponse>');
  let xml = valid;
  const client = make('aramex', { credentials: { ...credentials, password: 'A&B<' } }, async r => {
    request = r;
    return new Response(xml);
  });
  assert.equal((await client.trackShipment('123')).status, 'delivered');
  assert.match(request.headers.get('SOAPAction'), /Service_1_0\/TrackShipments$/);
  assert.match(await request.text(), /<Password>A&amp;B&lt;<\/Password>/);
  for (xml of [valid.replace('123','111'), valid.replace('Number>123','Number>111'), '<!DOCTYPE x>' + valid]) {
    await assert.rejects(client.trackShipment('123'), mismatch);
  }
  xml = soap('<s:Fault/>');
  await assert.rejects(client.trackShipment('123'), { code: 'PROVIDER_ERROR' });
  xml = soap('<ShipmentTrackingResponse><HasErrors>0</HasErrors><NonExistingWaybills><string>123</string></NonExistingWaybills></ShipmentTrackingResponse>');
  await assert.rejects(client.trackShipment('123'), { code: 'NOT_FOUND' });
});

test('Royal Mail keeps native events and only sends explicit acceptance', async () => {
  const details = { mailPieces: { mailPieceId: 'item', summary: { oneDBarcode: 'barcode', statusCategory: 'IN TRANSIT' },
    events: [{ eventName: 'Not delivered', eventCode: 'A', eventDateTime: '2026-01-01T14:00Z' }] } };
  for (const acceptTerms of [true,false]) {
    let request;
    const client = make('royal-mail', { credentials: { clientId: 'id', clientSecret: 'secret' }, acceptTerms },
      async r => { request = r; return Response.json(details); });
    assert.equal((await client.trackShipment('barcode')).status, 'in_transit');
    assert.equal(request.headers.get('X-Accept-RMG-Terms'), acceptTerms ? 'yes' : null);
    assert.deepEqual(await client.getTrackingDetails('item'), details);
    await assert.rejects(client.trackShipment('other'), mismatch);
  }
});

test('tracking configuration never falls through to production and pre-aborts do not send', async () => {
  for (const key of ['dhl-universal', 'la-poste', 'aramex', 'gls-ca']) {
    const config = { credentials, apiKey: 'key' };
    if (key !== 'gls-ca') assert.throws(() => make(key, { ...config, baseUrl: undefined }), { code: 'INVALID_REQUEST' });
    let calls = 0;
    const client = make(key, config, async () => { calls++; });
    assert.throws(() => client.version('old'), { code: 'UNSUPPORTED_VERSION' });
    await assert.rejects(client.trackShipment('AA123456789FR', { signal: AbortSignal.abort() }), { code: 'ABORTED' });
    assert.equal(calls, 0);
  }
});
