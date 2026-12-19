import { createShipmentProviderFactory } from '@opencarriers/core';
import { createAlliedExpressLocal } from '@opencarriers/allied-express-local';
export type { AlliedExpressLocalConfig } from '@opencarriers/allied-express-local';
export const createShipmentProvider = createShipmentProviderFactory({ 'allied-express-local': createAlliedExpressLocal });
