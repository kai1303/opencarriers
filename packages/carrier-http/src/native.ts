import { ShippingError, defineProvider, uncertainWrite } from '@opencarriers/core';
import type { CallOptions, FetchTransport } from '@opencarriers/core';
import { CarrierHttp, bad, basic, invalid, required, segment } from './index.js';
import { local, parseDataXml } from './xml.js';

type Query = Readonly<Record<string, string | number | boolean | readonly string[]>>;
type JsonBody = Readonly<Record<string, unknown>> | readonly unknown[];
type Auth = {
  basic: { username: string; password: string };
  bearer: { accessToken: string };
  authorization: { authorization: string };
  embedded: never;
  amazon: { accessToken: string; businessId?: string };
  asendiaUS: { username: string; password: string; apiKey: string };
  smartkargo: { apiKey: string; siteId?: string };
  spring: { apiKey: string };
  veho: { apiKey: string };
  geodis: { apiKey: string; identifier: string; language: string };
  tge: { username: string; password: string; rateUsername: string; ratePassword: string;
    identity: string; token: string; apiKey: string };
};

interface Route {
  method: 'GET' | 'POST' | 'DELETE' | 'PUT';
  path: string;
  testPath?: string;
  body?: 'json' | 'xml' | 'xmlForm';
  query?: true;
  write?: true;
  type?: string;
  accept?: string;
  action?: string;
  command?: string;
  payment?: true;
  trackingEndpoint?: true;
  binary?: true;
}
type Routes = Readonly<Record<string, Route>>;
type Params<S extends string> = S extends `${string}{${infer K}}${infer Rest}` ? K | Params<Rest> : never;
export type NativeRequest<R extends Route> =
  ([Params<R['path']>] extends [never] ? {} : { params: Record<Params<R['path']>, string> }) &
  (R extends { body: 'json' } ? { body: JsonBody } : R extends { body: 'xml' | 'xmlForm' } ? { body: string } : {}) &
  (R extends { query: true } ? { query: Query } : {}) &
  (R extends { payment: true } ? { paymentToken: string } : {});
export interface NativeResponse {
  readonly status: number;
  readonly contentType: string | null;
  /** Parsed JSON, original XML, document bytes, or null for an empty response. */
  readonly data: unknown;
}
type Operations<R extends Routes> = {
  readonly [K in keyof R]: (input: NativeRequest<R[K]>, options?: CallOptions) => Promise<NativeResponse>
};
export type NativeConfig<A extends keyof Auth, V extends string, R extends Routes> = {
  readonly accountId: string;
  readonly environment: 'test' | 'production';
  readonly version?: V;
  readonly baseUrl: string;
  readonly transport?: FetchTransport;
} & (A extends 'embedded' ? {} : { credentials: Readonly<Auth[A]> })
  & (Extract<R[keyof R], {trackingEndpoint: true}> extends never ? {} : { trackingBaseUrl: string });

interface Input {
  params?: Record<string, string>;
  body?: JsonBody | string;
  query?: Query;
  paymentToken?: string;
}

function header(value: string) {
  if (!/^[\x20-\x7e]+$/.test(required(value, 'Header value')) || value.trim() !== value) invalid('Invalid header');
  return value;
}

function authentication(auth: keyof Auth, credentials: Partial<Auth['tge'] & Auth['geodis'] &
    Auth['smartkargo'] & Auth['amazon'] & Auth['authorization']>, operation: string) {
  const result: Record<string, string> = {};
  const c = credentials;
  if (auth === 'basic' || auth === 'asendiaUS' || auth === 'tge') {
    result.Authorization = basic(c.username!, c.password!);
  }
  switch (auth) {
    case 'bearer': result.Authorization = 'Bearer ' + header(c.accessToken!); break;
    case 'authorization': result.Authorization = header(c.authorization!); break;
    case 'amazon':
      result['x-amz-access-token'] = header(c.accessToken!);
      if (c.businessId !== undefined) result['x-amzn-shipping-business-id'] = header(c.businessId);
      break;
    case 'asendiaUS': result['X-AsendiaOne-ApiKey'] = header(c.apiKey!); break;
    case 'smartkargo':
      result.code = header(c.apiKey!);
      if (c.siteId !== undefined) result.SiteId = header(c.siteId);
      break;
    case 'veho': result.apikey = header(c.apiKey!); break;
    case 'tge':
      if (operation === 'getRates') result.Auth = basic(c.rateUsername!, c.ratePassword!);
      else {
        result['x-mytoll-identity'] = header(c.identity!);
        result['x-mytoll-token'] = header(c.token!);
        result['x-api-key'] = header(c.apiKey!);
      }
      break;
    case 'spring': required(c.apiKey!, 'Spring API key'); break;
    case 'geodis': required(c.apiKey!, 'GEODIS API key'); header(c.identifier!); header(c.language!); break;
  }
  return result;
}

async function geodisSignature(c: Auth['geodis'], path: string, body: string) {
  const timestamp = Date.now();
  const payload = [c.apiKey, c.identifier, timestamp, c.language, path.slice(1), body].join(';');
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(payload));
  const hex = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
  return [c.identifier, timestamp, c.language, hex].join(';');
}

