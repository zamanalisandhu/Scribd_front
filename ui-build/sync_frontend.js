// Builds the deployable site: copies ../site into ../dist and fills in the addresses.
//   SITE_URL     public address of this frontend, e.g. https://scribedl.com (empty = relative links)
//   BACKEND_URL  address of the backend API, e.g. https://api.scribedl.com
//                (empty = same host, e.g. behind a reverse proxy that forwards /api)
const fs = require('fs');
const path = require('path');

const src = path.resolve(__dirname, '../site');
const dst = path.resolve(__dirname, '../dist');
// On Vercel, SITE_URL falls back to the project's production address.
const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '';
const siteUrl = (process.env.SITE_URL || vercelUrl).replace(/\/+$/, '');
const backendUrl = (process.env.BACKEND_URL || '').replace(/\/+$/, '');

fs.rmSync(dst, { recursive: true, force: true });
fs.cpSync(src, dst, { recursive: true });

for (const name of ['index.html', 'privacy.html', 'terms.html', 'robots.txt', 'sitemap.xml']) {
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
