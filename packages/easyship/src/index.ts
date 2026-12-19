import { nativeProfile } from '@opencarriers/carrier-http/native';

export const createEasyship = nativeProfile('easyship', 'Easyship', '2023-01', 'bearer', {
  getRates: { method: 'POST', path: '/2023-01/rates', body: 'json' },
  createShipment: { method: 'POST', path: '/2023-01/shipments', body: 'json', write: true },
  cancelShipment: { method: 'POST', path: '/2023-01/shipments/{shipmentId}/cancel', type: 'application/json', write: true },
  getShipment: { method: 'GET', path: '/2023-01/shipments/{shipmentId}' },
  schedulePickup: { method: 'POST', path: '/2023-01/pickups', body: 'json', write: true },
  cancelPickup: { method: 'POST', path: '/2023-01/pickups/{pickupId}/cancel', type: 'application/json', write: true },
  createManifest: { method: 'POST', path: '/2023-01/manifests', body: 'json', write: true },
});
export type EasyshipConfig = Parameters<typeof createEasyship>[0];
