/* Free Website Audit page. The real checks run on the server (SITE_CONFIG.apiBase + /api/audit).
   The browser only checks that the address looks usable. */
(function () {
  'use strict';
  var T = window.TT, $ = T.$, esc = T.esc, C = window.SITE_CONFIG || {};
  var live = /^https:\/\//.test(C.apiBase || '');
  var f = $('#auditForm'), url = $('#aUrl'), err = $('#aErr'), out = $('#aOut'), contact = $('#aContact');
  var q = new URLSearchParams(location.search).get('url');
  if (q) url.value = q.slice(0, 300);
  if (!live) { contact.hidden = false; $('#aMode').textContent = 'Leave your details and we will email or WhatsApp you the full audit, usually within one working day.'; $('#aBtn').textContent = 'Send me my audit'; }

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

  function show(site, d) {
    var s = Math.max(0, Math.min(100, Math.round(d.score))), col = s >= 80 ? 'var(--green)' : s >= 50 ? 'var(--mango)' : '#ff6b6b';
    var fixes = Array.isArray(d.fixes) ? d.fixes.slice(0, 30) : [];
    out.innerHTML = '<div class="card" style="display:grid;grid-template-columns:auto 1fr;gap:24px;align-items:center">' +
      '<div style="width:120px;height:120px;border-radius:50%;display:grid;place-items:center;background:conic-gradient(' + col + ' ' + (s * 3.6) + 'deg,rgba(255,255,255,.08) 0)"><div style="width:96px;height:96px;border-radius:50%;background:var(--card);display:grid;place-items:center"><b class="dsp" style="font-size:34px">' + s + '</b></div></div>' +
      '<div><h2 style="font-size:28px">Score ' + s + ' / 100</h2><p>' + esc(site) + '</p></div></div>' +
      (fixes.length ? '<h3 style="margin:32px 0 14px">What to fix</h3><ol class="fixes">' + fixes.map(function (x) {
        var t = typeof x === 'string' ? { title: x } : (x || {});
        return '<li class="card"><b>' + esc(t.title || '') + '</b>' + (t.detail ? '<p>' + esc(t.detail) + '</p>' : '') + '</li>';
      }).join('') + '</ol>' : '<p style="margin-top:20px">No major problems found. Nice work.</p>') +
      '<div class="cta-row"><a class="btn p" href="' + esc(fixLink(site, s)) + '">Get this fixed →</a><button class="btn" type="button" id="again">Check another site</button></div>';
    $('#again', out).addEventListener('click', function () { out.hidden = true; url.value = ''; url.focus(); });
    out.querySelector('h2').setAttribute('tabindex', '-1'); out.querySelector('h2').focus();
  }
})();
