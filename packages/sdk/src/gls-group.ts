import { createShipmentProviderFactory } from '@opencarriers/core';
import { createGLSGroup } from '@opencarriers/gls-group';
export type { GLSGroupConfig } from '@opencarriers/gls-group';
export const createShipmentProvider = createShipmentProviderFactory({ 'gls-group': createGLSGroup });
