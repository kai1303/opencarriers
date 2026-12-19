import { nativeProfile } from '@opencarriers/carrier-http/native';

export const createGeodis = nativeProfile('geodis', 'GEODIS', 'wsclient', 'geodis', {
  createShipment: { method: 'POST', path: '/api/wsclient/enregistrement-envois', body: 'json', write: true },
  cancelShipment: { method: 'POST', path: '/api/wsclient/suppression-envois', body: 'json', write: true },
  trackShipment: { method: 'POST', path: '/api/zoomclient/recherche-envoi', body: 'json' },
});
export type GeodisConfig = Parameters<typeof createGeodis>[0];
