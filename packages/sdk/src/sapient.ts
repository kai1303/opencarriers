import { createShipmentProviderFactory } from '@opencarriers/core';
import { createSapient } from '@opencarriers/sapient';
export type { SapientConfig } from '@opencarriers/sapient';
export const createShipmentProvider = createShipmentProviderFactory({ 'sapient': createSapient });
