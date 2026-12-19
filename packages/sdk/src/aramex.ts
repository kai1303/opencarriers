import { createShipmentProviderFactory } from '@opencarriers/core';
import { createAramex } from '@opencarriers/aramex';
export type { AramexConfig } from '@opencarriers/aramex';
export const createShipmentProvider = createShipmentProviderFactory({ 'aramex': createAramex });
