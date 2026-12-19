import { createShipmentProviderFactory } from '@opencarriers/core';
import { createEasyship } from '@opencarriers/easyship';
export type { EasyshipConfig } from '@opencarriers/easyship';
export const createShipmentProvider = createShipmentProviderFactory({ 'easyship': createEasyship });
