import { createGHN } from '@opencarriers/ghn';
import { createShipmentProviderFactory } from '@opencarriers/core';

export type { GHNConfig, GHNRateRequest, GHNShipmentRequest } from '@opencarriers/ghn';
export const createShipmentProvider = createShipmentProviderFactory({ ghn: createGHN });
