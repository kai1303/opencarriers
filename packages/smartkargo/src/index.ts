import { nativeProfile } from '@opencarriers/carrier-http/native';

export const createSmartKargo = nativeProfile('smartkargo', 'SmartKargo', 'exchange-v2', 'smartkargo', {
  getRates: { method: 'POST', path: '/quotation', body: 'json' },
  createShipment: { method: 'POST', path: '/exchange/single?version=2.0', body: 'json', write: true },
  cancelShipment: { method: 'GET', path: '/shipment/void', query: true, write: true },
  trackShipment: { method: 'GET', path: '/tracking', query: true },
});
export type SmartKargoConfig = Parameters<typeof createSmartKargo>[0];
