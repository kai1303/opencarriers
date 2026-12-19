import { createShipmentProviderFactory } from '@opencarriers/core';
import { createAsendia } from '@opencarriers/asendia';
export type { AsendiaConfig } from '@opencarriers/asendia';
export const createShipmentProvider = createShipmentProviderFactory({ 'asendia': createAsendia });
