import { createHermesDE } from '@opencarriers/hermes-de';
import { createShipmentProviderFactory } from '@opencarriers/core';
export type { HermesDEConfig } from '@opencarriers/hermes-de';
export const createShipmentProvider=createShipmentProviderFactory({'hermes-de':createHermesDE});
