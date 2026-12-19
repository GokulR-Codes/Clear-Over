import type { APIGatewayProxyEventV2 } from 'aws-lambda';
import { ZodError } from 'zod';
import {
  CONTRACT_VERSION,
  compareRequestSchema,
  optimizeRequestSchema,
  savePlanRequestSchema,
  simulateRequestSchema,
  type ApiError,
} from '@cleanair/contracts';
import { grounds } from '@cleanair/forecast';
import { replay } from '@cleanair/forecast/src/model';
import { makeBrief } from './brief';
import { EngineError, compareWindows, optimize, simulate } from './engine';
import { RequestError } from './errors';
import { getDay, getForecasts, getSeries, listAlerts } from './evidence-service';
import { getCityForecasts, listIndiaCities } from './india-service';
import { compareGrounds } from './ground-comparison';
import { readPlan, savePlan } from './plans';
import { nowIST } from './time';
import { checkPlan, dateSchema, ground, parseBody } from './validation';

type Context = APIGatewayProxyEventV2['requestContext'];
export type HttpEvent = Pick<
  APIGatewayProxyEventV2,
  'rawPath' | 'headers' | 'queryStringParameters' | 'isBase64Encoded' | 'body'
> & {
  version: string;
  requestContext: Pick<Context, 'requestId'> & { http: Pick<Context['http'], 'method'> };
};
const headers = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
};
const json = (value: unknown, statusCode = 200) => ({
  statusCode,
  headers,
  body: statusCode === 204 ? '' : JSON.stringify(value),
});
const noRoute = () => new RequestError('NOT_FOUND', 'Route not found.');

async function route(event: HttpEvent) {
  const method = event.requestContext.http.method;
  if (method === 'OPTIONS') return json(null, 204);
  if (!event.rawPath.startsWith('/api/v1/')) throw noRoute();
  const path = event.rawPath.slice('/api/v1'.length);
  const query = event.queryStringParameters;
  if (method === 'GET') {
    if (path === '/health') return json({ ok: true, contract: CONTRACT_VERSION, time: nowIST() });
    if (path === '/grounds') return json(grounds);
    if (path === '/india/cities') return json(listIndiaCities());
    if (path === '/india/compare') return json(await compareGrounds(query));
    if (path === '/india/forecasts') return json(await getCityForecasts(query?.city));
    if (path === '/forecasts') return json(await getForecasts());
    const band = /^\/grounds\/([^/]+)\/forecast$/.exec(path);
    if (band) {
      const result = replay(await getDay(dateSchema.parse(query?.date)), ground(band[1]));
      if (!result) throw noRoute();
      return json(result);
    }
    const series = /^\/grounds\/([^/]+)\/series$/.exec(path);
    if (series) return json(await getSeries(ground(series[1]), dateSchema.parse(query?.date)));
    const saved = /^\/plans\/([^/]+)$/.exec(path);
    if (saved) return json(await readPlan(saved[1]!));
    if (path === '/alerts')
      return json(await listAlerts(ground(query?.groundId), dateSchema.optional().parse(query?.date)));
  }
  if (method !== 'POST') throw noRoute();
  if (path === '/plans') {
    const req = savePlanRequestSchema.parse(parseBody(event));
    checkPlan(req.plan);
    return json(await savePlan(req, undefined, query?.fetchedAt), 201);
  }
  if (path === '/compare') {
    const { plan, mode, startMinutes } = compareRequestSchema.parse(parseBody(event));
    checkPlan(plan, startMinutes);
    return json(compareWindows(plan, await getSeries(plan.groundId, plan.date), mode, startMinutes));
  }
  if (path === '/optimize') {
    const req = optimizeRequestSchema.parse(parseBody(event));
    checkPlan(req.plan);
    if (req.search && req.search.earliestStartMinute > req.search.latestStartMinute)
      throw new RequestError('VALIDATION', 'Invalid search range.');
    return json(optimize(req, await getSeries(req.plan.groundId, req.plan.date)));
  }
  if (path === '/simulate' || path === '/brief') {
    const { plan, mode } = simulateRequestSchema.parse(parseBody(event));
    checkPlan(plan);
    const result = simulate(plan, await getSeries(plan.groundId, plan.date), mode);
    return json(path === '/brief' ? await makeBrief(result) : result);
  }
  throw noRoute();
}

const status = { VALIDATION: 400, NOT_FOUND: 404, RATE_LIMIT: 429, INTERNAL: 500 };
function failure(error: unknown): ApiError['error'] {
  if (error instanceof ZodError) {
    const details = error.issues.slice(0, 10).map(({ path, message, code }) => ({
      path,
      message: code === 'unrecognized_keys' ? 'Unexpected field.' : message.slice(0, 180),
    }));
    return { code: 'VALIDATION', message: 'Invalid request.', details };
  }
  if (error instanceof RequestError) return { code: error.code, message: error.message };
  if (error instanceof EngineError) {
    if (error.code === 'NOT_FOUND') return { code: 'NOT_FOUND', message: 'Resource not found.' };
    if (error.code === 'VALIDATION') return { code: 'VALIDATION', message: 'Invalid practice inputs.' };
  }
  return { code: 'INTERNAL', message: 'Unable to process this request.' };
}

export async function handler(event: HttpEvent) {
  const start = Date.now();
  let response: ReturnType<typeof json>;
  let fault: string | undefined;
  try {
    response = await route(event);
  } catch (cause) {
    const error = failure(cause);
    fault = error.code === 'INTERNAL' && cause instanceof Error ? cause.name : error.code;
    response = json({ error }, status[error.code]);
  }
  const path = event.rawPath.replace(/\/(plans|grounds)\/[^/]+/, '/$1/:id').slice(0, 100);
  console.info(
    JSON.stringify({
      requestId: event.requestContext.requestId,
      route: event.requestContext.http.method + ' ' + path,
      status: response.statusCode,
      ms: Date.now() - start,
      fault,
    }),
  );
  return response;
}
