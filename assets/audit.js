/* Free Website Audit page. The real checks run on the server (SITE_CONFIG.apiBase + /api/audit).
   The browser only checks that the address looks usable.
   Expected answer: { score: 0-100, groups?: { speed: 0-100, google: 0-100, mobile: 0-100, security: 0-100 },
                      fixes: [ 'text' | { title, detail?, group?: 'speed'|'google'|'mobile'|'security', impact?: 'high'|'medium'|'low' } ] }
   Preview the result screen without a backend: /audit/?demo=1 (clearly marked as a sample). */
(function () {
  'use strict';
  var T = window.TT, $ = T.$, esc = T.esc, C = window.SITE_CONFIG || {};
  var live = /^https:\/\//.test(C.apiBase || '');
  var f = $('#auditForm'), url = $('#aUrl'), err = $('#aErr'), out = $('#aOut'), contact = $('#aContact');
  var q = new URLSearchParams(location.search).get('url');
  if (q) url.value = q.slice(0, 300);
  /* the page is written for "no backend yet"; switch to the instant check when apiBase is live */
  if (live) { contact.hidden = true; $('#aMode').textContent = 'We check the page from our server. Nothing is installed and nothing on your site is changed.'; $('#aBtn').textContent = 'Check my site'; }

  function norm(v) {
    v = (v || '').trim();
    if (!v) return '';
    if (!/^https?:\/\//i.test(v)) v = 'https://' + v;
    try {
      var u = new URL(v);
      if (!/^https?:$/.test(u.protocol) || !/\./.test(u.hostname) || /^(localhost|\d+\.\d+\.\d+\.\d+|\[.*\])$/i.test(u.hostname)) return '';
      return u.origin + u.pathname.replace(/\/+$/, '') ;
    } catch (e) { return ''; }
  }

  function fixLink(site, score) {
    return '../?website=' + encodeURIComponent(site) + (score != null ? '&score=' + encodeURIComponent(score) : '') + '&service=Website#contact';
  }

  f.addEventListener('submit', async function (e) {
    e.preventDefault(); err.textContent = '';
    var site = norm(url.value);
    if (!site) { err.textContent = 'Please enter a website address, like yourbusiness.com'; url.focus(); return; }
    url.value = site;
    var btn = $('#aBtn'); if (btn.disabled) return;

    if (!live) {
      /* no backend yet: send as a lead so the audit can be done and sent */
      var name = (f.elements.name.value || '').trim(), phone = (f.elements.phone.value || '').replace(/\D/g, '');
      if (!name) { err.textContent = 'Please add your name.'; f.elements.name.focus(); return; }
      if (phone.length < 8) { err.textContent = 'Please add your phone or WhatsApp number.'; f.elements.phone.focus(); return; }
      if (!f.elements.consent.checked) { err.textContent = 'Please tick the box so we can send you the audit.'; f.elements.consent.focus(); return; }
      if (f.elements.trap_ok.checked) { done(); return; }
      btn.disabled = true; btn.textContent = 'Sending…';
      var ok = false;
      try {
        var r = await fetch(C.leadEndpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, credentials: 'omit',
          body: JSON.stringify({ name: name, phone: '+' + phone.replace(/^0+/, '').replace(/^(?=\d{10}$)/, '91'), email: (f.elements.email.value || '').trim(), website: site, services: ['Website audit'], form: 'audit', consent: true, landing: location.pathname }) });
        ok = r.ok; try { if (JSON.parse(await r.text()).ok === false) ok = false; } catch (y) {}
      } catch (x) {}
      btn.disabled = false; btn.textContent = 'Send me my audit';
      if (!ok) { err.innerHTML = 'That did not go through. ' + (C.whatsapp ? '<a href="' + esc(T.waText('Hi, please audit my website: ' + site)) + '" target="_blank" rel="noopener">Send it on WhatsApp</a> instead.' : ''); return; }
      done();
      return;
    }

    btn.disabled = true; btn.textContent = 'Checking…'; out.hidden = false;
    out.innerHTML = '<div class="card" aria-busy="true"><p style="color:var(--ink)">Checking ' + esc(site) + ' … this takes up to 15 seconds.</p></div>';
    try {
      var ac = new AbortController(), tm = setTimeout(function () { ac.abort(); }, 30000);
      var body = { url: site };
      ['name', 'phone', 'email'].forEach(function (k) { var v = f.elements[k] && f.elements[k].value.trim(); if (v) body[k] = v.slice(0, 200); });
      var res = await fetch(C.apiBase.replace(/\/$/, '') + '/api/audit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ac.signal, credentials: 'omit' });
      clearTimeout(tm);
      var d = await res.json().catch(function () { return null; });
      if (!res.ok || !d || typeof d.score !== 'number') throw new Error((d && d.error) || 'failed');
      show(site, d);
    } catch (x) {
      out.innerHTML = '<div class="card"><p style="color:var(--ink)">We could not check that site right now. It may be blocking checks, or it may be down.</p><p style="margin-top:14px"><a class="btn p" href="' + esc(fixLink(site, null)) + '">Ask us to check it</a></p></div>';
    }
    btn.disabled = false; btn.textContent = 'Check my site';
  });

  function done() {
    f.hidden = true; out.hidden = false;
    out.innerHTML = '<div class="ok-box"><h3 tabindex="-1">Got it. Your audit is on its way</h3><p style="margin-top:10px;color:var(--mut)">We will check speed, Google basics, mobile and security, and send you the score with a plain-language list of fixes.</p></div>';
    $('h3', out).focus();
  }

  var GROUPS = [['speed', 'Speed'], ['google', 'Google basics'], ['mobile', 'Mobile'], ['security', 'Trust and security']];
  var IMP = { high: ['Fix first', 'hi'], medium: ['Worth fixing', 'md'], low: ['Nice to have', 'lo'] };
  function show(site, d, sample) {
    var s = Math.max(0, Math.min(100, Math.round(d.score))), tone = s >= 80 ? 'good' : s >= 50 ? 'ok' : 'bad';
    var word = s >= 80 ? 'Good shape' : s >= 50 ? 'Needs work' : 'Losing customers';
    var fixes = (Array.isArray(d.fixes) ? d.fixes.slice(0, 30) : []).map(function (x) { return typeof x === 'string' ? { title: x } : (x || {}); });
    var by = {}; fixes.forEach(function (f) { var g = GROUPS.some(function (x) { return x[0] === f.group; }) ? f.group : 'other'; (by[g] = by[g] || []).push(f); });
    var gs = d.groups || {}, R = 52, L = 2 * Math.PI * R;
    var bars = GROUPS.filter(function (g) { return typeof gs[g[0]] === 'number'; }).map(function (g) {
      var v = Math.max(0, Math.min(100, Math.round(gs[g[0]]))); return '<div class="gb2"><span>' + g[1] + '</span><u><i class="' + (v >= 80 ? 'good' : v >= 50 ? 'ok' : 'bad') + '" style="--w:' + v + '%"></i></u><b>' + v + '</b></div>';
    }).join('');
    var list = GROUPS.concat([['other', 'Other']]).filter(function (g) { return by[g[0]]; }).map(function (g) {
      return '<div class="fg2"><h3>' + g[1] + ' <span class="mono">' + by[g[0]].length + (by[g[0]].length === 1 ? ' fix' : ' fixes') + '</span></h3><ol class="fixes">' + by[g[0]].map(function (t) {
        var im = IMP[t.impact]; return '<li class="card">' + (im ? '<span class="imp ' + im[1] + '">' + im[0] + '</span>' : '') + '<b>' + esc(t.title || '') + '</b>' + (t.detail ? '<p>' + esc(t.detail) + '</p>' : '') + '</li>';
      }).join('') + '</ol></div>';
    }).join('');
    out.innerHTML = (sample ? '<p class="sample mono">Sample result for a made-up site. Run a real check above.</p>' : '') +
      '<div class="card ares"><div class="ring ' + tone + '" role="img" aria-label="Score ' + s + ' out of 100"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="' + R + '" class="rt"/><circle cx="60" cy="60" r="' + R + '" class="fl" style="stroke-dasharray:' + L.toFixed(1) + ';--off:' + (L * (1 - s / 100)).toFixed(1) + ';--len:' + L.toFixed(1) + '"/></svg><div><b>' + s + '</b><span>/ 100</span></div></div>' +
      '<div class="asum"><span class="mono verdict ' + tone + '">' + word + '</span><h2 tabindex="-1">Score ' + s + ' out of 100</h2><p class="aurl">' + esc(site) + '</p>' + (bars ? '<div class="gbars">' + bars + '</div>' : '') + '</div></div>' +
      (fixes.length ? '<div class="alist"><div>' + list + '</div><aside class="card fixit"><h3>Want us to fix it?</h3><p>We fix these for you and send you a new score when it is done. Free quote, no obligation.</p><a class="btn p" href="' + esc(fixLink(site, s)) + '">Get this fixed →</a><button class="btn" type="button" id="again">Check another site</button></aside></div>'
        : '<div class="card" style="margin-top:20px"><p style="color:var(--ink)">No major problems found. Nice work.</p><div class="cta-row"><a class="btn p" href="' + esc(fixLink(site, s)) + '">Talk to us about growth →</a><button class="btn" type="button" id="again">Check another site</button></div></div>');
    out.hidden = false;
    $('#again', out).addEventListener('click', function () { out.hidden = true; f.hidden = false; url.value = ''; url.focus(); });
    requestAnimationFrame(function () { out.querySelector('.ares').classList.add('go'); });
    if (!sample) out.querySelector('h2').focus();
  }

  /* preview of the result screen, clearly marked as a sample */
  if (new URLSearchParams(location.search).get('demo') === '1') {
    show('https://sample-bakery.example', { score: 62, groups: { speed: 48, google: 71, mobile: 83, security: 55 }, fixes: [
      { group: 'speed', impact: 'high', title: 'The home page takes about 6 seconds to load on a phone', detail: 'Three photos are over 2 MB each. Resized, the page would load in under 2 seconds.' },
      { group: 'speed', impact: 'medium', title: 'Fonts block the page from showing', detail: 'Text stays invisible until the fonts arrive. Showing a fallback font first fixes this.' },
      { group: 'google', impact: 'high', title: 'The home page has no description for Google', detail: 'Google picks random text for your search result instead of a line that makes people click.' },
      { group: 'google', impact: 'low', title: 'No sitemap.xml', detail: 'A sitemap helps Google find every page.' },
      { group: 'mobile', impact: 'low', title: 'Two buttons are too close together on small phones' },
      { group: 'security', impact: 'high', title: 'The site also opens without HTTPS', detail: 'Browsers mark it "Not secure". Sending everyone to the https address fixes it.' },
      { group: 'security', impact: 'medium', title: 'Two links point to pages that no longer exist' }
    ] }, true);
  }
})();
