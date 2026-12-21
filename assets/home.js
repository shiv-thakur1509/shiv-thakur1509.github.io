/* Home page: intro, proof blocks, pricing from crm/kit.js */
(function () {
  'use strict';
  var T = window.TT || {}, $ = T.$, $$ = T.$$, esc = T.esc, C = window.SITE_CONFIG || {};

  /* intro: once per visit, Skip button, never blocks the page (CSS also hides it after 1.35s) */
  var intro = $('#intro');
  if (intro) {
    var seen = false; try { seen = sessionStorage.getItem('tt_intro') === '1'; sessionStorage.setItem('tt_intro', '1'); } catch (e) {}
    var hide = function () { intro.classList.add('out'); setTimeout(function () { intro.hidden = true; }, 400); };
    if (seen) intro.hidden = true; else { $('#skipIntro').addEventListener('click', hide); setTimeout(hide, 1350); }
  }

  /* proof line, stats, badges, case studies: only real data from site-config.js */
  if (C.proofLine) { var p = $('#proof'); p.textContent = C.proofLine; p.hidden = false; }
  var st = (C.stats || []).filter(function (s) { return s && s[0] && s[1]; });
  var bd = (C.partners || []).filter(function (b) { return b && b[0] && b[1]; });
  if (st.length) $('#stats').innerHTML = st.map(function (s) { return '<div><b>' + esc(s[0]) + '</b><span>' + esc(s[1]) + '</span></div>'; }).join('');
  if (bd.length) $('#badges').innerHTML = bd.map(function (b) { return '<img src="' + esc(b[1]) + '" alt="' + esc(b[0]) + '" height="34" loading="lazy">'; }).join('');
  if (st.length || bd.length) $('#proofStrip').hidden = false;
  var cs = (C.caseStudies || []).filter(function (c) { return c && c.n && c.num; });
  if (cs.length) {
    $('#caseList').innerHTML = cs.map(function (c) { return '<div class="card"><span class="mono pink">' + esc(c.ind || '') + '</span><div class="dsp" style="font-size:44px;margin-top:10px">' + esc(c.num) + '</div><p style="color:var(--ink)">' + esc(c.what || '') + '</p><p>' + esc(c.story || '') + '</p><p class="mono" style="margin-top:14px">' + esc(c.n) + '</p></div>'; }).join('');
    $('#cases').hidden = false;
  }

  /* service links pre-tick the form */
  $$('[data-svc]').forEach(function (a) {
    a.addEventListener('click', function () {
      var v = a.getAttribute('data-svc');
      $$('#contact input[name=services]').forEach(function (i) { if (i.value === v) i.checked = true; });
    });
  });

  /* pricing: only from crm/kit.js */
  if (typeof KIT === 'undefined' || !KIT.show) { var pr = $('#pricing'); if (pr && typeof KIT === 'undefined') pr.hidden = true; return; }
  var guess = 'INR';
  try { var z = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; guess = /Calcutta|Kolkata/.test(z) ? 'INR' : z === 'Europe/London' ? 'GBP' : /Dubai/.test(z) ? 'AED' : /^Europe\//.test(z) ? 'EUR' : /^(America|Australia|Pacific)\//.test(z) ? 'USD' : 'INR'; } catch (e) {}
  try { var sc = localStorage.getItem('tt_cur'); if (KIT.cur[sc]) guess = sc; } catch (e) {}
  var sel = $('#curSel');
  sel.innerHTML = Object.keys(KIT.cur).map(function (c) { return '<option' + (c === guess ? ' selected' : '') + '>' + c + '</option>'; }).join('');
  function render(cur) {
    $('#plans').innerHTML = KIT.plans.map(function (pl) {
      var full = pl.p[cur], off = KIT.offer || 0, first = firstMonth(full, off, cur);
      return '<div class="card price' + (pl.top ? ' top' : '') + '">' + (pl.top ? '<span class="badge">Most popular</span>' : '') +
        '<h3>' + esc(pl.name) + '</h3><p>' + esc(pl.line) + '</p>' +
        '<div class="amt">' + esc(money(full, cur)) + ' <small>/ month</small></div>' +
        (off ? '<div class="was">First month ' + esc(money(first, cur)) + ' (' + off + '% off for new customers)</div>' : '') +
        '<ul>' + (KIT.sell[pl.id] || []).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul>' +
        '<a class="btn' + (pl.top ? ' p' : '') + '" href="#contact" data-plan="' + esc(pl.name) + '">Choose ' + esc(pl.name) + '</a></div>';
    }).join('');
    $$('[data-plan]').forEach(function (a) { a.addEventListener('click', function () {
      $$('#contact input[name=services]').forEach(function (i) { if (i.value === 'CRM') i.checked = true; });
      var m = $('#contact textarea[name=message]'); if (m && !m.value) m.value = 'Interested in the CRM ' + a.getAttribute('data-plan') + ' plan.';
    }); });
  }
  render(guess);
  sel.addEventListener('change', function () { try { localStorage.setItem('tt_cur', sel.value); } catch (e) {} render(sel.value); });
})();
