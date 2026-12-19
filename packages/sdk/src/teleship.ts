import { createShipmentProviderFactory } from '@opencarriers/core';
import { createTeleship } from '@opencarriers/teleship';
export type { TeleshipConfig } from '@opencarriers/teleship';
export const createShipmentProvider = createShipmentProviderFactory({ 'teleship': createTeleship });
