// The "Systems" section on work.html: an anonymised architecture drawing of a real engagement, plus three flows.
// Imported by scripts/build-work.mjs. Edit NODES / WIRES / FLOWS here; the SVG and HTML are generated from them.
// No client names, domains or vendor-specific CRM names: the client's domain is always "yourdomain.com".
// systems.js animates it (packets along the wires, steps lighting up); without JS it is a static drawing.

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ---- drawing: 1180 × 540 units, four columns and a pipeline lane ----
const A = { x: 20, w: 170 }, B = { x: 255, w: 200 }, C = { x: 520, w: 220 }, D = { x: 850, w: 310 };
const H = 56;
const node = (col, y, title, sub, extra = {}) => ({ x: col.x, w: col.w, y, h: H, title, sub, ...extra });

const NODES = [
  node(A, 40, 'Visitors', 'yourdomain.com'),
  node(A, 130, 'Search + AI crawlers', 'Google, Bing, AI apps'),
  node(A, 220, 'Customers', 'portal.yourdomain.com'),
  node(A, 310, 'Your team', 'admin portal'),
  { x: B.x, w: B.w, y: 40, h: 326, edge: true, title: 'Cloudflare edge',
    lines: ['DNS for yourdomain.com', 'TLS certificates', 'Firewall + bot check', 'Global cache', 'Runs the apps worldwide'] },
  node(C, 40, 'Website', 'server-rendered, 188 pages'),
  node(C, 130, 'Lead API', 'validate · save · route'),
  node(C, 220, 'Customer portal', 'estimates, e-sign, projects', { tag: 'Pilot' }),
  node(C, 310, 'Admin portal', 'leads, pages, changes'),
  node(D, 40, 'Analytics · ads · call tracking', 'tags, plus call-number swap'),
  node(D, 110, 'Database', 'leads and accounts: saved first'),
  node(D, 180, 'Email', 'every lead to the team, instantly'),
  node(D, 250, 'Your CRM', 'any CRM, through an adapter'),
  node(D, 320, 'Team chat alerts', 'if a hand-off ever fails'),
];

// The change pipeline, left to right, then up to the edge.
const PIPE = [
  ['Request', 'chat, email or portal'],
  ['AI drafts it', 'from the playbooks'],
  ['Automatic checks', 'content, links, build'],
  ['Preview', 'a private copy'],
  ['A person approves', 'nothing ships alone'],
  ['Deploy', 'edge, with rollback'],
];
const PIPE_Y = 450, PIPE_W = 172, PIPE_STEP = 193.6;
PIPE.forEach(([t, s], i) => NODES.push({ x: 20 + i * PIPE_STEP, w: PIPE_W, y: PIPE_Y, h: H, title: t, sub: s, pipe: true }));

// Wires. dur = seconds for one packet to travel it; delay staggers them; alt = the failure-only path.
const WIRES = [
  { d: 'M190,68 H520', dur: 2.2, delay: 0 },                     // visitors → edge → website
  { d: 'M190,158 H340 V68 H520', dur: 2.6, delay: 1.1 },          // crawlers → edge → website
  { d: 'M190,248 H520', dur: 2.4, delay: .6 },                    // customers → edge → customer portal
  { d: 'M190,338 H520', dur: 2.5, delay: 1.7 },                   // team → edge → admin portal
  { d: 'M630,96 V130', dur: .7, delay: 2.2 },                     // website form → lead API
  { d: 'M740,68 H850', dur: 1.1, delay: .4 },                     // website → analytics
  { d: 'M740,158 H800 V138 H850', dur: 1.2, delay: 2.9 },         // lead API → database
  { d: 'M740,158 H800 V208 H850', dur: 1.3, delay: 3.4 },         // lead API → email
  { d: 'M740,158 H800 V278 H850', dur: 1.4, delay: 3.9 },         // lead API → CRM
  { d: 'M740,158 H800 V348 H850', dur: 1.5, delay: 6, alt: true },// lead API → alerts (only on failure)
  { d: 'M740,248 H800 V138 H850', dur: 1.4, delay: 1.5 },         // customer portal → database
  { d: 'M740,338 H800 V138 H850', dur: 1.5, delay: 4.6 },         // admin portal → database
  ...PIPE.slice(0, -1).map((_, i) => ({ d: `M${20 + i * PIPE_STEP + PIPE_W},478 H${20 + (i + 1) * PIPE_STEP}`, quiet: true })),
  { d: `M${20 + 5 * PIPE_STEP + PIPE_W / 2},${PIPE_Y} V410 H355 V366`, dur: 2, quiet: true },   // deploy → edge
];
// One packet rides the whole pipeline, hidden inside each box, and comes up into the edge.
const PIPE_RUN = { d: `M100,478 H${20 + 5 * PIPE_STEP + PIPE_W / 2} V410 H355 V366`, dur: 7, delay: .8 };

