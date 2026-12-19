import { createShipmentProviderFactory } from '@opencarriers/core';
import { createNationex } from '@opencarriers/nationex';
export type { NationexConfig } from '@opencarriers/nationex';
export const createShipmentProvider = createShipmentProviderFactory({ 'nationex': createNationex });
