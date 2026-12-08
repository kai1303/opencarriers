import { createGLSDE } from '@opencarriers/gls-de';
import { createShipmentProviderFactory } from '@opencarriers/core';
export type { GLSDEConfig } from '@opencarriers/gls-de';
export const createShipmentProvider=createShipmentProviderFactory({'gls-de':createGLSDE});
