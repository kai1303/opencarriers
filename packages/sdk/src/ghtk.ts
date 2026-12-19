import { createGHTK } from '@opencarriers/ghtk';
import { createShipmentProviderFactory } from '@opencarriers/core';

export type { GHTKConfig, GHTKRateRequest, GHTKShipmentRequest } from '@opencarriers/ghtk';
export const createShipmentProvider = createShipmentProviderFactory({ ghtk: createGHTK });