const LANES = [[A.x, 'Who'], [B.x, 'Edge'], [C.x, 'Apps'], [D.x, 'Data and services']];

function svgNode(n) {
  const cls = `sys-node${n.edge ? ' sys-node--edge' : ''}${n.pipe ? ' sys-node--pipe' : ''}`;
  const head = `<rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}"/>`;
  if (n.edge) {
    const body = n.lines.map((l, i) => `<text class="sys-sub" x="${n.x + 16}" y="${n.y + 70 + i * 26}">${esc(l)}</text>`).join('');
    return `<g class="${cls}">${head}<text class="sys-title" x="${n.x + 16}" y="${n.y + 30}">${esc(n.title)}</text>`
      + `<line class="sys-rule" x1="${n.x + 16}" x2="${n.x + n.w - 16}" y1="${n.y + 44}" y2="${n.y + 44}"/>${body}</g>`;
  }
  const tag = n.tag ? `<text class="sys-tag" x="${n.x + n.w - 10}" y="${n.y + 18}" text-anchor="end">${esc(n.tag)}</text>` : '';
  return `<g class="${cls}">${head}${tag}<text class="sys-title" x="${n.x + 12}" y="${n.y + 24}">${esc(n.title)}</text>`
    + `<text class="sys-sub" x="${n.x + 12}" y="${n.y + 43}">${esc(n.sub)}</text></g>`;
}

const wire = w => `<path class="wire${w.alt ? ' wire--alt' : ''}" d="${w.d}" pathLength="1"${w.quiet ? '' : ` data-flow data-dur="${w.dur}" data-delay="${w.delay}"`} marker-end="url(#sys-arrow)"/>`;

const svg = `<svg class="sys-diagram" viewBox="0 0 1180 540" role="img" aria-labelledby="sys-svg-title sys-svg-desc">
          <title id="sys-svg-title">System architecture: a website, two portals and their services behind one edge</title>
          <desc id="sys-svg-desc">Visitors, search and AI crawlers, customers and the business’s own team all reach yourdomain.com through the Cloudflare edge, which handles DNS, certificates, the firewall, bot checks and caching, and runs the apps. The apps are the website, a lead API, a customer portal and an admin portal. Leads are saved to the database first, then emailed to the team and sent to the business’s CRM through an adapter; if a hand-off fails, the team gets a chat alert. The website also feeds analytics, ads and call tracking. Below, the change pipeline: a request is drafted by AI following the site’s playbooks, checked automatically, previewed, approved by a person, and deployed to the edge with rollback.</desc>
          <defs><marker id="sys-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 Z"/></marker></defs>
          <g class="sys-lanes" aria-hidden="true">${LANES.map(([x, t]) => `<text x="${x}" y="24">${esc(t.toUpperCase())}</text>`).join('')}
            <text x="20" y="432">CHANGE PIPELINE · AI PROPOSES, CHECKS VERIFY, A PERSON APPROVES</text>
            <line x1="20" x2="1160" y1="400" y2="400"/></g>
          <g class="sys-wires" aria-hidden="true">${WIRES.map(wire).join('')}<path class="wire wire--run" d="${PIPE_RUN.d}" pathLength="1" data-flow data-dur="${PIPE_RUN.dur}" data-delay="${PIPE_RUN.delay}"/></g>
          <g class="sys-packets" aria-hidden="true"></g>
          <g class="sys-nodes" aria-hidden="true">${NODES.map(svgNode).join('')}</g>
        </svg>`;

