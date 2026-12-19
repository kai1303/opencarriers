import { nativeProfile } from '@opencarriers/carrier-http/native';

export const createSendle = nativeProfile('sendle', 'Sendle', 'tracking', 'basic', {
  trackShipment: { method: 'GET', path: '/api/tracking/{reference}' },
});
export type SendleConfig = Parameters<typeof createSendle>[0];
