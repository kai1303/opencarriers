import { createShipmentProviderFactory } from '@opencarriers/core';
import { createDHLPoland } from '@opencarriers/dhl-poland';
export type { DHLPolandConfig } from '@opencarriers/dhl-poland';
export const createShipmentProvider = createShipmentProviderFactory({ 'dhl-poland': createDHLPoland });
