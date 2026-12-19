import { createShipmentProviderFactory } from '@opencarriers/core';
import { createBpost } from '@opencarriers/bpost';
export type { BpostConfig } from '@opencarriers/bpost';
export const createShipmentProvider = createShipmentProviderFactory({ 'bpost': createBpost });
