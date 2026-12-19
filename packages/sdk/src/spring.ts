import { createShipmentProviderFactory } from '@opencarriers/core';
import { createSpring } from '@opencarriers/spring';
export type { SpringConfig } from '@opencarriers/spring';
export const createShipmentProvider = createShipmentProviderFactory({ 'spring': createSpring });
