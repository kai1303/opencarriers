import { createVersionSelector, defineProvider, withFacade } from '@opencarriers/core';
import type { CallOptions, FetchTransport, TrackingResult } from '@opencarriers/core';
import { CarrierHttp, invalid, required } from './index.js';

export interface TrackingConfig<V extends string> {
  readonly accountId: string;
  readonly environment: 'test' | 'production';
  readonly version?: V;
  readonly baseUrl?: string;
  readonly transport?: FetchTransport;
}

type Track = (id: string, options?: CallOptions) => Promise<TrackingResult>;

/** Shared setup for single-profile tracking APIs. Never use production as a test fallback. */
export function trackingProfile<const V extends string>(
  id: string, name: string, version: V, config: TrackingConfig<NoInfer<V>>,
  endpoints: { production: string; test?: string }, connect: (http: CarrierHttp) => Track
) {
  required(config.accountId, 'Account ID');
  if (config.environment !== 'test' && config.environment !== 'production') invalid('Environment required');
  const origin = config.baseUrl ?? endpoints[config.environment];
  const transport = config.transport;
  function build() {
    const http = new CarrierHttp(required(origin ?? '', 'Authorized API URL'), transport);
    const trackShipment = connect(http);
    return withFacade({
      ...defineProvider({ id, name, capabilities: { tracking: { track: trackShipment } } }),
      apiVersion: version
    }, { trackShipment });
  }
  const selector = createVersionSelector({ [version]: build } as Record<V, typeof build>, (config.version ?? version) as Extract<V, string>);
  return Object.freeze({ ...selector.default(), version: selector.version,
    defaultVersion: selector.defaultVersion, supportedVersions: selector.supportedVersions });
}
