import { createShipmentProviderFactory } from '@opencarriers/core';
import { createAlliedExpress } from '@opencarriers/allied-express';
export type { AlliedExpressConfig } from '@opencarriers/allied-express';
export const createShipmentProvider = createShipmentProviderFactory({ 'allied-express': createAlliedExpress });
