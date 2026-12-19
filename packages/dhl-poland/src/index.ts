import { nativeProfile } from '@opencarriers/carrier-http/native';

export const createDHLPoland = nativeProfile('dhl-poland', 'DHL Parcel Poland', 'webapi2', 'embedded', {
  trackShipment: { method: 'POST', path: '/webapi2/provider/service.html?ws=1', body: 'xml', action: '#getTrackAndTraceInfo' },
  createShipment: { method: 'POST', path: '/webapi2/provider/service.html?ws=1', body: 'xml', action: '#createShipment', write: true },
  cancelShipment: { method: 'POST', path: '/webapi2/provider/service.html?ws=1', body: 'xml', action: '#deleteShipment', write: true },
});
export type DHLPolandConfig = Parameters<typeof createDHLPoland>[0];
