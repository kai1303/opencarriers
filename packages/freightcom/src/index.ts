import { nativeProfile } from '@opencarriers/carrier-http/native';

export const createFreightcom = nativeProfile('freightcom', 'Freightcom', 'legacy-xml', 'embedded', {
  submitDocument: { method: 'POST', path: '', body: 'xml', type: 'application/xml', write: true },
});
export type FreightcomConfig = Parameters<typeof createFreightcom>[0];
