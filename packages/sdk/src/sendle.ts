import { createShipmentProviderFactory } from '@opencarriers/core';
import { createSendle } from '@opencarriers/sendle';
export type { SendleConfig } from '@opencarriers/sendle';
export const createShipmentProvider = createShipmentProviderFactory({ 'sendle': createSendle });
