import { nativeProfile } from '@opencarriers/carrier-http/native';

export const createAsendia = nativeProfile('asendia', 'Asendia', 'parcels', 'bearer', {
  createShipment: { method: 'POST', path: '/api/parcels', body: 'json', write: true },
  getLabel: { method: 'GET', path: '/api/parcels/{parcelId}/label', accept: 'application/pdf', binary: true },
  getReturnLabel: { method: 'GET', path: '/api/parcels/{parcelId}/return-label', accept: 'application/pdf', binary: true },
  cancelShipment: { method: 'DELETE', path: '/api/parcels/{parcelId}', write: true },
  trackShipment: { method: 'GET', path: '/api/customers/{customerId}/tracking/{trackingNumber}' },
  createManifest: { method: 'POST', path: '/api/manifests', body: 'json', write: true },
  getManifest: { method: 'GET', path: '/api/manifests/{manifestId}/document', binary: true },
});
export type AsendiaConfig = Parameters<typeof createAsendia>[0];
