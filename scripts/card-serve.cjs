/* global __dirname */
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { compatible } = require('../lib/federation/update-policy.cjs');

const version = Number(process.argv[2] || 2);
const root = path.resolve(__dirname, '../dist/card');
const manifest = fs.readFileSync(path.join(root, 'v' + version, 'release.json'));
const release = JSON.parse(manifest);
if (!compatible(release) || release.version !== version) throw Error('Distribuição incompatível');
const files = new Map(release.files.map(file => ['/v' + version + '/' + file.name, file]));
http.createServer((req, res) => {
  if (req.url === '/release.json') {
    console.log('índice', manifest.length, 'bytes');
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    return res.end(manifest);
  }
  const file = files.get(req.url);
  if (!file) { res.writeHead(404); return res.end(); }
  console.log('código', file.name, file.bytes, 'bytes solicitados');
  res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Length': file.bytes });
  fs.createReadStream(path.join(root, 'v' + version, file.name)).pipe(res);
}).listen(4318, '127.0.0.1', () => console.log('Cartão v' + version + ' em http://127.0.0.1:4318; no Android use adb reverse tcp:4318 tcp:4318'));
