import { createShipmentProviderFactory } from '@opencarriers/core';
import { createChronopost } from '@opencarriers/chronopost';
export type { ChronopostConfig } from '@opencarriers/chronopost';
export const createShipmentProvider = createShipmentProviderFactory({ 'chronopost': createChronopost });