function requestPath(route: Route, input: Input) {
  const path = route.path.replace(/\{(\w+)\}/g, (_, key: string) => {
    const value = required(input.params?.[key] ?? '', key);
    if (/[\/\\]/.test(value)) invalid('Invalid path component');
    return segment(value);
  });
  if (!route.query) return path;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(input.query ?? {})) {
    for (const item of Array.isArray(value) ? value : [value]) {
      if (!['string','number','boolean'].includes(typeof item)) invalid('Invalid query value');
      query.append(required(key, 'Query key'), required(String(item), 'Query value'));
    }
  }
  if (!query.size) invalid('Query parameters required');
  return path + '?' + query;
}

function encodeBody(route: Route, input: Input, apiKey?: string) {
  if (!route.body) return undefined;
  if (route.body === 'json') {
    if (!input.body || typeof input.body !== 'object') return invalid('Native JSON body required');
    const value = route.command ? { ...input.body, Command: route.command, Apikey: apiKey } : input.body;
    try { return required(JSON.stringify(value), 'JSON body'); } catch { return invalid('Invalid JSON body'); }
  }
  if (typeof input.body !== 'string') return invalid('Native XML body required');
  try { parseDataXml(input.body); } catch { return invalid('Invalid XML body'); }
  return route.body === 'xmlForm' ? new URLSearchParams({ xml_in: input.body }).toString() : input.body;
}

async function decode(response: Response, route: Route): Promise<NativeResponse> {
  const status = response.status;
  const contentType = response.headers.get('content-type');
  if (status === 204 || status === 205) return { status, contentType, data: null };
  const type = contentType?.toLowerCase() ?? '';
  if (!/json|xml/.test(type) && (route.binary || /pdf|octet-stream|multipart|image\//.test(type))) {
    return { status, contentType, data: new Uint8Array(await response.arrayBuffer()) };
  }
  const raw = await response.text();
  if (!raw.trim()) return { status, contentType, data: null };
  if (raw.trimStart().startsWith('<')) {
    const doc = parseDataXml(raw);
    if (local(doc).toLowerCase() === 'html') return bad('Expected carrier data');
    if (local(doc) === 'Envelope' && doc.children.some(n => local(n) === 'Body' &&
      n.children.some(child => local(child) === 'Fault'))) throw new ShippingError('PROVIDER_ERROR', 'SOAP fault');
    return { status, contentType, data: raw };
  }
  try { return { status, contentType, data: JSON.parse(raw) }; } catch { return bad('Invalid carrier response'); }
}

/** Use fixed carrier operations. Never follow a label URL or automatically replay a write. */
export function nativeProfile<const V extends string, const A extends keyof Auth, const R extends Routes>(
  id: string, name: string, version: V, auth: A, routes: R
) {
  return (config: NativeConfig<A, V, R>) => {
    required(config.accountId, 'Account ID');
    if (!['test', 'production'].includes(config.environment)) invalid('Environment required');
    const credentials = { ...('credentials' in config ? config.credentials : {}) };
    const base = required(config.baseUrl, 'Authorized carrier URL').replace(/\/$/, '');
    const test = config.environment === 'test';
    const http = new CarrierHttp(base, config.transport);
    const tracking = Object.values(routes).some(r => r.trackingEndpoint)
      ? new CarrierHttp(required('trackingBaseUrl' in config ? config.trackingBaseUrl : '', 'Tracking URL'), config.transport)
      : undefined;
    function build() {
      const native = Object.freeze(Object.fromEntries(Object.entries(routes).map(([operation, route]) => {
        const headers = authentication(auth, credentials, operation);
        headers.Accept = route.accept ?? '*/*';
        if (route.body || route.type) headers['Content-Type'] = route.type ??
          (route.body === 'xmlForm' ? 'application/x-www-form-urlencoded' :
            route.body === 'xml' ? 'text/xml; charset=utf-8' : 'application/json');
        if (route.action) headers.SOAPAction = route.action.startsWith('#') ? base + route.path + route.action : route.action;
        const client = route.trackingEndpoint ? tracking! : http;
        return [operation, async (input: Input, options?: CallOptions) => {
          if (!input || typeof input !== 'object') return invalid('Native request required');
          const path = test && route.testPath ? route.testPath : requestPath(route, input);
          const body = encodeBody(route, input, 'apiKey' in credentials ? credentials.apiKey as string : undefined);
          const requestHeaders = { ...headers };
          if (route.payment) requestHeaders['X-Payment-Authorization-Token'] = header(input.paymentToken!);
          if (auth === 'geodis') requestHeaders['X-GEODIS-Service'] =
            await geodisSignature(credentials as Auth['geodis'], path, body!);
          if (options?.signal?.aborted) throw new ShippingError('ABORTED', 'Request aborted');
          try {
            const response = await client.response(path, { method: route.method, headers: requestHeaders,
              ...(body === undefined ? {} : { body }) }, options);
            return await decode(response, route);
          } catch (cause) {
            const error = cause instanceof ShippingError ? cause :
              new ShippingError(options?.signal?.aborted ? 'ABORTED' : 'NETWORK_ERROR', 'Carrier response interrupted');
            if (route.write && uncertainWrite(error)) throw new ShippingError(error.code,
              'Carrier operation outcome unknown. Reconcile before retrying.', { ...error.context, providerId: id, outcomeUnknown: true });
            throw error;
          }
        }];
      }))) as Operations<R>;
      return Object.freeze({ ...defineProvider({ id, name, capabilities: { native } }), apiVersion: version, native });
    }
    function select(value: V) {
      if (value !== version) throw new ShippingError('UNSUPPORTED_VERSION', 'Unsupported API version');
      return build();
    }
    return Object.freeze({ ...select(config.version ?? version), defaultVersion: version,
      supportedVersions: Object.freeze([version]), version: select });
  };
}
