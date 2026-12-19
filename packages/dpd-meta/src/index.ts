import { nativeProfile } from '@opencarriers/carrier-http/native';

export const createDPDMeta = nativeProfile('dpd-meta', 'DPD Global', 'meta', 'bearer', {
  createShipment: { method: 'POST', path: '/shipment?LabelPrintFormat={format}', body: 'json', write: true },
  schedulePickup: { method: 'POST', path: '/pickupscheduling', body: 'json', write: true },
});
export type DPDMetaConfig = Parameters<typeof createDPDMeta>[0];
