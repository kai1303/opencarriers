import { createShipmentProviderFactory } from '@opencarriers/core';
import { createZoom2u } from '@opencarriers/zoom2u';
export type { Zoom2uConfig } from '@opencarriers/zoom2u';
export const createShipmentProvider = createShipmentProviderFactory({ 'zoom2u': createZoom2u });
