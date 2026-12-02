// Work previews and the partners strip, for design 1 (site/).
//   node scripts/build-work.mjs          writes site/work.html and the marked block in site/index.html
//   node scripts/build-work.mjs --check  fails if either is out of date
// Edit PROJECTS / PARTNERS below, not the generated HTML. Images live in site/assets/work/:
//   work-<id>.webp  a 1200x750 screenshot of the live home page (16:10, top of the page)
//   logo-<id>.webp  a 480x200 logo tile (logo centred on its own brand background)
// A project with no image is left out (and reported), so a pending one can sit here without showing a blank card.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const check = process.argv.includes('--check');

const PROJECTS = [
  { id: 'alco', group: 'sites', featured: true, name: 'Alco Products', kind: 'Platform migration',
    where: 'Exterior remodeling · DC, Maryland and Virginia',
    blurb: 'A family-owned remodeler since 1956, moving off a vendor-controlled platform onto a site it owns: every service and city page rebuilt, lead routing included.',
    url: 'https://alcoproductsinc.io/', host: 'alcoproductsinc.io' },
  { id: 'taylormade', group: 'sites', featured: true, name: 'Taylor Made Estimates', kind: 'New website',
    where: 'Xactimate estimating · Restoration and insurance',
    blurb: 'A lead-generating site for a certified Xactimate estimator serving restoration contractors and insurance carriers.',
    url: 'https://www.taylormadeestimates.com/', host: 'taylormadeestimates.com' },
  { id: 'ggtrading', group: 'sites', featured: true, name: 'GG Trading', kind: 'Website and member platform',
    where: 'Futures trading community',
    blurb: 'A trading community site with a live market ticker, published results, and member accounts on the way.',
    url: 'https://ggtrading.io/', host: 'ggtrading.io' },
  { id: 'daiquiri', group: 'sites', name: 'Sip Society + Daiquiri Depot', kind: 'New website',
    where: 'Drinks and pickup · New Braunfels, Texas',
    blurb: 'Two locations, one menu and online pickup ordering, on a site the owners control.',
    url: 'https://daiquiri-depot.vercel.app/', host: 'daiquiri-depot.vercel.app', image: 'assets/daiquiri-depot-card.jpg' },
  { id: 'kevin', group: 'sites', name: 'Kevin Van Flandern', kind: 'Executive portfolio',
    where: 'Founder’s site',
    blurb: 'The founder’s own site: background, Microsoft and Azure leadership, patents and how to get in touch.',
    url: 'https://kevinvanflandern.com/', host: 'kevinvanflandern.com' },
  { id: 'cookiechain', group: 'sites', name: 'Cookie Chain', kind: 'Blockchain community site',
    where: 'Community-run SVM Layer 1',
    blurb: 'The home of a community-operated Layer 1 blockchain: network details, tooling and community links.',
    url: 'https://cookiechain.io/', host: 'cookiechain.io' },
  { id: 'montecarlo', group: 'games', name: 'Monte Carlo Valet', kind: 'Browser game',
    where: '8-bit valet-stand management',
    blurb: 'Run the valet stand at a Monte Carlo casino: careers, hotels and boss nights. Plain JavaScript and Canvas, installable and playable offline.',
    url: 'https://www.montecarlovalet.com/', host: 'montecarlovalet.com' },
];

// The scrolling strip. Order is the scroll order.
const PARTNERS = ['alco', 'taylormade', 'ggtrading', 'daiquiri', 'montecarlo'];

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const img = p => p.image || `assets/work/work-${p.id}.webp`;
const has = p => existsSync(`site/${img(p)}`);
const ready = PROJECTS.filter(p => { if (has(p)) return true; if (!check) console.log(`skipped ${p.name}: no ${img(p)} yet`); return false; });

const card = p => `<a class="wk-card" href="${esc(p.url)}" target="_blank" rel="noopener">
          <span class="wk-bar" aria-hidden="true"><span>${esc(p.host)}</span></span>
          <span class="wk-shot"><img src="${img(p)}" alt="" width="1200" height="750" loading="lazy" decoding="async"></span>
          <span class="wk-meta"><span class="note">${esc(p.kind)}</span><strong>${esc(p.name)}</strong><p>${esc(p.where)}. ${esc(p.blurb)}</p><span class="wk-go">Visit ${esc(p.host)} ↗<span class="vh"> (opens in a new tab)</span></span></span>
        </a>`;

const tiles = hidden => PARTNERS.map(id => PROJECTS.find(p => p.id === id))
  .filter(p => existsSync(`site/assets/work/logo-${p.id}.webp`))
  .map(p => `<li><a class="logo-tile" href="${esc(p.url)}" target="_blank" rel="noopener"${hidden ? ' tabindex="-1"' : ''}><img src="assets/work/logo-${p.id}.webp" alt="${hidden ? '' : esc(p.name)}" width="480" height="200" loading="lazy" decoding="async"></a></li>`)
  .join('\n        ');

const partners = (titleId) => `<section class="partners" aria-labelledby="${titleId}">
    <div class="wrap partners-head">
      <span class="note">Clients and projects</span>
      <h2 id="${titleId}">Built for businesses that wanted to own it.</h2>
    </div>
    <div class="marquee">
      <ul class="marquee-track">
        ${tiles(false)}
      </ul>
      <ul class="marquee-track" aria-hidden="true">
        ${tiles(true)}
      </ul>
    </div>
  </section>`;

