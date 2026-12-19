import { nativeProfile } from '@opencarriers/carrier-http/native';

export const createDPDBenelux = nativeProfile('dpd-benelux', 'DPD', 'soap', 'embedded', {
  login: { method: 'POST', path: '/soap/services/LoginService/V2_1', body: 'xml', action: 'http://dpd.com/common/service/types/LoginService/2.1/getAuth' },
  createShipment: { method: 'POST', path: '/soap/services/ShipmentService/V3_3', body: 'xml', action: 'http://dpd.com/common/service/types/ShipmentService/3.3/storeOrders', write: true },
  trackShipment: { method: 'POST', path: '/soap/services/ParcelLifeCycleService/V2_0', body: 'xml', action: 'http://dpd.com/common/service/types/ParcelLifeCycleService/2.0/getTrackingData' },
});
export type DPDBeneluxConfig = Parameters<typeof createDPDBenelux>[0];
