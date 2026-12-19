import { nativeProfile } from '@opencarriers/carrier-http/native';

export const createDHLExpressXML = nativeProfile('dhl-express-xml', 'DHL Express', 'xml-pi', 'embedded', {
  submitDocument: { method: 'POST', path: '/XMLShippingServlet', body: 'xml', type: 'application/xml', write: true },
});
export type DHLExpressXMLConfig = Parameters<typeof createDHLExpressXML>[0];
