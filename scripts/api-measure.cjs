const { Buffer } = require('node:buffer');
const http = require('node:http');

const routes = [
  ['home', /^\/home$/],
  ['cartao', /^\/cartoes(?:\/[\w-]+(?:\/faturas-anteriores)?)?$/],
  ['conta', /^\/contas(?:\/[\w-]+\/(?:saldo|transacoes))?$/],
];

function createMeasurementServer({ origin, fetchUpstream = fetch, record = console.log }) {
  const base = new URL(origin);
  if (base.protocol !== 'https:') throw Error('A API de origem precisa usar HTTPS.');
  return http.createServer(async (req, res) => {
    if (req.method !== 'GET') { res.writeHead(405, { Allow: 'GET' }).end(); return; }
    const route = routes.find(([, pattern]) => pattern.test(req.url));
    if (!route) { res.writeHead(404).end(); return; }
    const headers = { Accept: 'application/json' };
    if (req.headers.authheader) headers.AuthHeader = req.headers.authheader;
    try {
      const api = await fetchUpstream(base.href.replace(/\/$/, '') + req.url, {
        headers, redirect: 'error', signal: AbortSignal.timeout(15000),
      });
      const body = Buffer.from(await api.arrayBuffer());
      res.writeHead(api.status, {
        'Content-Type': api.headers.get('content-type') || 'application/json',
        'Content-Length': body.byteLength, 'Cache-Control': 'no-store',
      });
      res.end(body);
      record({ category: route[0], status: api.status, bytes: body.byteLength });
    } catch {
      res.writeHead(502).end();
      record({ category: route[0], status: 502, bytes: 0 });
    }
  });
}

if (require.main === module) {
  const origin = process.env.SANDBOX_API_ORIGIN || require('./sandbox-login.cjs').readApiBaseUrl();
  const server = createMeasurementServer({ origin, record: metric => console.log(JSON.stringify(metric)) });
  server.on('error', error => { console.error('Ponte de medição indisponível:', error.code); process.exitCode = 1; });
  server.listen(4319, '127.0.0.1', () => console.log('Medição de respostas da API em 127.0.0.1:4319 (bytes de corpo).'));
}

module.exports = { createMeasurementServer };