// ---- home page block ----
const featured = ready.filter(p => p.featured);
const home = `<!-- work:start (generated by scripts/build-work.mjs; edit the script, not this block) -->
  <section class="sect" id="recent-work" aria-labelledby="recent-work-title">
    <div class="wrap sect-grid">
      <div class="sect-aside">
        <h2 id="recent-work-title">Recent work</h2>
        <p class="sect-lede">Live sites, running now. Each one is owned by the client: code, accounts and documentation.</p>
        <p><a class="textlink" href="work.html">See all the work <svg viewBox="0 0 26 12" aria-hidden="true" focusable="false"><path d="M0 6h24M18.8.8 24.8 6 18.8 11.2"/></svg></a></p>
      </div>
      <div class="wk-grid wk-grid--feature">
        ${featured.map(p => card(p)).join('\n        ')}
      </div>
    </div>
  </section>
  ${partners('partners-title')}
  <!-- work:end -->`;

const indexPath = 'site/index.html';
let index = readFileSync(indexPath, 'utf8');
if (!index.includes('<link rel="stylesheet" href="work.css">')) index = index.replace('<link rel="stylesheet" href="services.css">', '<link rel="stylesheet" href="services.css">\n<link rel="stylesheet" href="work.css">');
index = /<!-- work:start[\s\S]*?<!-- work:end -->/.test(index)
  ? index.replace(/<!-- work:start[\s\S]*?<!-- work:end -->/, home)
  : index.replace('<section class="sect" aria-labelledby="always-title">', `${home}\n<section class="sect" aria-labelledby="always-title">`);

// ---- work.html, built on about.html's head, header and footer ----
const section = (id, title, lede, list) => list.length ? `<section class="sect" id="${id}" aria-labelledby="${id}-title">
    <div class="wrap">
      <header class="wk-head sect-aside">
        <h2 id="${id}-title">${title}</h2>
        <p class="sect-lede">${lede}</p>
      </header>
      <div class="wk-grid">
        ${list.map(p => card(p)).join('\n        ')}
      </div>
    </div>
  </section>` : '';

const main = `<main id="main" tabindex="-1">
  <section class="page-head" aria-labelledby="page-title">
    <div class="wrap">
      <span class="note">Appendix A · Work</span>
      <h1 class="page-title" id="page-title">Sites we’ve built, running now.</h1>
      <p class="page-lede">Every preview below is a live site. Open any of them: the client owns the code, the accounts and the documentation behind it.</p>
    </div>
  </section>

  ${section('sites', 'Websites', 'Rebuilds, migrations and new builds, for clients and for our own projects.', ready.filter(p => p.group === 'sites'))}

  ${partners('work-partners-title')}

  ${section('games', 'Games', 'Built the same way: plain web technology, no platform lock-in, playable in any browser.', ready.filter(p => p.group === 'games'))}

  <section class="closing" aria-labelledby="closing-title">
    <div class="wrap closing-grid">
      <div>
        <h2 id="closing-title">Want yours on this page?</h2>
        <p>Start with a free 30‑minute conversation: what’s broken, what it’s costing, and whether this is the right firm for it.</p>
      </div>
      <div><a class="cta" href="contact.html">Book the conversation
        <svg class="arrow" viewBox="0 0 18 12" aria-hidden="true" focusable="false"><path d="M0 6h15" stroke="currentColor" stroke-width="1.5"/><path d="M11.5 .6 17.6 6 11.5 11.4Z" fill="currentColor"/></svg></a></div>
    </div>
  </section>
</main>`;

const desc = 'Live sites and games built by VFTech: Alco Products, Taylor Made Estimates, GG Trading, Sip Society + Daiquiri Depot and more. Every client owns what we built.';
let work = readFileSync('site/about.html', 'utf8');
work = work.replace(/<main\b[\s\S]*?<\/main>/, main)
  .replace(/<style>[\s\S]*?<\/style>/, '<style>\n/* work.html only (Appendix A). */\n.wk-head.sect-aside{position:static;margin-bottom:var(--s5)}\n</style>')
  .replaceAll('About · VFTech', 'Work · VFTech')
  .replace(/(<meta (?:name="description"|property="og:description"|name="twitter:description") content=")[^"]*(")/g, `$1${esc(desc)}$2`)
  .replaceAll('/about.html', '/work.html')
  .replaceAll(' aria-current="page"', '')
  .replaceAll('<a href="work.html">', '<a href="work.html" aria-current="page">');
if (!work.includes('work.css')) work = work.replace('</head>', '<link rel="stylesheet" href="work.css">\n</head>');

function save(path, value) {
  if (check) { if (readFileSync(path, 'utf8') !== value) { console.error(`Generated file is stale: ${path}. Run node scripts/build-work.mjs`); process.exit(1); } }
  else writeFileSync(path, value);
}
save('site/work.html', work);

// work.json: the same project list for other sites (kevinvanflandern.com's "Shipping now" panel reads it).
const feed = PROJECTS.map(({ id, group, featured, name, kind, where, blurb, url, host }) =>
  ({ id, group, featured: !!featured, name, kind, where, blurb, url, host }));
save('site/work.json', JSON.stringify({ projects: feed }, null, 2) + '\n');
save(indexPath, index);
console.log(check ? 'Work page, home block and work.json are current.' : `Wrote site/work.html, work.json and the home block (${ready.length} projects).`);
