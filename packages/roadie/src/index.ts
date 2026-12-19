import { nativeProfile } from '@opencarriers/carrier-http/native';

export const createRoadie = nativeProfile('roadie', 'Roadie', 'v1', 'bearer', {
  getRates: { method: 'POST', path: '/v1/estimates', body: 'json' },
  createShipment: { method: 'POST', path: '/v1/shipments', body: 'json', write: true },
  cancelShipment: { method: 'DELETE', path: '/v1/shipments/{shipmentId}', write: true },
  trackShipment: { method: 'GET', path: '/v1/shipments?ids={shipmentId}' },
});
export type RoadieConfig = Parameters<typeof createRoadie>[0];
