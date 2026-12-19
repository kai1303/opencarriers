import { createShipmentProviderFactory } from '@opencarriers/core';
import { createVeho } from '@opencarriers/veho';
export type { VehoConfig } from '@opencarriers/veho';
export const createShipmentProvider = createShipmentProviderFactory({ 'veho': createVeho });
