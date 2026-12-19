import { ShippingError } from '@opencarriers/core';
import type { DeliveryStatus } from '@opencarriers/core';
import { bad, invalid, local, one, parseDataXml, required, text } from '@opencarriers/carrier-http';
import { trackingProfile, type TrackingConfig } from '@opencarriers/carrier-http/tracking';

export interface AramexConfig extends TrackingConfig<'tracking-v2'> {
  readonly credentials: {
    readonly username: string;
    readonly password: string;
    readonly accountNumber: string;
    readonly accountPin: string;
    readonly accountEntity: string;
    readonly countryCode: string;
  };
}

function escapeXml(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function status(description?: string): DeliveryStatus {
  switch (description?.toLowerCase()) {
    case 'delivered': case 'shipment delivered': return 'delivered';
    case 'out for delivery': return 'out_for_delivery';
    case 'in transit': return 'in_transit';
    case 'returned to sender': return 'returned';
    default: return 'unknown';
  }
}

const namespace = 'http://ws.aramex.net/ShippingAPI/v1/';
const path = '/ShippingAPI.V2/Tracking/Service_1_0.svc';

export function createAramex(config: AramexConfig) {
  const c = config.credentials;
  if (!/^[A-Z]{2}$/.test(c?.countryCode ?? '')) invalid('Aramex account country code required');
  const client = Object.entries({
    UserName: c.username, Password: c.password, Version: '1.0', AccountNumber: c.accountNumber,
    AccountPin: c.accountPin, AccountEntity: c.accountEntity, AccountCountryCode: c.countryCode
  }).map(([tag, value]) => '<' + tag + '>' + escapeXml(required(value, tag)) + '</' + tag + '>').join('');

  return trackingProfile('aramex', 'Aramex', 'tracking-v2', config,
    { production: 'https://ws.aramex.net' }, http => async (id, options) => {
      const waybill = escapeXml(required(id, 'Waybill number'));
      const body = '<s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/"><s:Body>' +
        '<ShipmentTrackingRequest xmlns="' + namespace + '"><ClientInfo>' + client + '</ClientInfo>' +
        '<Shipments><string xmlns="http://schemas.microsoft.com/2003/10/Serialization/Arrays">' +
        waybill + '</string></Shipments><GetLastTrackingUpdateOnly>false</GetLastTrackingUpdateOnly>' +
        '</ShipmentTrackingRequest></s:Body></s:Envelope>';
      const response = await http.response(path, {
        method: 'POST', body, headers: {
          'Content-Type': 'text/xml; charset=utf-8', SOAPAction: namespace + 'Service_1_0/TrackShipments'
        }
      }, options);
      let xml: string;
      try { xml = await response.text(); } catch {
        throw new ShippingError(options?.signal?.aborted ? 'ABORTED' : 'NETWORK_ERROR', 'Aramex tracking interrupted');
      }
      const envelope = parseDataXml(xml);
      if (local(envelope) !== 'Envelope') return bad('Expected a SOAP envelope');
      const payload = one(envelope, 'Body');
      if (payload.children.some(node => local(node) === 'Fault')) throw new ShippingError('PROVIDER_ERROR', 'Aramex SOAP fault');
      const result = one(payload, 'ShipmentTrackingResponse');
      const errors = one(result, 'HasErrors').text.trim();
      if (errors === 'true' || errors === '1') throw new ShippingError('PROVIDER_ERROR', 'Aramex rejected tracking');
      if (errors !== 'false' && errors !== '0') return bad('Invalid Aramex result');
      if (result.children.some(node => local(node) === 'NonExistingWaybills' &&
        node.children.some(value => value.text.trim() === id))) {
        throw new ShippingError('NOT_FOUND', 'Aramex waybill not found');
      }
      const pairs = one(result, 'TrackingResults').children;
      if (pairs.length !== 1 || one(pairs[0]!, 'Key').text.trim() !== id) return bad('Unexpected Aramex waybill');
      const rows = one(pairs[0]!, 'Value').children.map(scan => {
        if (local(scan) !== 'TrackingResult' || one(scan, 'WaybillNumber').text.trim() !== id) {
          return bad('Mismatched Aramex tracking event');
        }
        const occurredAt = text(one(scan, 'UpdateDateTime').text.trim());
        const time = Date.parse(occurredAt);
        if (!Number.isFinite(time)) return bad('Invalid Aramex tracking date');
        const place = scan.children.find(node => local(node) === 'UpdateLocation')?.text.trim();
        const event = { occurredAt, description: text(one(scan, 'UpdateDescription').text.trim()),
          providerCode: text(one(scan, 'UpdateCode').text.trim()), ...(place ? { location: place } : {}) };
        return { event, time };
      }).sort((a, b) => b.time - a.time);
      const events = rows.map(row => row.event);
      const latest = events[0];
      return { trackingId: id, status: status(latest?.description), events,
        ...(latest ? { providerStatus: latest.providerCode } : {}) };
    });
}
