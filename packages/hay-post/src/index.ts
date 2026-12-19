import { nativeProfile } from '@opencarriers/carrier-http/native';

export const createHayPost = nativeProfile('hay-post', 'HayPost', 'order', 'authorization', {
  getRates: { method: 'POST', path: '/Api/Order/CalculateTariff', body: 'json' },
  createShipment: { method: 'POST', path: '/Api/Order/CreateOrderByCustomerShort', body: 'json', write: true },
  trackShipment: { method: 'GET', path: '/Api/Order/Tracking/{trackingNumber}' },
});
export type HayPostConfig = Parameters<typeof createHayPost>[0];
