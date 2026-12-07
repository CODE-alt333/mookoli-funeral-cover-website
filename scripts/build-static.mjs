import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const outDir = path.join(rootDir, 'dist');

const PUBLIC_HTML_FILES = [
  'index.html',
  'about.html',
  'plans.html',
  'services.html',
  'branches.html',
  'careers.html',
  'contact.html',
];

const PUBLIC_OTHER_FILES = ['robots.txt', 'sitemap.xml'];
const LEAFLET_RUNTIME_FILES = ['leaflet.css', 'leaflet.js'];

function resolveSiteOrigin() {
  const candidates = [
    process.env.SITE_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : '',
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '',
  ];

  for (const candidate of candidates) {
    const raw = String(candidate || '').trim();
    if (!raw) continue;
    try {
      const parsed = new URL(raw.startsWith('http://') || raw.startsWith('https://') ? raw : `https://${raw}`);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.origin;
      }
    } catch {
      // Skip malformed URL candidates
    }
  }
  return '';
}

function resolveGoogleVerificationToken() {
  const raw = String(process.env.GOOGLE_SITE_VERIFICATION || '').trim();
  return /^[A-Za-z0-9_-]{10,128}$/.test(raw) ? raw : '';
}

function absolutizeHtmlSeo(html, siteOrigin, verificationToken) {
  let output = html;

  if (siteOrigin) {
    // Upgrade root-relative canonical and hreflang URLs
    output = output.replace(
      /(<link\s+rel="(?:canonical|alternate)"[^>]*?\shref=")(\/[^"]*?)(")/g,
      (_, prefix, relPath, suffix) => `${prefix}${siteOrigin}${relPath}${suffix}`
    );

    // Upgrade root-relative OpenGraph and Twitter URLs/images
    output = output.replace(
      /(<meta\s+(?:property="og:(?:url|image)"|name="twitter:image")\s+content=")(\/[^"]*?)(")/g,
      (_, prefix, relPath, suffix) => `${prefix}${siteOrigin}${relPath}${suffix}`
    );

    // Upgrade root-relative URLs inside JSON-LD blocks
    output = output.replace(
      /(<script\s+type="application\/ld\+json">)([\s\S]*?)(<\/script>)/g,
      (_, openTag, jsonBody, closeTag) => {
        const updatedJson = jsonBody.replace(
          /("(?:url|logo|image|item)"\s*:\s*")(\/[^"]*?)(")/g,
          (__, keyPrefix, relPath, quote) => `${keyPrefix}${siteOrigin}${relPath}${quote}`
        );
        return `${openTag}${updatedJson}${closeTag}`;
      }
    );
  }

  if (verificationToken && !output.includes('name="google-site-verification"')) {
    output = output.replace(
      '<meta name="robots"',
      `<meta name="google-site-verification" content="${verificationToken}">\n  <meta name="robots"`
    );
  }

  return output;
}

function buildSitemapXml(xml, siteOrigin) {
  const today = new Date().toISOString().slice(0, 10);
  let output = xml;

  if (siteOrigin) {
    output = output.replace(
      /<loc>(\/[^<]*)<\/loc>/g,
      (_, relPath) => `<loc>${siteOrigin}${relPath}</loc>\n    <lastmod>${today}</lastmod>`
    );
  }

  return output;
}

function buildRobotsTxt(txt, siteOrigin) {
  const trimmed = txt.trimEnd();
  if (!siteOrigin || /^Sitemap:/im.test(trimmed)) {
    return `${trimmed}\n`;
  }
  return `${trimmed}\n\nSitemap: ${siteOrigin}/sitemap.xml\n`;
}

function copyFilteredDir(srcDir, destDir) {
  fs.mkdirSync(destDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name.endsWith('.map')) {
      continue;
    }
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      copyFilteredDir(srcPath, destPath);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

const siteOrigin = resolveSiteOrigin();
const verificationToken = resolveGoogleVerificationToken();

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

for (const fileName of PUBLIC_HTML_FILES) {
  const srcPath = path.join(rootDir, fileName);
  if (!fs.existsSync(srcPath)) {
    throw new Error(`Missing required public file: ${fileName}`);
  }
  const html = fs.readFileSync(srcPath, 'utf8');
  fs.writeFileSync(
    path.join(outDir, fileName),
    absolutizeHtmlSeo(html, siteOrigin, verificationToken),
    'utf8'
  );
}

for (const fileName of PUBLIC_OTHER_FILES) {
  const srcPath = path.join(rootDir, fileName);
  if (!fs.existsSync(srcPath)) {
    throw new Error(`Missing required public file: ${fileName}`);
  }
  const raw = fs.readFileSync(srcPath, 'utf8');
  if (fileName === 'sitemap.xml') {
    fs.writeFileSync(path.join(outDir, fileName), buildSitemapXml(raw, siteOrigin), 'utf8');
  } else if (fileName === 'robots.txt') {
    fs.writeFileSync(path.join(outDir, fileName), buildRobotsTxt(raw, siteOrigin), 'utf8');
  } else {
    fs.writeFileSync(path.join(outDir, fileName), raw, 'utf8');
  }
}

copyFilteredDir(path.join(rootDir, 'assets'), path.join(outDir, 'assets'));

const leafletSrcDir = path.join(rootDir, 'node_modules', 'leaflet', 'dist');
const leafletDestDir = path.join(outDir, 'assets', 'vendor', 'leaflet');
fs.mkdirSync(leafletDestDir, { recursive: true });

for (const fileName of LEAFLET_RUNTIME_FILES) {
  const srcPath = path.join(leafletSrcDir, fileName);
  if (!fs.existsSync(srcPath)) {
    throw new Error(`Missing Leaflet runtime asset: ${fileName}`);
  }
  fs.copyFileSync(srcPath, path.join(leafletDestDir, fileName));
}

const leafletImagesSrc = path.join(leafletSrcDir, 'images');
if (fs.existsSync(leafletImagesSrc)) {
  copyFilteredDir(leafletImagesSrc, path.join(leafletDestDir, 'images'));
}

console.log(
  siteOrigin
    ? `Static production bundle generated in dist/ for ${siteOrigin}`
    : 'Static production bundle generated in dist/'
);
