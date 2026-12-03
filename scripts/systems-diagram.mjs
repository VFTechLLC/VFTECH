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
const PIPE_Y = 462, PIPE_W = 172, PIPE_STEP = 193.6;
PIPE.forEach(([t, s], i) => NODES.push({ x: +(20 + i * PIPE_STEP).toFixed(1), w: PIPE_W, y: PIPE_Y, h: H, title: t, sub: s, pipe: true, i }));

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
  ...PIPE.slice(0, -1).map((_, i) => ({ d: `M${20 + i * PIPE_STEP + PIPE_W},490 H${20 + (i + 1) * PIPE_STEP}`, quiet: true })),
  { d: `M${20 + 5 * PIPE_STEP + PIPE_W / 2},${PIPE_Y} V414 H355 V366`, dur: 2, quiet: true },   // deploy → edge
];
// One packet rides the whole pipeline, hidden inside each box, and comes up into the edge.
const PIPE_RUN = { d: `M100,490 H${20 + 5 * PIPE_STEP + PIPE_W / 2} V414 H355 V366`, dur: 7, delay: .8 };

const LANES = [[A.x, 'Who', A.w], [B.x, 'Edge', B.w], [C.x, 'Apps', C.w], [D.x, 'Data and services', D.w]];
const VB_H = 548;
// a dimension line with end ticks, like the rule under every section heading
const dim = (x, y, w) => `<path class="sys-dim" d="M${x},${y - 3.5} v7 M${x},${y} H${x + w} M${x + w},${y - 3.5} v7"/>`;

// A box with the site's 60° chamfer at the bottom-right (vertical cut c, horizontal run c·tan30).
function box(n) {
  const c = n.edge ? 21 : 10, run = +(c * 0.57735).toFixed(2), r = n.x + n.w, b = n.y + n.h;
  return `<path class="sys-box" d="M${n.x},${n.y} H${r} V${b - c} L${+(r - run).toFixed(2)},${b} H${n.x} Z"/>`;
}

function svgNode(n) {
  const cls = `sys-node${n.edge ? ' sys-node--edge' : ''}${n.pipe ? ' sys-node--pipe' : ''}`;
  const g = `<g class="${cls}" data-x="${n.x}" data-y="${n.y}" data-w="${n.w}" data-h="${n.h}">`;
  if (n.edge) {
    const hatch = `<rect class="sys-hatch" x="${n.x + 1}" y="${n.y + 1}" width="${n.w - 2}" height="43" fill="url(#sys-hatch)"/>`;
    const body = n.lines.map((l, i) => `<text class="sys-sub" x="${n.x + 30}" y="${n.y + 74 + i * 27}">${esc(l)}</text>`
      + `<path class="sys-mark" d="M${n.x + 16},${n.y + 66 + i * 27} h9 l-4.5,7.79 z"/>`).join('');
    return `${g}${box(n)}${hatch}<text class="sys-title" x="${n.x + 16}" y="${n.y + 28}">${esc(n.title)}</text>`
      + `<line class="sys-rule" x1="${n.x}" x2="${n.x + n.w}" y1="${n.y + 44}" y2="${n.y + 44}"/>${body}</g>`;
  }
  const tag = n.tag ? `<text class="sys-tag" x="${n.x + n.w - 10}" y="${n.y + 18}" text-anchor="end">${esc(n.tag)}</text>` : '';
  const num = n.pipe ? `<text class="sys-num" x="${n.x}" y="${n.y - 8}">${String(n.i + 1).padStart(2, '0')} / ${String(PIPE.length).padStart(2, '0')}</text>` : '';
  return `${g}${box(n)}${num}${tag}<text class="sys-title" x="${n.x + 12}" y="${n.y + 24}">${esc(n.title)}</text>`
    + `<text class="sys-sub" x="${n.x + 12}" y="${n.y + 43}">${esc(n.sub)}</text></g>`;
}

const wire = w => `<path class="wire${w.alt ? ' wire--alt' : ''}" d="${w.d}" pathLength="1"${w.quiet ? '' : ` data-flow data-dur="${w.dur}" data-delay="${w.delay}"`} marker-end="url(#sys-arrow)"/>`;

