import { createDPDDE } from '@opencarriers/dpd-de';
import { createShipmentProviderFactory } from '@opencarriers/core';
export type { DPDDEConfig } from '@opencarriers/dpd-de';
export const createShipmentProvider=createShipmentProviderFactory({'dpd-de':createDPDDE});
