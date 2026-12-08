import type { FetchTransport } from '@opencarriers/core';
export interface AustraliaPostConfig {
  credentials: {apiKey:string;apiPassword:string;accountNumber:string};
  environment?: 'test'|'production';
  /** Explicit trusted override. Must be HTTPS; credentials are sent to this host. */
  baseUrl?: string;
  transport?: FetchTransport;
  timeoutMs?: number;
  versions?: { shipping?: 'v1' };
  version?: 'v1';
  /** Optional explicit network; by default inferred from 8/10-digit contract account. */
  network?: 'australia-post'|'startrack';
}
