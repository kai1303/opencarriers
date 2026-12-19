import { nativeProfile } from '@opencarriers/carrier-http/native';

export const createParcelOne = nativeProfile('parcelone', 'ParcelOne', 'rest', 'basic', {
  createShipment: { method: 'POST', path: '/shipment', body: 'json', write: true },
  cancelShipment: { method: 'DELETE', path: '/shipment/{referenceField}/{reference}', write: true },
  trackShipment: { method: 'GET', path: '/tracking/{carrierId}/{trackingId}', trackingEndpoint: true },
});
export type ParcelOneConfig = Parameters<typeof createParcelOne>[0];
