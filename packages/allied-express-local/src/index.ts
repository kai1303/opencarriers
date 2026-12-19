import { nativeProfile } from '@opencarriers/carrier-http/native';

export const createAlliedExpressLocal = nativeProfile('allied-express-local', 'Allied Express Local', 'rest', 'basic', {
  getRates: { method: 'POST', path: '/calculatePrice', body: 'json' },
  createShipment: { method: 'POST', path: '/GetLabelfull', body: 'json', write: true },
  cancelShipment: { method: 'POST', path: '/cancelJob/{shipmentNumber}/{postalCode}', type: 'application/json', write: true },
  trackShipment: { method: 'POST', path: '/getShipmentsStatus/{shipmentNumber}', type: 'application/json' },
});
export type AlliedExpressLocalConfig = Parameters<typeof createAlliedExpressLocal>[0];
