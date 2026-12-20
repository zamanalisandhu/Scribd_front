// Builds the deployable site: copies ../site into ../dist and fills in the addresses.
//   SITE_URL     public address of this frontend, e.g. https://scribedl.com (empty = relative links)
//   BACKEND_URL  address of the backend API, e.g. https://api.scribedl.com
//                (empty = same host, e.g. behind a reverse proxy that forwards /api)
const fs = require('fs');
const path = require('path');
const { buildPages } = require('./pages');

const src = path.resolve(__dirname, '../site');
const dst = path.resolve(__dirname, '../dist');
// On Vercel, SITE_URL falls back to the project's production address.
const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '';
const siteUrl = (process.env.SITE_URL || vercelUrl).replace(/\/+$/, '');
const backendUrl = (process.env.BACKEND_URL || '').replace(/\/+$/, '');

fs.rmSync(dst, { recursive: true, force: true });
fs.cpSync(src, dst, { recursive: true });
for (const [name, html] of Object.entries(buildPages(fs.readFileSync(path.join(src, 'index.html'), 'utf8')))) {
  fs.writeFileSync(path.join(dst, name), html);
}

for (const name of fs.readdirSync(dst).filter((f) => /\.(html|txt|xml)$/.test(f))) {
  const file = path.join(dst, name);
  if (!fs.existsSync(file)) continue;
  let text = fs.readFileSync(file, 'utf8').split('__SITE_URL__').join(siteUrl);
  if (name === 'index.html') {
    text = text.replace("const BACKEND_URL = '';", `const BACKEND_URL = '${backendUrl}';`);
  }
  fs.writeFileSync(file, text);
}

console.log('dist built from', src);
console.log('  SITE_URL   =', siteUrl || '(not set: relative links)');
console.log('  BACKEND_URL=', backendUrl || '(not set: same host)');
