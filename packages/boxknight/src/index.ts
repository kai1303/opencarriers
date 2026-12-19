import { nativeProfile } from '@opencarriers/carrier-http/native';

export const createBoxKnight = nativeProfile('boxknight', 'BoxKnight', 'rest', 'authorization', {
  getRates: { method: 'POST', path: '/rates', body: 'json' },
  createShipment: { method: 'POST', path: '/orders', body: 'json', write: true },
  getLabel: { method: 'GET', path: '/labels/{orderId}?format={format}', binary: true },
  cancelShipment: { method: 'DELETE', path: '/orders/{orderId}', write: true },
  trackShipment: { method: 'GET', path: '/orders/{orderId}' },
});
export type BoxKnightConfig = Parameters<typeof createBoxKnight>[0];
