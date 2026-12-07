/* global __dirname */
const { Buffer } = require('node:buffer');
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');

function createLoginServer({ baseUrl, clientId, clientSecret, fetchImpl = fetch }) {
  return http.createServer(async (req, res) => {
    function reply(status, value) {
      res.writeHead(status, {'Content-Type':'application/json', 'Cache-Control':'no-store'});
      res.end(JSON.stringify(value));
    }
    if (req.method !== 'POST' || req.url !== '/login') return reply(404, {});
    let body = '';
    req.setEncoding('utf8');
    try {
      for await (const chunk of req) {
        body += chunk.toString();
        if (Buffer.byteLength(body) > 4096) return reply(413, {});
      }
      body = JSON.parse(body);
    } catch { return reply(400, {}); }
    if (!body || typeof body.cpf !== 'string' || !/^\d{11}$/.test(body.cpf) ||
        typeof body.password !== 'string' || !body.password) return reply(400, {});
    try {
      const upstream = await fetchImpl(baseUrl.replace(/\/$/, '') + '/login', {
        method: 'POST', headers: {'Content-Type':'application/json', Accept:'application/json'},
        body: JSON.stringify({clientId, clientSecret, user:{cpf:body.cpf,password:body.password}}),
        signal: AbortSignal.timeout(15000),
      });
      if (!upstream.ok) return reply([400,401,403].includes(upstream.status) ? 401 : 502, {});
      const { token } = await upstream.json();
      if (typeof token !== 'string' || !token) return reply(502, {});
      return reply(200, {token});
    } catch { return reply(502, {}); }
  });
}

const privateCollection = path.join(__dirname, '../materiais/colecao-postman-digital-banking.json');
const publicExample = path.join(__dirname, '../materiais/colecao-postman-digital-banking.example.json');
const setup = 'Consulte materiais/README.md.';

function readCollection(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  } catch (error) {
    if (error.code === 'ENOENT') throw new Error('A coleção local do sandbox está ausente. ' + setup);
    throw new Error('Não foi possível ler o JSON da coleção. ' + setup);
  }
}

function apiBaseUrl(collection, allowExample) {
  const value = Array.isArray(collection?.variable) ? collection.variable.find(item => item?.key === 'baseUrl')?.value : null;
  const url = typeof value === 'string' && URL.canParse(value) ? new URL(value) : null;
  if (url?.protocol !== 'https:' || url.username || url.password || url.search || url.hash ||
      (!allowExample && url.hostname === 'example.invalid')) {
    throw new Error('Preencha baseUrl com o endereço HTTPS autorizado do sandbox. ' + setup);
  }
  return value.trim().replace(/\/+$/, '');
}

function readApiBaseUrl({file = privateCollection, allowExample = false} = {}) {
  const source = allowExample && !fs.existsSync(file) ? publicExample : file;
  return apiBaseUrl(readCollection(source), allowExample);
}

function findLogin(items) {
  for (const item of items || []) {
    if (item.request?.method === 'POST' && item.request.url?.path?.join('/') === 'login') return item;
    if (item.item) {
      const nested = findLogin(item.item);
      if (nested) return nested;
    }
  }
}

function readSandbox(file = privateCollection) {
  const collection = readCollection(file);
  const baseUrl = apiBaseUrl(collection, false);
  let payload;
  try {
    payload = JSON.parse(findLogin(collection.item)?.request?.body?.raw);
  } catch {
    throw new Error('Configure o corpo JSON da requisição POST /login na coleção local. ' + setup);
  }
  function required(field) {
    const value = payload?.[field];
    const variable = typeof value === 'string' && /^\{\{(\w+)\}\}$/.exec(value.trim());
    const resolved = variable ? collection.variable.find(item => item.key === variable[1])?.value : value;
    if (typeof resolved !== 'string' || !resolved.trim() || resolved.includes('{{')) {
      throw new Error('Preencha ' + field + ' na coleção local. ' + setup);
    }
    return resolved;
  }
  return {baseUrl, clientId:required('clientId'), clientSecret:required('clientSecret')};
}

if (require.main === module) {
  const config = readSandbox();
  const lan = process.argv.includes('--lan');
  const host = lan ? '0.0.0.0' : '127.0.0.1';
  const port = Number(process.env.SANDBOX_LOGIN_PORT || 4317);
  const addresses = Object.entries(os.networkInterfaces()).flatMap(([name,entries]) =>
    (entries || []).filter(e => e.family === 'IPv4' && !e.internal).map(e => ({name,address:e.address})));
  const lanAddress = addresses.find(e => /wi-?fi|wireless/i.test(e.name)) || addresses[0];
  const address = lan ? process.env.SANDBOX_LAN_IP || lanAddress?.address : host;
  if (!address) throw new Error('Informe SANDBOX_LAN_IP com o IP deste computador.');
  const env = {...process.env, EXPO_PUBLIC_API_BASE_URL:config.baseUrl,
    EXPO_PUBLIC_LOGIN_URL: process.env.EXPO_PUBLIC_LOGIN_URL || 'http://' + address + ':' + port + '/login'};
  const server = createLoginServer(config);
  server.on('error', err => { console.error('Falha ao iniciar a ponte de login:', err.code); process.exitCode = 1; });
  server.listen(port, host, () => {
    console.log('Ponte de login disponível em ' + env.EXPO_PUBLIC_LOGIN_URL);
    if (process.argv.includes('--expo')) {
      const child = spawn(process.execPath, [require.resolve('expo/bin/cli'), 'start', ...(lan ? ['--lan'] : [])], {stdio:'inherit',env});
      child.once('exit', code => { server.close(); process.exitCode = code ?? 1; });
    }
  });
}
module.exports = {createLoginServer, readApiBaseUrl, readSandbox};
