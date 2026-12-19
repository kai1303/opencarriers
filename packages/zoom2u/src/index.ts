import { nativeProfile } from '@opencarriers/carrier-http/native';

export const createZoom2u = nativeProfile('zoom2u', 'Zoom2u', 'v1', 'bearer', {
  getRates: { method: 'POST', path: '/api/v1/delivery/quote', body: 'json' },
  createShipment: { method: 'POST', path: '/api/v1/delivery/create', body: 'json', write: true },
  cancelShipment: { method: 'POST', path: '/api/v1/delivery/cancel/{reference}', type: 'application/json', write: true },
  trackShipment: { method: 'GET', path: '/api/v1/delivery/status/{reference}' },
});
export type Zoom2uConfig = Parameters<typeof createZoom2u>[0];
