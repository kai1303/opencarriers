import { createPostNL } from '@opencarriers/postnl';
import { createShipmentProviderFactory } from '@opencarriers/core';
export type { PostNLConfig } from '@opencarriers/postnl';
export const createShipmentProvider=createShipmentProviderFactory({'postnl':createPostNL});
