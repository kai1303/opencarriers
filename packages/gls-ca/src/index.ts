import { ShippingError } from '@opencarriers/core';
import type { DeliveryStatus } from '@opencarriers/core';
import { array, bad, basic, object, segment, text } from '@opencarriers/carrier-http';
import { trackingProfile, type TrackingConfig } from '@opencarriers/carrier-http/tracking';

export interface GLSCanadaConfig extends TrackingConfig<'smart4i-v1'> {
  readonly credentials: { readonly username: string; readonly password: string };
}

function status(value: string): DeliveryStatus {
  switch (value.toLowerCase()) {
    case 'delivered': return 'delivered';
    case 'in transit': return 'in_transit';
    case 'out for delivery': return 'out_for_delivery';
    case 'returned': return 'returned';
    default: return 'unknown';
  }
}

export function createGLSCanada(config: GLSCanadaConfig) {
  const auth = basic(config.credentials?.username ?? '', config.credentials?.password ?? '');
  return trackingProfile('gls-ca', 'GLS Canada (Dicom)', 'smart4i-v1', config, {
    production: 'https://smart4i.gls-canada.com', test: 'https://sandbox-smart4i.gls-canada.com'
  }, http => async (id, options) => {
    const response = await http.response('/v1/tracking/' + segment(id), {
      method: 'GET', headers: { Authorization: auth, Accept: 'application/json' }
    }, options);
    if (response.status === 204) throw new ShippingError('NOT_FOUND', 'No GLS Canada tracking activity');
    let data: unknown;
    try { data = await response.json(); } catch { return bad('Invalid GLS Canada tracking response'); }
    const shipment = object(data);
    if (shipment.trackingNumber !== id) return bad('Unexpected GLS Canada tracking number');
    const rows = array(shipment.activities).map(value => {
      const event = object(value);
      const occurredAt = text(event.activityDate);
      const time = Date.parse(occurredAt);
      if (!Number.isFinite(time)) return bad('Invalid GLS Canada activity date');
      const providerStatus = text(event.status);
      const scan = {
        occurredAt, description: event.statusDetail ? text(event.statusDetail) : providerStatus,
        ...(event.terminal ? { location: text(event.terminal) } : {}),
        ...(event.code ? { providerCode: text(event.code) } : {})
      };
      return { time, providerStatus, scan };
    }).sort((a, b) => b.time - a.time);
    const current = rows[0]?.providerStatus;
    return { trackingId: id, status: current ? status(current) : 'unknown',
      ...(current ? { providerStatus: current } : {}), events: rows.map(row => row.scan) };
  });
}
