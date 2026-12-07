import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;
const HOST = '0.0.0.0';

app.disable('x-powered-by');

app.use((_req, res, next) => {
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https://*.tile.openstreetmap.org; connect-src 'self' https://formspree.io; form-action 'self' https://formspree.io; base-uri 'self'; object-src 'none'; frame-src 'none'"
  );
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(self), payment=(), usb=()'
  );
  next();
});

const BLOCKED_STATIC_PATHS = new Set([
  '/server.js',
  '/package.json',
  '/package-lock.json',
  '/bun.lock',
  '/bun.lockb',
  '/vercel.json',
  '/readme.md',
  '/handoff.md',
]);

app.use((req, res, next) => {
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(req.path || '/');
  } catch {
    return res.status(400).send('Bad request');
  }
  const normalized = path.posix.normalize(decodedPath).replace(/\/+$/, '').toLowerCase() || '/';
  if (
    BLOCKED_STATIC_PATHS.has(normalized) ||
    normalized.startsWith('/node_modules/') ||
    normalized === '/node_modules' ||
    normalized.startsWith('/scripts/') ||
    normalized === '/scripts' ||
    normalized.startsWith('/dist/') ||
    normalized === '/dist' ||
    normalized.startsWith('/public/') ||
    normalized === '/public' ||
    normalized.includes('/.')
  ) {
    return res.status(404).send('Not found');
  }
  return next();
});

app.use(
  '/assets/vendor/leaflet',
  express.static(path.join(__dirname, 'node_modules/leaflet/dist'))
);

app.use(
  express.static(__dirname, {
    extensions: ['html'],
    dotfiles: 'ignore',
  })
);

app.use((req, res, next) => {
  if (req.method === 'GET' || req.method === 'HEAD') {
    return res.sendFile(path.join(__dirname, 'index.html'));
  }
  return next();
});

app.listen(PORT, HOST, () => {
  console.log(`Server listening on http://${HOST}:${PORT}`);
});
