# Scribd Downloader – Frontend

The website (static HTML/CSS/JS). It talks to the separate backend API (`Scribd-DL` repo).

```
site/       homepage, images, robots and sitemap (edit these)
pages/      text of About, Contact, DMCA, Privacy and Terms; they get the homepage's header and footer
ui-build/   build tools: Tailwind CSS, icon subset, asset hashing, dist builder, local server
dist/       generated, ready-to-host site (not committed)
```

## Build

```bash
cd ui-build
npm install
SITE_URL=https://yourdomain.com BACKEND_URL=https://api.yourdomain.com npm run build
```

- `SITE_URL`: public address of this site (canonical, Open Graph, sitemap links). Empty = relative links.
- `BACKEND_URL`: address of the backend API. Empty = same host. The live site uses `https://dl.scribesaver.com`,
  a custom domain on the Render service, so browsers show our own name for downloads.

`npm run build` rebuilds the CSS and icons, versions the assets and writes `dist/`.
To only refresh `dist/` after an address change: `npm run dist`.

## Run locally

Start the backend on `http://localhost:8080`, then:

```bash
cd ui-build
BACKEND_URL=http://localhost:8080 npm run dist
npm run serve        # http://localhost:5500
```

## Hosting

**Vercel:** import this repo; `vercel.json` already sets the build (`node ui-build/sync_frontend.js`,
output `dist`). In Project Settings > Environment Variables add `BACKEND_URL` (the backend API address)
and, once you have a domain, `SITE_URL`. Redeploy after changing them.

**Other static hosts** (GitHub Pages, Cloudflare Pages, cPanel): build `dist/` and upload its contents.
On the backend, set `FRONTEND_ORIGIN` to this site's address so the API accepts its requests.
