import { nativeProfile } from '@opencarriers/carrier-http/native';

export const createVeho = nativeProfile('veho', 'Veho', 'rest', 'veho', {
  getRates: { method: 'POST', path: '/rates', body: 'json' },
  createShipment: { method: 'POST', path: '/shipments', body: 'json', write: true },
  cancelShipment: { method: 'POST', path: '/shipments/{shipmentId}/cancel', type: 'application/json', write: true },
  trackShipment: { method: 'POST', path: '/tracking', body: 'json' },
});
export type VehoConfig = Parameters<typeof createVeho>[0];