// ---- the three flows, as ordered steps (also the text version of the drawing) ----
const FLOWS = [
  { title: 'A lead, from form to CRM', status: 'Live', steps: [
    ['Form sent', 'from any of 188 pages'],
    ['Bot check', 'invisible to real people'],
    ['Validated', 'fields checked, phone normalised'],
    ['Saved first', 'the database is the source of truth'],
    ['Team emailed', 'with one-click call and reply'],
    ['Sent to the CRM', 'through a swappable adapter'],
    ['Alert on failure', 'nothing is lost quietly'],
  ] },
  { title: 'Customer portal', status: 'Pilot', steps: [
    ['Get started', 'a short guided wizard'],
    ['Estimator', 'renders the finished house'],
    ['Estimate', 'reviewed by the team'],
    ['E-signature', 'through a signing provider'],
    ['Project hub', 'documents, messages, schedule'],
    ['Payments', 'online, when the business is ready'],
  ] },
  { title: 'Admin portal', status: 'Live · AI changes in pilot', steps: [
    ['One sign-in', 'for the business’s team'],
    ['Leads inbox', 'with each lead’s CRM status'],
    ['Site map', 'every page, published or draft'],
    ['Ask for a change', 'AI drafts it from the playbooks'],
    ['Review the preview', 'see it before anyone else'],
    ['Publish', 'a person presses the button'],
  ] },
];

const flow = f => `<article class="sys-flow">
          <header><h3>${esc(f.title)}</h3><span class="note">${esc(f.status)}</span></header>
          <ol>${f.steps.map(([t, s]) => `<li><strong>${esc(t)}</strong><span>${esc(s)}</span></li>`).join('')}</ol>
        </article>`;

const STATS = [['188', 'pages migrated'], ['45', 'service areas'], ['15+', 'services connected'], ['< 30', 'days to rebuild']];

export const systemsSection = `<section class="sect sys" id="systems" aria-labelledby="systems-title">
    <div class="wrap">
      <header class="wk-head sect-aside">
        <h2 id="systems-title">Systems we’ve connected</h2>
        <p class="sect-lede">One recent engagement: a regional remodeling company moved off a vendor’s platform onto systems it owns, rebuilt in under 30 days. The name is removed; the architecture is real.</p>
      </header>
      <dl class="sys-stats">
        ${STATS.map(([n, l]) => `<div><dt class="num">${esc(n)}</dt><dd>${esc(l)}</dd></div>`).join('\n        ')}
      </dl>
      <figure class="sys-fig">
        <div class="sys-scroll" tabindex="0" aria-label="Architecture drawing. On small screens it scrolls sideways.">
        ${svg}
        </div>
        <figcaption><span class="note">Fig. 1 · Architecture</span>The client’s domain sits behind one edge network. Every lead is saved before anything else happens, and every change to the site is drafted, checked and previewed before a person approves it.</figcaption>
      </figure>
      <div class="sys-compare">
        <div><h3>Before</h3><ul>
          <li>A site rented on a vendor’s platform, impossible to take elsewhere.</li>
          <li>Leads routed on the vendor’s servers, out of sight.</li>
          <li>No bot check on forms; no local-business data for search.</li>
        </ul></div>
        <div><h3>After</h3><ul>
          <li>Code, accounts and data in the business’s own name.</li>
          <li>Every lead saved, emailed and sent to the CRM, with an alert if a hand-off fails.</li>
          <li>Bot checks on every form; structured data for search and AI assistants.</li>
          <li>Changes drafted by AI from written playbooks, checked automatically, approved by a person.</li>
        </ul></div>
      </div>
      <div class="sys-flows">
        ${FLOWS.map(flow).join('\n        ')}
      </div>
    </div>
  </section>`;
