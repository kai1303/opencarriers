import { ShippingError } from '@opencarriers/core';
import type { BuiltInProviderConfig, SelectedProvider, ValidateProfile } from './types.js';
export type { BuiltInProviderConfig } from './types.js';
/** Load just the chosen carrier when called. Imports are cached by the JS runtime;
 * provider instances and credentials are never cached. No fallback between carriers. */
export async function createShipmentProvider<const I extends BuiltInProviderConfig>(input: I & ValidateProfile<I>): Promise<SelectedProvider<I>> {
  if (!input || typeof input.provider !== 'string') throw new ShippingError('INVALID_REQUEST','Provider ID is required');
  if (!input.config || typeof input.config !== 'object') throw new ShippingError('INVALID_REQUEST','Provider configuration is required');
  // Dispatch through the discriminated union, preserving each native constructor's config.
  const selected: BuiltInProviderConfig = input;
  return await load(selected) as SelectedProvider<I>;
}
async function load(input: BuiltInProviderConfig) {
  const { provider, config } = input;
  switch (provider) {
    case 'open-logistics': return (await import('@opencarriers/open-logistics')).createOpenLogistics(config);
    case 'ghtk': return (await import('@opencarriers/ghtk')).createGHTK(config);
    case 'ghn': return (await import('@opencarriers/ghn')).createGHN(config);
    case 'evri': return (await import('@opencarriers/evri')).createEvri(config);
    case 'jt-express-id': return (await import('@opencarriers/jt-express-id')).createJTExpressID(config);
    case 'colissimo': return (await import('@opencarriers/colissimo')).createColissimo(config);
    case 'ninja-van': return (await import('@opencarriers/ninja-van')).createNinjaVan(config);
    case 'postnl': return (await import('@opencarriers/postnl')).createPostNL(config);
    case 'royal-mail': return (await import('@opencarriers/royal-mail')).createRoyalMail(config);
    case 'canada-post': return (await import('@opencarriers/canada-post')).createCanadaPost(config);
    case 'usps': return (await import('@opencarriers/usps')).createUSPS(config);
    case 'dhl-freight': return (await import('@opencarriers/dhl-freight')).createDHLFreight(config);
    case 'deutsche-post': return (await import('@opencarriers/deutsche-post')).createDeutschePost(config);
    case 'hermes-de': return (await import('@opencarriers/hermes-de')).createHermesDE(config);
    case 'dpd-de': return (await import('@opencarriers/dpd-de')).createDPDDE(config);
    case 'gls-de': return (await import('@opencarriers/gls-de')).createGLSDE(config);
    case 'dhl-paket': return (await import('@opencarriers/dhl-paket')).createDHLPaket(config);
    case 'australia-post': return (await import('@opencarriers/australia-post')).createAustraliaPost(config);
    case 'seko': return (await import('@opencarriers/seko')).createSEKO(config);
    case 'parcelpoint': return (await import('@opencarriers/parcelpoint')).createParcelPoint(config);
    case 'interparcel': return (await import('@opencarriers/interparcel')).createInterparcel(config);
    case 'border-express': return (await import('@opencarriers/border-express')).createBorderExpress(config);
    case 'dhl-express': return (await import('@opencarriers/dhl-express')).createDHLExpress(config);
    case 'fedex': return (await import('@opencarriers/fedex')).createFedEx(config);
    case 'ups': return (await import('@opencarriers/ups')).createUPS(config);
    case 'aramex-au': return (await import('@opencarriers/aramex-au')).createAramexAU(config);
    case 'sherpa': return (await import('@opencarriers/sherpa')).createSherpa(config);
    case 'couriersplease': return (await import('@opencarriers/couriersplease')).createCouriersPlease(config);
    default: throw new ShippingError('UNKNOWN_PROVIDER', 'Unknown provider: '+String(provider));
  }
}
