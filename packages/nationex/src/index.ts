import { nativeProfile } from '@opencarriers/carrier-http/native';

export const createNationex = nativeProfile('nationex', 'Nationex', 'rest', 'basic', {
  getRates: { method: 'POST', path: '/Customers/{customerId}/rates', body: 'json' },
  createShipment: { method: 'POST', path: '/Shipments', body: 'json', write: true },
  cancelShipment: { method: 'DELETE', path: '/Shipments/{shipmentId}', write: true },
  trackShipment: { method: 'GET', path: '/Shipments/{shipmentId}?tracking=true' },
});
export type NationexConfig = Parameters<typeof createNationex>[0];
