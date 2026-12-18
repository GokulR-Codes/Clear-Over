import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { randomUUID } from 'node:crypto';

process.env.STORE = 'local';
const { handler } = await import('./handler');
const { MAX_BODY } = await import('./validation');

if (process.env.REFRESH_FORECAST !== 'off') {
  const { handler: refresh } = await import('./refresh');
  void refresh();
  setInterval(refresh, 30 * 60_000).unref();
}

async function serve(req: IncomingMessage, res: ServerResponse) {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    if (size > MAX_BODY) continue;
    const part = Buffer.from(chunk).subarray(0, MAX_BODY + 1 - size);
    chunks.push(part);
    size += part.length;
  }
  const url = new URL(req.url ?? '/', 'http://localhost');
  const result = await handler({
    version: '2.0',
    rawPath: url.pathname,
    queryStringParameters: Object.fromEntries(url.searchParams),
    headers: { 'content-type': req.headers['content-type'] },
    requestContext: { requestId: randomUUID(), http: { method: req.method ?? 'GET' } },
    body: Buffer.concat(chunks).toString('base64'),
    isBase64Encoded: true,
  });
  res.writeHead(result.statusCode, result.headers).end(result.body);
}

createServer((req, res) => {
  serve(req, res).catch(() => {
    if (res.destroyed || res.headersSent) return;
    res.writeHead(400, {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    });
    res.end(JSON.stringify({ error: { code: 'VALIDATION', message: 'Invalid HTTP request.' } }));
  });
}).listen(8787, '127.0.0.1', () =>
  process.stdout.write('Clean Air API on http://localhost:8787/api/v1 (local plans)\n'),
);
