import { nativeProfile } from '@opencarriers/carrier-http/native';

export const createLocate2u = nativeProfile('locate2u', 'Locate2u', 'v1', 'bearer', {
  createShipment: { method: 'POST', path: '/api/v1/stops', body: 'json', write: true },
  cancelShipment: { method: 'DELETE', path: '/api/v1/stops/{stopId}', write: true },
  getStop: { method: 'GET', path: '/api/v1/stops/{stopId}?includeItems=false&includeLines=false' },
});
export type Locate2uConfig = Parameters<typeof createLocate2u>[0];