const svg = `<svg class="sys-diagram" viewBox="0 0 1180 ${VB_H}" role="img" aria-labelledby="sys-svg-title sys-svg-desc">
          <title id="sys-svg-title">System architecture: a website, two portals and their services behind one edge</title>
          <desc id="sys-svg-desc">Visitors, search and AI crawlers, customers and the business’s own team all reach yourdomain.com through the Cloudflare edge, which handles DNS, certificates, the firewall, bot checks and caching, and runs the apps. The apps are the website, a lead API, a customer portal and an admin portal. Leads are saved to the database first, then emailed to the team and sent to the business’s CRM through an adapter; if a hand-off fails, the team gets a chat alert. The website also feeds analytics, ads and call tracking. Below, the change pipeline: a request is drafted by AI following the site’s playbooks, checked automatically, previewed, approved by a person, and deployed to the edge with rollback.</desc>
          <defs>
            <marker id="sys-arrow" viewBox="0 0 10 11.55" refX="9.5" refY="5.77" markerWidth="7" markerHeight="8" orient="auto-start-reverse"><path d="M0,0 L10,5.77 L0,11.55 Z"/></marker>
            <pattern id="sys-lat" patternUnits="userSpaceOnUse" width="62.5" height="108.253"><path d="M0,0 L62.5,108.253 M62.5,0 L0,108.253 M0,0 H62.5 M0,54.127 H62.5"/></pattern>
            <pattern id="sys-hatch" patternUnits="userSpaceOnUse" width="8" height="8" patternTransform="rotate(-60)"><line x1="0" y1="0" x2="0" y2="8"/></pattern>
          </defs>
          <g class="sys-lattice" aria-hidden="true"><rect width="1180" height="${VB_H}" fill="url(#sys-lat)"/></g>
          <g class="sys-lanes" aria-hidden="true">${LANES.map(([x, t, w]) => `<text x="${x}" y="16">${esc(t.toUpperCase())}</text>${dim(x, 26, w)}`).join('')}
            <text x="20" y="420">CHANGE PIPELINE · AI PROPOSES, CHECKS VERIFY, A PERSON APPROVES</text>
            <line class="sys-split" x1="20" x2="1160" y1="398" y2="398"/></g>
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

const pad = n => String(n).padStart(2, '0');
const flow = f => `<div class="cell sys-flow">
            <span class="note">${esc(f.status)}</span>
            <h3>${esc(f.title)}</h3>
            <ol class="sys-steps">${f.steps.map(([t, s], i) => `<li><span class="sys-n">${pad(i + 1)} / ${pad(f.steps.length)}</span><strong>${esc(t)}</strong><span class="sys-d">${esc(s)}</span></li>`).join('')}</ol>
          </div>`;

const STATS = [['188', 'Pages migrated'], ['45', 'Service areas'], ['15+', 'Services connected'], ['< 30', 'Days to rebuild']];

const BEFORE = [
  'A site rented on a vendor’s platform, impossible to take elsewhere.',
  'Leads routed on the vendor’s servers, out of sight.',
  'No bot check on forms; no local-business data for search.',
];
const AFTER = [
  'Code, accounts and data in the business’s own name.',
  'Every lead saved, emailed and sent to the CRM, with an alert if a hand-off fails.',
  'Bot checks on every form; structured data for search and AI assistants.',
  'Changes drafted by AI from written playbooks, checked automatically, approved by a person.',
];
const list = items => `<ul class="decl sys-decl">${items.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`;

export const systemsSection = `<section class="sect sys" id="systems" aria-labelledby="systems-title">
    <div class="wrap sect-grid">
      <div class="sect-aside">
        <h2 id="systems-title">Systems we’ve connected</h2>
        <p class="sect-lede">How we build end to end: one recent engagement, a remodeling company moved off a vendor’s platform onto systems it owns, rebuilt in under 30 days. This is the real architecture, drawn without client details.</p>
      </div>
      <div>
        <dl class="ledger sys-stats">
          ${STATS.map(([n, l]) => `<div><dt>${esc(l)}</dt><dd class="num">${esc(n)}</dd></div>`).join('\n          ')}
        </dl>
      </div>
    </div>
    <div class="wrap">
      <figure class="sys-fig">
        <div class="sys-scroll" tabindex="0" aria-label="Architecture drawing. On small screens it scrolls sideways.">
        ${svg}
        </div>
        <figcaption><span class="note">Fig. 1 · System architecture, end to end</span>The client’s domain sits behind one edge network. Every lead is saved before anything else happens, and every change to the site is drafted, checked and previewed before a person approves it.</figcaption>
      </figure>
      <div class="frame sys-frame">
        <div class="frame-row flip">
          <div class="cell"><span class="note">Before</span><h3>Rented, and out of sight.</h3>${list(BEFORE)}</div>
          <div class="cell"><span class="note">After</span><h3>Owned, connected, watched.</h3>${list(AFTER)}</div>
        </div>
        <div class="frame-row even">
          ${FLOWS.map(flow).join('\n          ')}
        </div>
      </div>
    </div>
  </section>`;
