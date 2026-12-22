// Builds the text pages (About, Contact, DMCA, Privacy, Terms) from ../pages/*.html.
// Head, header, footer and back-to-top button are taken from site/index.html, so these pages always
// look like the homepage. Each page file starts with a JSON comment: title, description, badge, heading, lead.
const fs = require('fs');
const path = require('path');

const pagesDir = path.resolve(__dirname, '../pages');

const SCRIPT = `<script>
(function () {
    lucide.createIcons();
    var root = document.documentElement, menu = document.getElementById('mobileMenu');
    document.getElementById('themeToggleBtn').addEventListener('click', function () {
        var dark = root.classList.toggle('dark');
        try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch (e) {}
    });
    document.getElementById('mobileMenuBtn').addEventListener('click', function () { menu.classList.toggle('hidden'); });

    var form = document.querySelector('.page-body form');
    if (!form) return;
    var status = document.querySelector('.form-status'), button = form.querySelector('button');
    form.addEventListener('submit', function (e) {
        e.preventDefault();
        button.disabled = true;
        status.textContent = 'Sending...';
        fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } }).then(function (r) {
            if (!r.ok) { form.submit(); return; } // the form service shows its own check or error page
            form.hidden = true;
            status.textContent = 'Thank you. Your message has been sent.';
        }).catch(function () {
            status.textContent = 'The message could not be sent. Check your connection and try again.';
            button.disabled = false;
        });
    });
})();
</script>`;

function buildPages(index) {
  const cut = (from, to) => {
    const a = index.indexOf(from);
    const b = a < 0 ? -1 : index.indexOf(to, a);
    if (b < 0) throw new Error(`index.html: "${from}" ... "${to}" not found`);
    return index.slice(a, b + to.length);
  };
  // Section links on the homepage menu and footer must lead back to the homepage
  const toHome = (html) => html.replace(/href="#([\w-]+)"/g, 'href="/#$1"');
  const icon = cut('<!-- Site icons -->', '<!-- /Site icons -->');
  const styles = cut('<!-- Apply saved/system dark mode', '</head>');
  const top = toHome(cut('<body', '</header>'));
  const footer = toHome(cut('<!-- Footer -->', '</footer>'));
  const icons = cut('<script src="/assets/icons.js', '</script>');
  const backToTop = cut('<!-- Back to top:', '</body>');

  const out = {};
  for (const name of fs.readdirSync(pagesDir).filter((f) => f.endsWith('.html'))) {
    const text = fs.readFileSync(path.join(pagesDir, name), 'utf8');
    const m = text.match(/^\s*<!--(\{[\s\S]*?\})-->/);
    if (!m) throw new Error(`pages/${name}: settings comment missing`);
    const p = JSON.parse(m[1]);
    const body = text.slice(m[0].length).trim();
    const slug = name.replace(/\.html$/, '');
    const url = `__SITE_URL__/${slug}`;
    const crumb = p.title.split(' | ')[0];
    const schema = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': { about: 'AboutPage', contact: 'ContactPage' }[slug] || 'WebPage',
          '@id': `${url}#webpage`,
          url,
          name: crumb,
          description: p.description,
          inLanguage: 'en',
          isPartOf: { '@type': 'WebSite', '@id': '__SITE_URL__/#website', url: '__SITE_URL__/', name: 'ScribeSaver' },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: '__SITE_URL__/' },
            { '@type': 'ListItem', position: 2, name: crumb, item: url },
          ],
        },
      ],
    }, null, 2);
    out[name] = `<!DOCTYPE html>
<html lang="en" class="scroll-smooth">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${p.title}</title>
    <meta name="description" content="${p.description}">
    ${p.noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">
    <meta name="robots" content="index, follow, max-image-preview:large">`}
    <meta name="theme-color" content="#2563eb">
    ${icon}
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="ScribeSaver">
    <meta property="og:url" content="${url}">
    <meta property="og:title" content="${p.title}">
    <meta property="og:description" content="${p.description}">
    <meta property="og:locale" content="en_US">
    <meta property="og:image" content="__SITE_URL__/og-image.png">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="ScribeSaver - Free Scribd Downloader to PDF, Word and TXT">
    <meta name="twitter:card" content="summary_large_image">
    ${p.noindex ? '' : `<script type="application/ld+json">\n${schema}\n    </script>`}
    ${styles}
${top}

    <main class="flex-1">
        <section class="pt-12 pb-20 md:pt-16 md:pb-28">
            <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                <div class="text-center">
                    <div class="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-100/80 dark:bg-brand-950/70 border border-brand-200 dark:border-brand-800/60 text-brand-700 dark:text-brand-300 text-xs font-semibold uppercase tracking-wider mb-6 animate-fade-in">
                        <span>${p.badge}</span>
                    </div>
                    <h1 class="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.15] mb-5">${p.heading.replace(/\*(.+?)\*/, '<span class="bg-gradient-to-r from-brand-600 via-indigo-600 to-purple-600 bg-clip-text text-transparent">$1</span>')}</h1>
                    <p class="text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto mb-10 leading-relaxed">${p.lead}</p>
                </div>
                <div class="page-body bg-white dark:bg-slate-900 rounded-2xl shadow-xl shadow-slate-200/60 dark:shadow-black/50 border border-slate-200/90 dark:border-slate-800 p-5 sm:p-10">
${body}
                </div>
            </div>
        </section>
    </main>

    ${footer}

    ${icons}
    ${SCRIPT}
    ${backToTop}
</html>
`;
  }
  return out;
}

module.exports = { buildPages };
