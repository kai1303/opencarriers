import { createNinjaVan } from '@opencarriers/ninja-van';
import { createShipmentProviderFactory } from '@opencarriers/core';
export type { NinjaVanConfig } from '@opencarriers/ninja-van';
export const createShipmentProvider=createShipmentProviderFactory({'ninja-van':createNinjaVan});
