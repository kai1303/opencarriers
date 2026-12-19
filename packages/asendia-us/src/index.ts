import { nativeProfile } from '@opencarriers/carrier-http/native';

export const createAsendiaUS = nativeProfile('asendia-us', 'Asendia US', 'a1-v1', 'asendiaUS', {
  getRates: { method: 'GET', path: '/api/A1/v1.0/ShippingPlatform/ShippingRate', query: true },
  createShipment: { method: 'POST', path: '/api/A1/v1.0/ShippingPlatform/Package', body: 'json', write: true },
  cancelShipment: { method: 'DELETE', path: '/api/A1/v1.0/ShippingPlatform/Package', query: true, write: true },
});
export type AsendiaUSConfig = Parameters<typeof createAsendiaUS>[0];
