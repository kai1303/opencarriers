import { createCouriersPlease } from '@opencarriers/couriersplease';
import { createShipmentProviderFactory } from '@opencarriers/core';
export type { CouriersPleaseConfig } from '@opencarriers/couriersplease';
import type { CouriersPleaseConfig } from '@opencarriers/couriersplease';
import type { SelectedProvider, ValidateProfile } from './types.js';
const factory = createShipmentProviderFactory({couriersplease: createCouriersPlease});
/** Preserve consumer-defined profile names even through a selective entry point. */
export function createShipmentProvider<const I extends {provider:'couriersplease';config:CouriersPleaseConfig}>(input: I & ValidateProfile<I>): SelectedProvider<I> {
  return factory(input) as SelectedProvider<I>;
}
