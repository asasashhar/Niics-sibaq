import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import serverEntry from '../apps/niics-victory-showcase/dist/server/server.js';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const clientDir = path.join(rootDir, 'apps', 'niics-victory-showcase', 'dist', 'client');
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '0.0.0.0';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
};

function tryServeStatic(reqUrl, res) {
  const pathname = decodeURIComponent(reqUrl.pathname);
  if (!pathname || pathname === '/') return false;
  const resolved = path.resolve(clientDir, `.${pathname}`);
  if (!resolved.startsWith(clientDir)) return false;
  if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) return false;

  const ext = path.extname(resolved).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const cacheControl = pathname.startsWith('/assets/')
    ? 'public, max-age=31536000, immutable'
    : 'public, max-age=3600';

  res.writeHead(200, { 'Content-Type': contentType, 'Cache-Control': cacheControl });
  fs.createReadStream(resolved).pipe(res);
  return true;
}

const server = http.createServer(async (req, res) => {
  try {
    const proto = req.headers['x-forwarded-proto'] || 'http';
    const reqHost = req.headers['x-forwarded-host'] || req.headers.host || `localhost:${port}`;
    const url = new URL(req.url || '/', `${proto}://${reqHost}`);

    if ((req.method === 'GET' || req.method === 'HEAD') && tryServeStatic(url, res)) {
      return;
    }

    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) {
      if (Array.isArray(v)) {
        for (const item of v) headers.append(k, item);
      } else if (v !== undefined) {
        headers.set(k, v);
      }
    }

    let body;
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      body = Buffer.concat(chunks);
    }

    const webRequest = new Request(url.toString(), {
      method: req.method,
      headers,
      body,
    });

    const webResponse = await serverEntry.fetch(webRequest);
    const outHeaders = {};
    webResponse.headers.forEach((value, key) => {
      if (key.toLowerCase() !== 'set-cookie') outHeaders[key] = value;
    });
    const cookies = webResponse.headers.getSetCookie?.() ?? [];
    if (cookies.length > 0) outHeaders['set-cookie'] = cookies;

    res.writeHead(webResponse.status, outHeaders);
    const buf = Buffer.from(await webResponse.arrayBuffer());
    res.end(buf);
  } catch (err) {
    console.error('SSR error:', err);
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Internal Server Error');
  }
});

server.listen(port, host, () => {
  console.log(`NIICS Victory Showcase listening on http://${host}:${port}`);
});
