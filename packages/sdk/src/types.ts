import type { createOpenLogistics, OpenLogisticsConfig } from '@opencarriers/open-logistics';
import type { createGHTK, GHTKConfig } from '@opencarriers/ghtk';
import type { createGHN, GHNConfig } from '@opencarriers/ghn';
import type {createEvri, EvriConfig} from '@opencarriers/evri';
import type {createJTExpressID, JTExpressIDConfig} from '@opencarriers/jt-express-id';
import type {createColissimo, ColissimoConfig} from '@opencarriers/colissimo';
import type { createNinjaVan, NinjaVanConfig } from '@opencarriers/ninja-van';
import type { createPostNL, PostNLConfig } from '@opencarriers/postnl';
import type { createRoyalMail, RoyalMailConfig } from '@opencarriers/royal-mail';
import type { createCanadaPost, CanadaPostConfig } from '@opencarriers/canada-post';
import type { createUSPS, USPSConfig } from '@opencarriers/usps';
import type { createDHLFreight, DHLFreightConfig } from '@opencarriers/dhl-freight';
import type { createDeutschePost, DeutschePostConfig } from '@opencarriers/deutsche-post';
import type { createHermesDE, HermesDEConfig } from '@opencarriers/hermes-de';
import type { createDPDDE, DPDDEConfig } from '@opencarriers/dpd-de';
import type { createGLSDE, GLSDEConfig } from '@opencarriers/gls-de';
import type { createDHLPaket, DHLPaketConfig } from '@opencarriers/dhl-paket';
import type { createAramexAU, AramexAUConfig } from '@opencarriers/aramex-au';
import type { createSherpa, SherpaConfig } from '@opencarriers/sherpa';
import type { createCouriersPlease, CouriersPleaseConfig } from '@opencarriers/couriersplease';
import type { createAustraliaPost, AustraliaPostConfig } from '@opencarriers/australia-post';
import type { createSEKO, SekoConfig } from '@opencarriers/seko';
import type { createParcelPoint, ParcelPointConfig } from '@opencarriers/parcelpoint';
import type { createInterparcel, InterparcelConfig } from '@opencarriers/interparcel';
import type { createBorderExpress, BorderExpressConfig } from '@opencarriers/border-express';
import type { createDHLExpress, DHLExpressConfig } from '@opencarriers/dhl-express';
import type { createFedEx, FedExConfig } from '@opencarriers/fedex';
import type { createUPS, UPSConfig } from '@opencarriers/ups';

export type BuiltInProviderConfig =
  | { provider: 'open-logistics'; config: OpenLogisticsConfig }
  | { provider: 'ghtk'; config: GHTKConfig }
  | { provider: 'ghn'; config: GHNConfig }
  | { provider: 'evri'; config: EvriConfig }
  | { provider: 'jt-express-id'; config: JTExpressIDConfig }
  | { provider: 'colissimo'; config: ColissimoConfig }
  | { provider: 'ninja-van'; config: NinjaVanConfig }
  | { provider: 'postnl'; config: PostNLConfig }
  | { provider: 'royal-mail'; config: RoyalMailConfig }
  | { provider: 'canada-post'; config: CanadaPostConfig }
  | { provider: 'usps'; config: USPSConfig }
  | { provider: 'dhl-freight'; config: DHLFreightConfig }
  | { provider: 'deutsche-post'; config: DeutschePostConfig }
  | { provider: 'hermes-de'; config: HermesDEConfig }
  | { provider: 'dpd-de'; config: DPDDEConfig }
  | { provider: 'gls-de'; config: GLSDEConfig }
  | { provider: 'dhl-paket'; config: DHLPaketConfig }
  | { provider: 'australia-post'; config: AustraliaPostConfig }
  | { provider: 'seko'; config: SekoConfig }
  | { provider: 'parcelpoint'; config: ParcelPointConfig }
  | { provider: 'interparcel'; config: InterparcelConfig }
  | { provider: 'border-express'; config: BorderExpressConfig }
  | { provider: 'dhl-express'; config: DHLExpressConfig }
  | { provider: 'fedex'; config: FedExConfig }
  | { provider: 'ups'; config: UPSConfig }
  | { provider: 'aramex-au'; config: AramexAUConfig }
  | { provider: 'sherpa'; config: SherpaConfig }
  | { provider: 'couriersplease'; config: CouriersPleaseConfig };

export type SelectedProvider<I extends BuiltInProviderConfig> =
  I extends {provider:'open-logistics'} ? ReturnType<typeof createOpenLogistics> :
  I extends {provider:'ghtk'} ? ReturnType<typeof createGHTK> :
  I extends {provider:'ghn'} ? ReturnType<typeof createGHN> :
  I extends {provider:'evri';config:{versions:infer M}} ? ReturnType<typeof createEvri<Extract<keyof M,string>>> :
  I extends {provider:'jt-express-id'} ? ReturnType<typeof createJTExpressID> :
  I extends {provider:'colissimo'} ? ReturnType<typeof createColissimo> :
  I extends {provider:'ninja-van'} ? ReturnType<typeof createNinjaVan> :
  I extends {provider:'postnl'} ? ReturnType<typeof createPostNL> :
  I extends {provider:'royal-mail'} ? ReturnType<typeof createRoyalMail> :
  I extends {provider:'canada-post'} ? ReturnType<typeof createCanadaPost> :
  I extends {provider:'usps'} ? ReturnType<typeof createUSPS> :
  I extends {provider:'dhl-freight'} ? ReturnType<typeof createDHLFreight> :
  I extends {provider:'deutsche-post'} ? ReturnType<typeof createDeutschePost> :
  I extends {provider:'hermes-de'} ? ReturnType<typeof createHermesDE> :
  I extends {provider:'dpd-de'} ? ReturnType<typeof createDPDDE> :
  I extends {provider:'gls-de'} ? ReturnType<typeof createGLSDE> :
  I extends {provider:'dhl-paket'} ? ReturnType<typeof createDHLPaket> :
  I extends {provider:'australia-post'} ? ReturnType<typeof createAustraliaPost> :
  I extends {provider:'seko'} ? ReturnType<typeof createSEKO> :
  I extends {provider:'interparcel'} ? ReturnType<typeof createInterparcel> :
  I extends {provider:'border-express'} ? ReturnType<typeof createBorderExpress> :
  I extends {provider:'dhl-express'} ? ReturnType<typeof createDHLExpress> :
  I extends {provider:'fedex'} ? ReturnType<typeof createFedEx> :
  I extends {provider:'ups'} ? ReturnType<typeof createUPS> :
  I extends {provider:'aramex-au'} ? ReturnType<typeof createAramexAU> :
  I extends {provider:'sherpa'} ? ReturnType<typeof createSherpa> :
  I extends {provider:'couriersplease';config:{versions:infer M}} ? ReturnType<typeof createCouriersPlease<Extract<keyof M,string>>> :
  I extends {provider:'parcelpoint';config:{versions:infer M}} ? ReturnType<typeof createParcelPoint<Extract<keyof M,string>>> : never;
export type ValidateProfile<I> = I extends {provider:'parcelpoint'|'couriersplease'|'evri';config:{versions:infer M}} ? {config:{defaultVersion:Extract<keyof M,string>;version?:Extract<keyof M,string>}} : unknown;
