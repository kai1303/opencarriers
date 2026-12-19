import { createShipmentProviderFactory } from '@opencarriers/core';
import { createAsendiaUS } from '@opencarriers/asendia-us';
export type { AsendiaUSConfig } from '@opencarriers/asendia-us';
export const createShipmentProvider = createShipmentProviderFactory({ 'asendia-us': createAsendiaUS });
