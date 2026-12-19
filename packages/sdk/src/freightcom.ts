import { createShipmentProviderFactory } from '@opencarriers/core';
import { createFreightcom } from '@opencarriers/freightcom';
export type { FreightcomConfig } from '@opencarriers/freightcom';
export const createShipmentProvider = createShipmentProviderFactory({ 'freightcom': createFreightcom });
