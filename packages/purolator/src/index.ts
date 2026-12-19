import { nativeProfile } from '@opencarriers/carrier-http/native';

export const createPurolator = nativeProfile('purolator', 'Purolator', 'ews-pws', 'basic', {
  validateAddress: { method: 'POST', path: '/EWS/V2/ServiceAvailability/ServiceAvailabilityService.asmx', body: 'xml', action: 'http://purolator.com/pws/service/v2/ValidateCityPostalCodeZip' },
  getRates: { method: 'POST', path: '/EWS/V2/Estimating/EstimatingService.asmx', body: 'xml', action: 'http://purolator.com/pws/service/v2/GetFullEstimate' },
  trackShipment: { method: 'POST', path: '/PWS/V1/Tracking/TrackingService.asmx', body: 'xml', action: 'http://purolator.com/pws/service/v1/TrackPackagesByPin' },
  createShipment: { method: 'POST', path: '/EWS/V2/Shipping/ShippingService.asmx', body: 'xml', action: 'http://purolator.com/pws/service/v2/CreateShipment', write: true },
  getDocuments: { method: 'POST', path: '/EWS/V1/ShippingDocuments/ShippingDocumentsService.asmx', body: 'xml', action: 'http://purolator.com/pws/service/v1/GetDocuments' },
  cancelShipment: { method: 'POST', path: '/EWS/V2/Shipping/ShippingService.asmx', body: 'xml', action: 'http://purolator.com/pws/service/v2/VoidShipment', write: true },
  validatePickup: { method: 'POST', path: '/EWS/V1/PickUp/PickUpService.asmx', body: 'xml', action: 'http://purolator.com/pws/service/v1/ValidatePickUp' },
  schedulePickup: { method: 'POST', path: '/EWS/V1/PickUp/PickUpService.asmx', body: 'xml', action: 'http://purolator.com/pws/service/v1/SchedulePickUp', write: true },
  modifyPickup: { method: 'POST', path: '/EWS/V1/PickUp/PickUpService.asmx', body: 'xml', action: 'http://purolator.com/pws/service/v1/ModifyPickUp', write: true },
  cancelPickup: { method: 'POST', path: '/EWS/V1/PickUp/PickUpService.asmx', body: 'xml', action: 'http://purolator.com/pws/service/v1/VoidPickUp', write: true },
});
export type PurolatorConfig = Parameters<typeof createPurolator>[0];
