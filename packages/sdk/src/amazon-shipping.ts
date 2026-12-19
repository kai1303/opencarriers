import { createShipmentProviderFactory } from '@opencarriers/core';
import { createAmazonShipping } from '@opencarriers/amazon-shipping';
export type { AmazonShippingConfig } from '@opencarriers/amazon-shipping';
export const createShipmentProvider = createShipmentProviderFactory({ 'amazon-shipping': createAmazonShipping });
