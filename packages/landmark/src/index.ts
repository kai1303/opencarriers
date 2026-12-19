import { nativeProfile } from '@opencarriers/carrier-http/native';

export const createLandmark = nativeProfile('landmark', 'Landmark Global', 'xml', 'embedded', {
  createShipment: { method: 'POST', path: '/Ship.php', body: 'xml', type: 'application/xml', write: true },
  importShipment: { method: 'POST', path: '/Import.php', body: 'xml', type: 'application/xml', write: true },
  cancelShipment: { method: 'POST', path: '/Cancel.php', body: 'xml', type: 'application/xml', write: true },
  trackShipment: { method: 'POST', path: '/Track.php', body: 'xml', type: 'application/xml' },
});
export type LandmarkConfig = Parameters<typeof createLandmark>[0];
