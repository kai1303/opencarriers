import { nativeProfile } from '@opencarriers/carrier-http/native';

export const createGLSGroup = nativeProfile('gls-group', 'GLS Group', 'shipit-rest', 'bearer', {
  createShipment: { method: 'POST', path: '/rs/shipments', body: 'json', type: 'application/glsVersion1+json', accept: 'application/glsVersion1+json', write: true },
  cancelShipment: { method: 'POST', path: '/rs/shipments/cancel/{trackId}', type: 'application/glsVersion1+json', accept: 'application/glsVersion1+json', write: true },
  trackShipment: { method: 'GET', path: '/tracking/simple/trackids/{trackId}', trackingEndpoint: true },
  schedulePickup: { method: 'POST', path: '/rs/sporadiccollection', body: 'json', type: 'application/glsVersion1+json', accept: 'application/glsVersion1+json', write: true },
});
export type GLSGroupConfig = Parameters<typeof createGLSGroup>[0];
