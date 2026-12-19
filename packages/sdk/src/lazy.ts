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
    case 'shipengine': return (await import('@opencarriers/shipengine')).createShipEngine(config);
    case 'easypost': return (await import('@opencarriers/easypost')).createEasyPost(config);
    case 'sendle': return (await import('@opencarriers/sendle')).createSendle(config);
    case 'zoom2u': return (await import('@opencarriers/zoom2u')).createZoom2u(config);
    case 'veho': return (await import('@opencarriers/veho')).createVeho(config);
    case 'tnt': return (await import('@opencarriers/tnt')).createTNT(config);
    case 'tge': return (await import('@opencarriers/tge')).createTGE(config);
    case 'sapient': return (await import('@opencarriers/sapient')).createSapient(config);
    case 'roadie': return (await import('@opencarriers/roadie')).createRoadie(config);
    case 'nationex': return (await import('@opencarriers/nationex')).createNationex(config);
    case 'locate2u': return (await import('@opencarriers/locate2u')).createLocate2u(config);
    case 'hay-post': return (await import('@opencarriers/hay-post')).createHayPost(config);
    case 'geodis': return (await import('@opencarriers/geodis')).createGeodis(config);
    case 'freightcom': return (await import('@opencarriers/freightcom')).createFreightcom(config);
    case 'eshipper': return (await import('@opencarriers/eshipper')).createEShipper(config);
    case 'easyship': return (await import('@opencarriers/easyship')).createEasyship(config);
    case 'canpar': return (await import('@opencarriers/canpar')).createCanpar(config);
    case 'boxknight': return (await import('@opencarriers/boxknight')).createBoxKnight(config);
    case 'asendia-us': return (await import('@opencarriers/asendia-us')).createAsendiaUS(config);
    case 'amazon-shipping': return (await import('@opencarriers/amazon-shipping')).createAmazonShipping(config);
    case 'allied-express-local': return (await import('@opencarriers/allied-express-local')).createAlliedExpressLocal(config);
    case 'allied-express': return (await import('@opencarriers/allied-express')).createAlliedExpress(config);
    case 'usps-international': return (await import('@opencarriers/usps-international')).createUSPSInternational(config);
    case 'teleship': return (await import('@opencarriers/teleship')).createTeleship(config);
    case 'spring': return (await import('@opencarriers/spring')).createSpring(config);
    case 'smartkargo': return (await import('@opencarriers/smartkargo')).createSmartKargo(config);
    case 'purolator': return (await import('@opencarriers/purolator')).createPurolator(config);
    case 'austrian-post': return (await import('@opencarriers/austrian-post')).createAustrianPost(config);
    case 'parcelone': return (await import('@opencarriers/parcelone')).createParcelOne(config);
    case 'landmark': return (await import('@opencarriers/landmark')).createLandmark(config);
    case 'hermes-hsi': return (await import('@opencarriers/hermes-hsi')).createHermesHSI(config);
    case 'gls-group': return (await import('@opencarriers/gls-group')).createGLSGroup(config);
    case 'dpd-meta': return (await import('@opencarriers/dpd-meta')).createDPDMeta(config);
    case 'dpd-benelux': return (await import('@opencarriers/dpd-benelux')).createDPDBenelux(config);
    case 'dhl-poland': return (await import('@opencarriers/dhl-poland')).createDHLPoland(config);
    case 'dhl-express-xml': return (await import('@opencarriers/dhl-express-xml')).createDHLExpressXML(config);
    case 'chronopost': return (await import('@opencarriers/chronopost')).createChronopost(config);
    case 'bpost': return (await import('@opencarriers/bpost')).createBpost(config);
    case 'asendia': return (await import('@opencarriers/asendia')).createAsendia(config);
    case 'gls-ca': return (await import('@opencarriers/gls-ca')).createGLSCanada(config);
    case 'aramex': return (await import('@opencarriers/aramex')).createAramex(config);
    case 'la-poste': return (await import('@opencarriers/la-poste')).createLaPoste(config);
    case 'dhl-universal': return (await import('@opencarriers/dhl-universal')).createDHLUniversal(config);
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
