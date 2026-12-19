import { nativeProfile } from '@opencarriers/carrier-http/native';

export const createEShipper = nativeProfile('eshipper', 'eShipper', 'v2', 'bearer', {
  getRates: { method: 'POST', path: '/api/v2/quote', body: 'json' },
  createShipment: { method: 'PUT', path: '/api/v2/ship', body: 'json', write: true },
  cancelShipment: { method: 'DELETE', path: '/api/v2/ship/cancel', body: 'json', write: true },
  trackShipment: { method: 'GET', path: '/api/v2/track/events', query: true },
});
export type EShipperConfig = Parameters<typeof createEShipper>[0];
