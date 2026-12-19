import { nativeProfile } from '@opencarriers/carrier-http/native';

export const createTeleship = nativeProfile('teleship', 'Teleship', 'rest', 'bearer', {
  getRates: { method: 'POST', path: '/api/rates/quotes', body: 'json' },
  createShipment: { method: 'POST', path: '/api/shipments/labels', body: 'json', write: true },
  cancelShipment: { method: 'POST', path: '/api/shipments/labels/{shipmentId}/void', type: 'application/json', write: true },
  trackShipment: { method: 'GET', path: '/api/tracking/{trackingNumber}' },
  schedulePickup: { method: 'POST', path: '/api/pickups', body: 'json', write: true },
  cancelPickup: { method: 'POST', path: '/api/pickups/{pickupId}/cancel', type: 'application/json', write: true },
  createManifest: { method: 'POST', path: '/api/manifests', body: 'json', write: true },
  calculateDuties: { method: 'POST', path: '/api/trade-engine/duties-taxes', body: 'json' },
});
export type TeleshipConfig = Parameters<typeof createTeleship>[0];
