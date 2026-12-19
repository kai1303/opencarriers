import { createShipmentProviderFactory } from '@opencarriers/core';
import { createGeodis } from '@opencarriers/geodis';
export type { GeodisConfig } from '@opencarriers/geodis';
export const createShipmentProvider = createShipmentProviderFactory({ 'geodis': createGeodis });
