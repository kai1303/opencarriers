import { createShipmentProviderFactory } from '@opencarriers/core';
import { createDHLExpressXML } from '@opencarriers/dhl-express-xml';
export type { DHLExpressXMLConfig } from '@opencarriers/dhl-express-xml';
export const createShipmentProvider = createShipmentProviderFactory({ 'dhl-express-xml': createDHLExpressXML });
