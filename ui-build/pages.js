// Builds the text pages (About, Contact, DMCA, Privacy, Terms) from ../pages/*.html.
// Head, header, footer and back-to-top button are taken from site/index.html, so these pages always
// look like the homepage. Each page file starts with a JSON comment: title, description, badge, heading, lead.
// With "tool": true the page also gets the homepage's downloader box and script, and "faq" ([question, answer]
// pairs) becomes both the visible FAQ and its schema.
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
  // A tool page has its own downloader box, but its "Downloader" menu link still means the homepage
  const toTool = (html) => html.replace(/href="#downloader"([^>]*>Downloader<)/g, 'href="/"$1').replace(/href="#(?!downloader")([\w-]+)"/g, 'href="/#$1"');
  const swap = (html, re, to) => {
    if (!re.test(html)) throw new Error(`index.html: ${re} not found`);
    return html.replace(re, () => to);
  };
  const icon = cut('<!-- Site icons -->', '<!-- /Site icons -->');
  const styles = cut('<!-- Apply saved/system dark mode', '</head>');
  const header = cut('<body', '</header>');
  const foot = cut('<!-- Footer -->', '</footer>');
  const downloader = cut('<section id="downloader"', '</section>');
  const preview = cut('<!-- Interactive In-Page Document Preview Modal -->', '</main>').replace(/<\/main>$/, '');
  const toolScript = cut('<!-- Interactive Scripts -->', '</script>');
  const icons = cut('<script src="/assets/icons.js', '</script>');
  const backToTop = cut('<!-- Back to top:', '</body>');

  const textMain = (p, heading, body) => `    <main class="flex-1">
        <section class="pt-12 pb-20 md:pt-16 md:pb-28">
            <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                <div class="text-center">
                    <div class="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-100/80 dark:bg-brand-950/70 border border-brand-200 dark:border-brand-800/60 text-brand-700 dark:text-brand-300 text-xs font-semibold uppercase tracking-wider mb-6 animate-fade-in">
                        <span>${p.badge}</span>
                    </div>
                    <h1 class="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.15] mb-5">${heading}</h1>
                    <p class="text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto mb-10 leading-relaxed">${p.lead}</p>
                </div>
                <div class="page-body bg-white dark:bg-slate-900 rounded-2xl shadow-xl shadow-slate-200/60 dark:shadow-black/50 border border-slate-200/90 dark:border-slate-800 p-5 sm:p-10">
${body}
                </div>
            </div>
        </section>
    </main>`;

  const faqItem = ([q, a]) => `
                    <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
                        <button class="faq-btn w-full px-6 py-4 text-left flex items-center justify-between font-semibold text-slate-900 dark:text-white focus:outline-none">
                            <span>${q}</span>
                            <i data-lucide="chevron-down" class="w-5 h-5 text-slate-500 dark:text-slate-400 transition-transform duration-200 flex-shrink-0"></i>
                        </button>
                        <div class="faq-content hidden px-6 pb-4 text-sm text-slate-600 dark:text-slate-400 leading-relaxed border-t border-slate-100 dark:border-slate-800/60 pt-3">${a}</div>
                    </div>`;

  // The homepage's downloader box under this page's own heading, then the page text and its FAQ
  const toolMain = (p, heading, body) => {
    let box = swap(downloader, /(?<=animate-ping"><\/span>\s*<span>)[^<]*/, p.badge);
    box = swap(box, /(?<=<h1[^>]*>)[\s\S]*?(?=<\/h1>)/, heading);
    box = swap(box, /(?<=<\/h1>[\s\S]*?<p[^>]*>)[\s\S]*?(?=<\/p>)/, p.lead);
    return `    <main class="flex-1">
        ${box}

        <section class="py-16 bg-slate-100/60 dark:bg-slate-900/40 border-y border-slate-200/80 dark:border-slate-800/80">
            <div class="page-body max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
${body}
            </div>
        </section>

        <section id="faq" class="py-16">
            <div class="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
                <h2 class="text-3xl font-extrabold text-slate-900 dark:text-white text-center mb-10">${p.title.split(' - ')[0]}: questions and answers</h2>
                <div class="space-y-4">${p.faq.map(faqItem).join('')}
                </div>
            </div>
        </section>

        ${preview}
    </main>`;
  };

  const out = {};
  for (const name of fs.readdirSync(pagesDir).filter((f) => f.endsWith('.html'))) {
    const text = fs.readFileSync(path.join(pagesDir, name), 'utf8');
    const m = text.match(/^\s*<!--(\{[\s\S]*?\})-->/);
    if (!m) throw new Error(`pages/${name}: settings comment missing`);
    const p = JSON.parse(m[1]);
    const body = text.slice(m[0].length).trim();
    const slug = name.replace(/\.html$/, '');
    const url = `__SITE_URL__/${slug}`;
    const crumb = p.title.split(p.tool ? ' - ' : ' | ')[0];
    const links = (html) => (p.tool ? toTool : toHome)(html).split(`href="/${slug}"`).join(`href="/${slug}" aria-current="page"`);
    const heading = p.heading.replace(/\*(.+?)\*/, '<span class="bg-gradient-to-r from-brand-600 via-indigo-600 to-purple-600 bg-clip-text text-transparent">$1</span>');
    const main = p.tool ? toolMain(p, heading, body) : textMain(p, heading, body);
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
        ...(p.faq ? [{
          '@type': 'FAQPage',
          '@id': `${url}#faq`,
          mainEntity: p.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
        }] : []),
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
${links(header)}

${main}

    ${links(foot)}

    ${icons}
    ${p.tool ? toolScript : SCRIPT}
    ${backToTop}
</html>
`;
  }
  return out;
}

module.exports = { buildPages };
