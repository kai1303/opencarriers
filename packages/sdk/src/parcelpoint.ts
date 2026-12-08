import { createParcelPoint } from '@opencarriers/parcelpoint';
import { createShipmentProviderFactory } from '@opencarriers/core';
export type { ParcelPointConfig } from '@opencarriers/parcelpoint';
import type { ParcelPointConfig } from '@opencarriers/parcelpoint';
import type { SelectedProvider, ValidateProfile } from './types.js';
const factory = createShipmentProviderFactory({parcelpoint: createParcelPoint});
/** Preserve consumer-defined profile names even through a selective entry point. */
export function createShipmentProvider<const I extends {provider:'parcelpoint';config:ParcelPointConfig}>(input: I & ValidateProfile<I>): SelectedProvider<I> {
  return factory(input) as SelectedProvider<I>;
}
