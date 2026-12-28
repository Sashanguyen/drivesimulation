// Drive with AI Coach – static page builder for SEO.
// Writes dist/ with one pre-rendered HTML file per page per language:
//   /en/  /en/journey/  /en/settings/  /en/about/  /en/privacy/   (same for vi, fr, de)
// Each file has its own <title>, description, canonical, hreflang alternates, social tags and JSON-LD,
// and the page text already filled in for its language so search engines can read it.
// Run:  node build.js            (set DC.SITE_URL in tutor-rules.js first for absolute URLs + sitemap.xml)
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const SRC = __dirname, OUT = path.join(__dirname, 'dist');
global.window = {};
new Function('window', fs.readFileSync(path.join(SRC, 'tutor-rules.js'), 'utf8').replace('window.DC = {};', 'window.DC = {};var DC=window.DC;'))(global.window);
const DC = global.window.DC, S = DC.S, SITE = (DC.SITE_URL || '').replace(/\/$/, '');
const LANGS = ['en', 'vi', 'fr', 'de'], LOCALE = ['en_GB', 'vi_VN', 'fr_FR', 'de_DE'];
const PAGES = [['home', 'drive', ''], ['journey', 'journey', 'journey/'], ['settings', 'settings', 'settings/'], ['about', 'about', 'about/'], ['privacy', 'privacy', 'privacy/']];
const tpl = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8');
// Browsers keep scripts for hours, so each script URL carries a hash of its contents: a new release is picked up at once.
const ver = f => crypto.createHash('sha256').update(fs.readFileSync(path.join(SRC, f))).digest('hex').slice(0, 10);
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const txt = (k, li) => { const v = S[k]; if (!v) return null; return Array.isArray(v[0]) ? v[0][li] : v[li]; };

function build(li, page, root, isRootIndex) {
  const [seoKey, tab, slug] = page, lang = LANGS[li], seo = DC.SEO[seoKey];
  const url = (l, sl) => SITE ? `${SITE}/${l}/${sl}` : `${root}${l}/${sl}`;
  let h = tpl;
  h = h.replace(/<html [^>]*>/, `<html lang="${lang}" data-theme="dark" data-page="${seoKey}" data-root="${root}"${isRootIndex ? '' : ` data-lang="${lang}"`}>`);
  h = h.replace(/<title>.*?<\/title>/, `<title>${esc(seo.t[li])}</title>`);
  h = h.replace(/<meta name="description" content="[^"]*">/, () => {
    const alt = LANGS.map(l => `<link rel="alternate" hreflang="${l}" href="${url(l, slug)}">`).join('\n') + `\n<link rel="alternate" hreflang="x-default" href="${url('en', slug)}">`;
    const ld = seoKey === 'home'
      ? { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Drive with AI Coach', url: url(lang, slug), inLanguage: lang, applicationCategory: 'EducationalApplication', operatingSystem: 'Web', description: seo.d[li], offers: { '@type': 'Offer', price: '0', priceCurrency: 'GBP' }, creator: [{ '@type': 'Organization', name: 'Ezy House', url: 'https://ezyhouse.co/' }, { '@type': 'Person', name: 'Sasha Nguyen', url: 'https://sashanguyen.com/' }] }
      : { '@context': 'https://schema.org', '@type': seoKey === 'about' ? 'AboutPage' : 'WebPage', name: seo.t[li], url: url(lang, slug), inLanguage: lang, description: seo.d[li], isPartOf: { '@type': 'WebSite', name: 'Drive with AI Coach', url: url(lang, '') } };
    return `<meta name="description" content="${esc(seo.d[li])}">
<link rel="canonical" href="${url(lang, slug)}">
${alt}
<meta property="og:type" content="website">
<meta property="og:site_name" content="Drive with AI Coach">
<meta property="og:title" content="${esc(seo.t[li])}">
<meta property="og:description" content="${esc(seo.d[li])}">
<meta property="og:url" content="${url(lang, slug)}">
<meta property="og:locale" content="${LOCALE[li]}">
${LANGS.filter(l => l !== lang).map((l, i) => `<meta property="og:locale:alternate" content="${LOCALE[LANGS.indexOf(l)]}">`).join('\n')}
<meta name="twitter:card" content="summary">
<meta name="twitter:title" content="${esc(seo.t[li])}">
<meta name="twitter:description" content="${esc(seo.d[li])}">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`;
  });
  // pre-render the page text for this language
  h = h.replace(/(<(\w+)\b[^>]*\sdata-k="(\w+)"[^>]*>)([^<]*)(<\/\2>)/g, (m, open, tag, k, inner, close) => { const v = txt(k, li); return v == null ? m : open + esc(v) + close; });
  h = h.replace(/(<p class="say" id="helloTxt">)(<\/p>)/, `$1${esc(txt('hello', li).replace('{n}', 'Sam'))}$2`);
  // show this page's section, hide the others
  h = h.replace(/<section id="p-(\w+)"( hidden)?>/g, (m, id) => `<section id="p-${id}"${id === tab ? '' : ' hidden'}>`);
  h = h.replace(/(<button role="tab" data-tab="(\w+)" aria-selected=")(true|false)/g, (m, a, t2) => a + (t2 === tab));
  h = h.replace(/(<button role="tab" class="gear" data-tab="settings" aria-selected=")(true|false)/, (m, a) => a + (tab === 'settings'));
  h = h.replace(`<option value="${li}">`, `<option value="${li}" selected>`);
  // asset and link paths
  for (const f of ['tutor-rules.js', 'coach3d.js', 'app.js']) h = h.replace(`src="${f}"`, `src="${root}${f}?v=${ver(f)}"`);
  h = h.replace('class="logo" id="logo" href="./"', `class="logo" id="logo" href="${root}${lang}/"`);
  h = h.replace(/href="(about|privacy)\/"/g, (m, p) => `href="${root}${lang}/${p}/"`);
  return h;
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const urls = [];
LANGS.forEach((lang, li) => PAGES.forEach(pg => {
  const dir = path.join(OUT, lang, pg[2]);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), build(li, pg, pg[2] ? '../../' : '../', false));
  urls.push([pg, lang]);
}));
fs.writeFileSync(path.join(OUT, 'index.html'), build(0, PAGES[0], './', true));
for (const f of ['app.js', 'coach3d.js', 'tutor-rules.js']) fs.copyFileSync(path.join(SRC, f), path.join(OUT, f));
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n${SITE ? `Sitemap: ${SITE}/sitemap.xml\n` : ''}`);
if (SITE) {
  const body = urls.map(([pg, lang]) => `  <url><loc>${SITE}/${lang}/${pg[2]}</loc>\n${LANGS.map(l => `    <xhtml:link rel="alternate" hreflang="${l}" href="${SITE}/${l}/${pg[2]}"/>`).join('\n')}\n  </url>`).join('\n');
  fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${body}\n</urlset>\n`);
}
console.log(`Built ${urls.length + 1} pages into dist/` + (SITE ? ' with sitemap.xml' : ' (set DC.SITE_URL for absolute URLs and sitemap.xml)'));
