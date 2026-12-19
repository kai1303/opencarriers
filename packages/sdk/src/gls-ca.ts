import { createShipmentProviderFactory } from '@opencarriers/core';
import { createGLSCanada } from '@opencarriers/gls-ca';
export type { GLSCanadaConfig } from '@opencarriers/gls-ca';
export const createShipmentProvider = createShipmentProviderFactory({ 'gls-ca': createGLSCanada });
