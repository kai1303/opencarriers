import { ShippingError } from '@opencarriers/core';
import type { DeliveryStatus } from '@opencarriers/core';
import { array, bad, invalid, object, required, text } from '@opencarriers/carrier-http';
import { trackingProfile, type TrackingConfig } from '@opencarriers/carrier-http/tracking';

export interface LaPosteConfig extends TrackingConfig<'suivi-v2'> {
  readonly apiKey: string;
  readonly language?: 'fr_FR' | 'en_GB';
}

function status(code?: string): DeliveryStatus {
  switch (code) {
    case 'DI1': return 'delivered';
    case 'ET1': return 'in_transit';
    case 'ND1': case 'AN1': case 'RE1': return 'exception';
    default: return 'unknown';
  }
}

export function createLaPoste(config: LaPosteConfig) {
  const key = required(config.apiKey, 'La Poste API key');
  const lang = config.language ?? 'fr_FR';
  if (lang !== 'fr_FR' && lang !== 'en_GB') invalid('Unsupported Suivi language');
  return trackingProfile('la-poste', 'La Poste', 'suivi-v2', config,
    { production: 'https://api.laposte.fr/suivi/v2' }, http => async (id, options) => {
      if (!/^[A-Za-z0-9]{11,15}$/.test(required(id, 'Tracking number'))) invalid('Invalid La Poste tracking number');
      const data = await http.send('/idships/' + id + '?lang=' + lang, {
        method: 'GET', headers: { 'X-Okapi-Key': key, Accept: 'application/json' }
      }, options);
      const results = Array.isArray(data) ? data : [data];
      if (results.length !== 1) return bad('Expected one Suivi result');
      const result = object(results[0]);
      if (result.returnCode !== 200) throw new ShippingError('PROVIDER_ERROR', 'La Poste could not return tracking details');
      const shipment = object(result.shipment);
      if (shipment.idShip !== id) return bad('Unexpected La Poste shipment');
      const events = array(shipment.event ?? []).map(value => {
        const event = object(value);
        return { description: text(event.label), providerCode: text(event.code),
          ...(event.date ? { occurredAt: text(event.date) } : {}) };
      });
      const code = events[0]?.providerCode;
      return { trackingId: id, status: status(code), ...(code ? { providerStatus: code } : {}), events };
    });
}
