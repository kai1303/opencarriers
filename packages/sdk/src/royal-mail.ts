import { createRoyalMail } from '@opencarriers/royal-mail';
import { createShipmentProviderFactory } from '@opencarriers/core';
export type { RoyalMailConfig } from '@opencarriers/royal-mail';
export const createShipmentProvider=createShipmentProviderFactory({'royal-mail':createRoyalMail});
