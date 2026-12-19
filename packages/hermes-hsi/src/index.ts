import { nativeProfile } from '@opencarriers/carrier-http/native';

export const createHermesHSI = nativeProfile('hermes-hsi', 'Hermes', 'hsi', 'bearer', {
  createShipment: { method: 'POST', path: '/shipmentorders/labels', body: 'json', accept: 'application/pdf', binary: true, write: true },
  schedulePickup: { method: 'POST', path: '/pickuporders', body: 'json', write: true },
  cancelPickup: { method: 'DELETE', path: '/pickuporders/{pickupId}', write: true },
  trackShipment: { method: 'GET', path: '/shipmentinfo?shipmentID={shipmentId}' },
});
export type HermesHSIConfig = Parameters<typeof createHermesHSI>[0];
