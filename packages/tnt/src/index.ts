import { nativeProfile } from '@opencarriers/carrier-http/native';

export const createTNT = nativeProfile('tnt', 'TNT', 'expressconnect', 'basic', {
  getRates: { method: 'POST', path: '/expressconnect/pricing/getprice', body: 'xmlForm' },
  createShipment: { method: 'POST', path: '/expressconnect/shipping/ship', body: 'xmlForm', write: true },
  getLabel: { method: 'POST', path: '/expresslabel/documentation/getlabel', body: 'xmlForm' },
  trackShipment: { method: 'POST', path: '/ectrack/track', body: 'xmlForm', trackingEndpoint: true },
});
export type TNTConfig = Parameters<typeof createTNT>[0];
