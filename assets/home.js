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
  var img = function (src, alt) { return /^(https:\/\/|[\w.-]+\/)[^"<>]*\.(jpe?g|png|webp|avif)$/i.test(src || '') ? '<img src="' + esc(src) + '" alt="' + esc(alt) + '" width="800" height="600" loading="lazy" decoding="async">' : ''; };
  if (cs.length) {
    $('#caseList').innerHTML = cs.map(function (c) {
      var b = img(c.before, 'Before: ' + c.n), a = img(c.after, 'After: ' + c.n);
      return '<article class="card case">' + (b && a ? '<div class="ba"><figure>' + b + '<figcaption>Before</figcaption></figure><figure>' + a + '<figcaption>After</figcaption></figure></div>' : '') +
        '<div class="cb"' + (b && a ? '' : ' style="padding-top:24px"') + '><span class="mono pink">' + esc(c.ind || '') + '</span><div class="num">' + esc(c.num) + '</div><p style="color:var(--ink);margin:0">' + esc(c.what || '') + '</p>' +
        (c.story ? '<p>' + esc(c.story) + '</p>' : '') + '<p class="mono" style="margin-top:10px">' + esc(c.n) + (/^https:\/\//.test(c.url || '') ? ' · <a class="pink" href="' + esc(c.url) + '" target="_blank" rel="noopener">See it live</a>' : '') + '</p></div></article>';
    }).join('');
    $('#cases').hidden = false;
  }
  /* reviews: only real ones with a source and a date */
  var rv = (C.reviews || []).filter(function (r) { return r && r.text && r.name && r.source && r.date; });
  if (rv.length) {
    var star = '<svg aria-hidden="true"><use href="' + esc(T.sprite) + '#i-star"/></svg>';
    $('#revList').innerHTML = rv.map(function (r) {
      var n = Math.max(0, Math.min(5, Math.round(+r.rating || 0)));
      var src = /^https:\/\//.test(r.url || '') ? '<a href="' + esc(r.url) + '" target="_blank" rel="noopener">' + esc(r.source) + '</a>' : esc(r.source);
      return '<figure class="card rev" style="margin:0">' + (n ? '<div class="stars" role="img" aria-label="' + n + ' out of 5">' + new Array(n + 1).join(star) + '</div>' : '') +
        '<blockquote>“' + esc(r.text) + '”</blockquote><figcaption class="who"><b>' + esc(r.name) + '</b>' + (r.biz ? ', ' + esc(r.biz) : '') + '<br>' + src + ' · ' + esc(r.date) + '</figcaption></figure>';
    }).join('');
    $('#reviews').hidden = false;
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
  var ck = '<svg class="ii" aria-hidden="true"><use href="' + esc(T.sprite) + '#i-check"/></svg>';
  function render(cur) {
    var off = KIT.offer || 0, on = $('#offerNote');
    if (off) { on.innerHTML = '<b>' + off + '% off</b>Your first month, for every new customer'; on.hidden = false; }
    $('#plans').innerHTML = KIT.plans.map(function (pl) {
      var full = pl.p[cur], first = firstMonth(full, off, cur);
      return '<div class="card price' + (pl.top ? ' hot' : '') + '">' + (pl.top ? '<span class="badge">Most popular</span>' : '') +
        '<h3>' + esc(pl.name) + '</h3><p style="margin-top:0">' + esc(pl.line) + '</p>' +
        '<div class="amt">' + esc(money(full, cur)) + ' <small>/ month</small></div>' +
        (off ? '<div class="fm"><em>' + off + '% off</em>First month <s>' + esc(money(full, cur)) + '</s> ' + esc(money(first, cur)) + '</div>' : '') +
        '<hr><ul>' + (KIT.sell[pl.id] || []).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul>' +
        '<a class="btn' + (pl.top ? ' p' : '') + '" href="#contact" data-plan="' + esc(pl.name) + '">Choose ' + esc(pl.name) + '</a></div>';
    }).join('');
    var cell = function (v) { return v === 1 ? '<span class="sr">Included</span>' + ck : v === 0 ? '<span class="no" aria-label="Not included">–</span>' : esc(v); };
    $('#cmpT').innerHTML = '<caption class="sr">Compare CRM plans</caption><thead><tr><th scope="col">Feature</th>' + KIT.plans.map(function (pl) { return '<th scope="col"' + (pl.top ? ' class="hl"' : '') + '>' + esc(pl.name) + '<small>' + esc(money(pl.p[cur], cur)) + ' / month</small></th>'; }).join('') + '</tr></thead><tbody>' +
      KIT.feats.map(function (f) { return '<tr><th scope="row" style="font-weight:500">' + esc(f[0]) + '</th>' + [1, 2, 3].map(function (i) { return '<td' + (KIT.plans[i - 1].top ? ' class="hl"' : '') + '>' + cell(f[i]) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody>';
    $$('[data-plan]').forEach(function (a) { a.addEventListener('click', function () {
      $$('#contact input[name=services]').forEach(function (i) { if (i.value === 'CRM') i.checked = true; });
      var m = $('#contact textarea[name=message]'); if (m && !m.value) m.value = 'Interested in the CRM ' + a.getAttribute('data-plan') + ' plan.';
    }); });
  }
  var vP = $('#vPlans'), vC = $('#vCmp');
  function view(cmp) { vP.setAttribute('aria-pressed', !cmp); vC.setAttribute('aria-pressed', cmp); $('#plans').hidden = cmp; $('#cmpBox').hidden = !cmp; }
  vP.addEventListener('click', function () { view(false); });
  vC.addEventListener('click', function () { view(true); });
  render(guess);
  sel.addEventListener('change', function () { try { localStorage.setItem('tt_cur', sel.value); } catch (e) {} render(sel.value); });
})();
