import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const outDir = path.join(rootDir, 'dist');

const PUBLIC_ROOT_FILES = [
  'index.html',
  'about.html',
  'plans.html',
  'services.html',
  'branches.html',
  'careers.html',
  'contact.html',
  'robots.txt',
  'sitemap.xml',
];

const LEAFLET_RUNTIME_FILES = ['leaflet.css', 'leaflet.js'];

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

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

for (const fileName of PUBLIC_ROOT_FILES) {
  const srcPath = path.join(rootDir, fileName);
  if (!fs.existsSync(srcPath)) {
    throw new Error(`Missing required public file: ${fileName}`);
  }
  fs.copyFileSync(srcPath, path.join(outDir, fileName));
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

console.log('Static production bundle generated in dist/');
