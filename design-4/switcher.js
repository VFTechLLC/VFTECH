/* VFTech design switcher, shared by every design: one button, bottom left, that opens a menu of all the designs
   (the studio five and the SaaS five) with the light/dark toggle beside it. It replaces the bar site.js first builds,
   keeping that bar's theme button so the theme logic stays in one place. */
(function () {
  var old = document.querySelector('.design-switch');
  if (!old || old.classList.contains('ds-popup')) return;
  var root = document.documentElement;
  var theme = old.querySelector('.ds-theme');
  // Design 1 lives at the site root (since 18 Oct) and every other design in design-N/, so the position comes from the URL.
  var m = location.pathname.match(/\/design-(\d+)\//);
  var HERE = m ? parseInt(m[1], 10) : 1;
  var ROOT = m ? '../' : '';
  var file = root.getAttribute('data-page') || location.pathname.split('/').pop();
  if (!/^[\w-]+\.html$/.test(file)) file = 'index.html';
  var page = file === 'index.html' ? '' : file;

  var GROUPS = [
    ['The studio five', [
      [1, 'Drafting', 'Blueprint lines on warm paper'],
      [2, 'Kiln', 'Warm clay and serif type'],
      [3, 'Signal', 'Loud grotesque on black'],
      [4, 'Phosphor', 'A terminal, with a command line'],
      [5, 'Orbit', 'Soft light and rounded cards']
    ]],
    ['SaaS styles', [
      [6, 'Lumen', 'A launch page with a live product demo'],
      [7, 'Ledger', 'A project dashboard with reviews and handover'],
      [8, 'Console', 'Service monitoring, charts and an event stream'],
      [9, 'Pulse', 'A shared project board with editable sample tasks'],
      [10, 'Mono', 'A searchable library of guides and documentation']
    ]]
  ];
  var byN = {};
  GROUPS.forEach(function (g) { g[1].forEach(function (d) { byN[d[0]] = d; }); });
  function href(n) {
    if (n === 1) return (ROOT || './') + page;
    return ROOT + 'design-' + n + '/' + (page || 'index.html');
  }

  var bar = document.createElement('nav');
  bar.className = 'design-switch ds-popup';
  bar.setAttribute('aria-label', 'Design and theme');
  var here = byN[HERE] || [HERE, 'Design ' + HERE, ''];
  var html = '<button type="button" class="ds-trigger" aria-expanded="false" aria-controls="ds-menu">' +
    '<span class="ds-dot" aria-hidden="true"></span><span class="ds-cur"><b>' + HERE + '</b> ' + here[1] + '</span>' +
    '<span class="ds-count">of 10</span><i aria-hidden="true">▴</i></button>' +
    '<div class="ds-menu" id="ds-menu" hidden>';
  GROUPS.forEach(function (g) {
    html += '<p class="ds-group">' + g[0] + '</p><ul>';
    g[1].forEach(function (d) {
      var inner = '<b>' + d[0] + '</b><span class="ds-t"><span class="ds-n">' + d[1] + '</span><span class="ds-d">' + d[2] + '</span></span>';
      html += '<li>' + (d[0] === HERE
        ? '<span class="ds-item" aria-current="page">' + inner + '</span>'
        : '<a class="ds-item" href="' + href(d[0]) + '" aria-label="Open this page in design ' + d[0] + ', ' + d[1] + '">' + inner + '</a>') + '</li>';
    });
    html += '</ul>';
  });
  html += '<a class="ds-all" href="' + ROOT + 'design-3/compare.html">Compare all side by side <i aria-hidden="true">↗</i></a></div>';
  bar.innerHTML = html;
  if (theme) bar.appendChild(theme);
  old.parentNode.replaceChild(bar, old);

  var trigger = bar.querySelector('.ds-trigger'), menu = bar.querySelector('.ds-menu');
  function open(on) {
    menu.hidden = !on;
    trigger.setAttribute('aria-expanded', on ? 'true' : 'false');
    bar.classList.toggle('is-open', on);
    if (on) { var first = menu.querySelector('a.ds-item'); if (first) first.focus(); }
  }
  trigger.addEventListener('click', function () { open(menu.hidden); });
  document.addEventListener('click', function (e) { if (!menu.hidden && !bar.contains(e.target)) open(false); });
  document.addEventListener('focusin', function (e) { if (!menu.hidden && !bar.contains(e.target)) open(false); });
  bar.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !menu.hidden) { open(false); trigger.focus(); }
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !menu.hidden) {
      var items = [].slice.call(menu.querySelectorAll('a,button:not(:disabled)'));
      if (!items.length) return;
      var i = items.indexOf(document.activeElement);
      i = e.key === 'ArrowDown' ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
      items[i].focus(); e.preventDefault();
    }
  });
})();
