import { createShipmentProviderFactory } from '@opencarriers/core';
import { createBoxKnight } from '@opencarriers/boxknight';
export type { BoxKnightConfig } from '@opencarriers/boxknight';
export const createShipmentProvider = createShipmentProviderFactory({ 'boxknight': createBoxKnight });
