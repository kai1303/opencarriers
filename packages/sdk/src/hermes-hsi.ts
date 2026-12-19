import { createShipmentProviderFactory } from '@opencarriers/core';
import { createHermesHSI } from '@opencarriers/hermes-hsi';
export type { HermesHSIConfig } from '@opencarriers/hermes-hsi';
export const createShipmentProvider = createShipmentProviderFactory({ 'hermes-hsi': createHermesHSI });
