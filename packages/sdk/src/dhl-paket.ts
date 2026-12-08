import { createDHLPaket } from '@opencarriers/dhl-paket';
import { createShipmentProviderFactory } from '@opencarriers/core';
export type { DHLPaketConfig } from '@opencarriers/dhl-paket';
export const createShipmentProvider=createShipmentProviderFactory({'dhl-paket':createDHLPaket});
