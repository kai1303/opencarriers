import { createShipmentProviderFactory } from '@opencarriers/core';
import { createLocate2u } from '@opencarriers/locate2u';
export type { Locate2uConfig } from '@opencarriers/locate2u';
export const createShipmentProvider = createShipmentProviderFactory({ 'locate2u': createLocate2u });
