import { nativeProfile } from '@opencarriers/carrier-http/native';

export const createSapient = nativeProfile('sapient', 'SAPIENT', 'v4', 'bearer', {
  createShipment: { method: 'POST', path: '/v4/shipments/{carrierCode}', body: 'json', write: true },
  cancelShipment: { method: 'PUT', path: '/v4/shipments/status', body: 'json', write: true },
  schedulePickup: { method: 'POST', path: '/v4/collections/{carrierCode}/{shipmentId}', body: 'json', write: true },
  cancelPickup: { method: 'PUT', path: '/v4/collections/{carrierCode}/{shipmentId}/cancel', type: 'application/json', write: true },
});
export type SapientConfig = Parameters<typeof createSapient>[0];
