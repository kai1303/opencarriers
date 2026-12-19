import type { DeliveryStatus } from '@opencarriers/core';
import { array, bad, location, object, required, text } from '@opencarriers/carrier-http';
import { trackingProfile, type TrackingConfig } from '@opencarriers/carrier-http/tracking';

export interface DHLUniversalConfig extends TrackingConfig<'unified-tracking'> {
  readonly apiKey: string;
  /** Scope the query when different DHL divisions use the same tracking number. */
  readonly service?: string;
}

function status(code: string): DeliveryStatus {
  switch (code) {
    case 'pre-transit': return 'not_started';
    case 'transit': return 'in_transit';
    case 'out-for-delivery': return 'out_for_delivery';
    case 'delivered': return 'delivered';
    case 'failure': return 'exception';
    default: return 'unknown';
  }
}

export function createDHLUniversal(config: DHLUniversalConfig) {
  const apiKey = required(config.apiKey, 'DHL API key');
  const service = config.service === undefined ? undefined : required(config.service, 'DHL service');
  return trackingProfile('dhl-universal', 'DHL Universal', 'unified-tracking', config,
    { production: 'https://api-eu.dhl.com' }, http => async (id, options) => {
      const query = new URLSearchParams({ trackingNumber: required(id, 'Tracking number') });
      if (service) query.set('service', service);
      const result = object(await http.send('/track/shipments?' + query, {
        method: 'GET', headers: { 'DHL-API-Key': apiKey, Accept: 'application/json' }
      }, options));
      const matches = array(result.shipments).map(object).filter(row =>
        (row.id === id || (Number.isSafeInteger(row.id) && String(row.id) === id)) &&
        (!service || row.service === service));
      if (matches.length !== 1) return bad('Expected one matching DHL shipment. Specify a service for ambiguous IDs.');
      const shipment = matches[0]!;
      const providerStatus = text(object(shipment.status).statusCode);
      const events = array(shipment.events ?? []).map(value => {
        const event = object(value);
        const address = event.location == null ? {} : object(object(event.location).address ?? {});
        const place = location(address.addressLocality, address.countryCode);
        return {
          description: text(event.description || event.status || event.statusCode),
          ...(place ? { location: place } : {}),
          ...(event.timestamp ? { occurredAt: text(event.timestamp) } : {}),
          ...(event.statusCode ? { providerCode: text(event.statusCode) } : {})
        };
      });
      return { trackingId: id, providerStatus, status: status(providerStatus), events };
    });
}
