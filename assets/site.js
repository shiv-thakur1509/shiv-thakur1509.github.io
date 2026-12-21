/* The Transcendence — shared behaviour: header, contact links, client login, enquiry forms */
(function () {
  'use strict';
  var C = window.SITE_CONFIG || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  window.TT = { $: $, $$: $$, esc: esc, C: C };

  /* contact links */
  var wa = C.whatsapp ? 'https://wa.me/' + C.whatsapp : '';
  var waText = function (t) { return wa + (t ? '?text=' + encodeURIComponent(t) : ''); };
  window.TT.waText = waText;
  $$('[data-wa]').forEach(function (a) { if (wa) a.href = waText(a.getAttribute('data-wa') || 'Hi ' + C.brand + ', I would like to know more.'); else a.hidden = true; });
  $$('[data-tel]').forEach(function (a) { if (C.phone) { a.href = 'tel:' + C.phone.replace(/[^\d+]/g, ''); if (a.hasAttribute('data-show')) a.textContent = C.phone; } else a.hidden = true; });
  $$('[data-mail]').forEach(function (a) { if (C.email) { a.href = 'mailto:' + C.email; if (a.hasAttribute('data-show')) a.textContent = C.email; } else a.hidden = true; });
  $$('[data-year]').forEach(function (e) { e.textContent = new Date().getFullYear(); });

  /* social links: only the ones that are filled in, with icons from assets/icons.svg */
  var sprite = (function () { try { return new URL('icons.svg', document.currentScript.src).href; } catch (e) { return 'assets/icons.svg'; } })();
  window.TT.sprite = sprite;
  $$('[data-social]').forEach(function (box) {
    var s = C.social || {}, names = { instagram: 'Instagram', facebook: 'Facebook', linkedin: 'LinkedIn', youtube: 'YouTube', google: 'Google' }, html = '';
    Object.keys(names).forEach(function (k) { if (/^https:\/\//.test(s[k] || '')) html += '<a href="' + esc(s[k]) + '" target="_blank" rel="noopener me" aria-label="' + names[k] + '"><svg aria-hidden="true"><use href="' + esc(sprite) + '#s-' + k + '"/></svg></a>'; });
    if (html) box.innerHTML = html; else box.hidden = true;
  });

  /* reveal sections as they scroll in (CSS does nothing when reduced motion is on) */
  var rv = $$('[data-rv]');
  if (rv.length && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    rv.forEach(function (el) { var r = el.getBoundingClientRect(); if (r.top < innerHeight) el.classList.add('in'); else io.observe(el); });
    document.documentElement.classList.add('rv-on');
    /* a jump link (e.g. #contact) shows its target at once */
    var show = function () { var t = location.hash && document.getElementById(location.hash.slice(1)); if (t) $$('[data-rv]', t).concat(t.hasAttribute('data-rv') ? [t] : []).forEach(function (el) { el.classList.add('in'); }); };
    addEventListener('hashchange', show); show();
  }

  /* mobile menu */
  var mb = $('#menuBtn'), mn = $('#mnav');
  if (mb && mn) {
    var setM = function (o) { mn.hidden = !o; mb.setAttribute('aria-expanded', o); mb.setAttribute('aria-label', o ? 'Close menu' : 'Open menu'); };
    mb.addEventListener('click', function () { setM(mn.hidden); });
    mn.addEventListener('click', function (e) { if (e.target.closest('a')) setM(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !mn.hidden) { setM(false); mb.focus(); } });
  }

  /* client login */
  $$('[data-login]').forEach(function (a) {
    if (/^https:\/\//.test(C.portalUrl || '')) { a.href = C.portalUrl; return; }
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var m = $('#soonModal');
      if (!m) {
        m = document.createElement('div'); m.id = 'soonModal'; m.className = 'modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-labelledby', 'soonT');
        m.innerHTML = '<div class="card"><h3 id="soonT">Client portal coming soon</h3><p>Our client portal is being set up. Until then, your account manager can share reports and updates with you directly.</p><div class="cta-row" style="margin-top:20px"><a class="btn p" data-wa-soon>Message us on WhatsApp</a><button class="btn" type="button" data-close>Close</button></div></div>';
        document.body.appendChild(m);
        var w = $('[data-wa-soon]', m); if (wa) w.href = waText('Hi, I am a client and need help with my account.'); else { w.href = 'mailto:' + (C.email || ''); w.textContent = 'Email us'; }
        m.addEventListener('click', function (ev) { if (ev.target === m || ev.target.hasAttribute('data-close')) { m.hidden = true; a.focus(); } });
        document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && !m.hidden) { m.hidden = true; a.focus(); } });
      }
      m.hidden = false; $('[data-close]', m).focus();
    });
  });

  /* enquiry forms: <form data-leads data-form="home"> */
  var CODES = [['IN', '+91'], ['AE', '+971'], ['US', '+1'], ['GB', '+44'], ['CA', '+1'], ['AU', '+61'], ['NZ', '+64'], ['IE', '+353'], ['SG', '+65'], ['SA', '+966'], ['QA', '+974'], ['NP', '+977']];
  var params = new URLSearchParams(location.search);
  var utm = {};
  ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'gclid', 'fbclid'].forEach(function (k) {
    var v = params.get(k); try { if (v) sessionStorage.setItem('tt_' + k, v); else v = sessionStorage.getItem('tt_' + k); } catch (e) {}
    if (v) utm[k] = v.slice(0, 300);
  });

  $$('form[data-leads]').forEach(function (f) {
    var cc = $('select[name=cc]', f);
    if (cc) {
      cc.innerHTML = CODES.map(function (c) { return '<option value="' + c[1] + '">' + c[0] + ' ' + c[1] + '</option>'; }).join('');
      try { var z = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; var g = /Dubai/.test(z) ? 'AE' : z === 'Europe/London' ? 'GB' : /^Australia/.test(z) ? 'AU' : /Auckland/.test(z) ? 'NZ' : /Dublin/.test(z) ? 'IE' : /Singapore/.test(z) ? 'SG' : /^America\/(Toronto|Vancouver|Edmonton|Winnipeg|Halifax)/.test(z) ? 'CA' : /^America/.test(z) ? 'US' : 'IN'; cc.selectedIndex = CODES.findIndex(function (c) { return c[0] === g; }); } catch (e) {}
    }
    /* prefill from the link, e.g. ?service=CRM&website=...&score=62 */
    var pre = { website: params.get('website'), audit_score: params.get('score'), business_type: params.get('type') };
    Object.keys(pre).forEach(function (k) { var el = f.elements[k]; if (el && pre[k]) el.value = pre[k].slice(0, 300); });
    var sv = params.get('service');
    if (sv) $$('input[name=services]', f).forEach(function (i) { if (i.value.toLowerCase() === sv.toLowerCase()) i.checked = true; });
    if (pre.website && f.elements.message && !f.elements.message.value) f.elements.message.value = 'Please fix the issues found on ' + pre.website + (pre.audit_score ? ' (audit score ' + pre.audit_score + '/100).' : '.');

    var err = $('.err', f), done = f.parentNode.querySelector('.ok-box');
    f.addEventListener('submit', async function (e) {
      e.preventDefault(); err.textContent = '';
      var fd = new FormData(f), name = (fd.get('name') || '').trim(), code = (fd.get('cc') || '+91'), nat = (fd.get('phone') || '').replace(/\D/g, '').replace(/^0+/, ''), email = (fd.get('email') || '').trim();
      if (!name) { err.textContent = 'Please add your name.'; f.elements.name.focus(); return; }
      if (nat.length < 6 || (code === '+91' && nat.length !== 10) || (code.length - 1 + nat.length) > 15) { err.textContent = code === '+91' ? 'Please enter your 10 digit mobile number.' : 'Please check your phone number.'; f.elements.phone.focus(); return; }
      if (email && !/^\S+@\S+\.\S+$/.test(email)) { err.textContent = 'That email address looks incomplete.'; f.elements.email.focus(); return; }
      if (f.elements.consent && !f.elements.consent.checked) { err.textContent = 'Please tick the box so we can contact you.'; f.elements.consent.focus(); return; }
      var d = {};
      fd.forEach(function (v, k) { if (k !== 'services' && k !== 'cc') d[k] = String(v).trim(); });
      d.phone = code + ' ' + nat; d.services = fd.getAll('services'); d.consent = !!d.consent; d.form = f.getAttribute('data-form') || 'site';
      Object.keys(utm).forEach(function (k) { d[k] = utm[k]; });
      d.landing = location.pathname;
      var bot = !!d.trap_ok;
      var waMsg = 'Hi ' + C.brand + ", I'm " + name + (d.business ? ' from ' + d.business : '') + (d.business_type ? ' (' + d.business_type + ')' : '') + '. I need: ' + (d.services.length ? d.services.join(', ') : 'help growing my business') + '.' + (d.city ? ' City: ' + d.city + '.' : '') + (d.message ? ' ' + d.message : '');
      var btn = $('[type=submit]', f); if (btn.disabled) return; btn.disabled = true; var bt = btn.textContent; btn.textContent = 'Sending…';
      var sent = false;
      if (!bot) {
        /* 1) own backend when it is live, 2) Google Sheet (Apps Script) */
        var targets = [];
        if (/^https:\/\//.test(C.apiBase || '')) targets.push([C.apiBase.replace(/\/$/, '') + '/api/leads', 'application/json']);
        if (C.leadEndpoint) targets.push([C.leadEndpoint, 'text/plain;charset=utf-8']);
        for (var i = 0; i < targets.length && !sent; i++) {
          var ac = new AbortController(), tm = setTimeout(function () { ac.abort(); }, 20000);
          try {
            var r = await fetch(targets[i][0], { method: 'POST', headers: { 'Content-Type': targets[i][1] }, body: JSON.stringify(d), signal: ac.signal, credentials: 'omit' });
            sent = r.ok; if (sent) { try { if (JSON.parse(await r.text()).ok === false) sent = false; } catch (y) {} }
          } catch (x) {}
          clearTimeout(tm);
        }
      } else sent = true;
      btn.disabled = false; btn.textContent = bt;
      if (!sent) { err.innerHTML = 'We could not confirm that your enquiry was sent. ' + (wa ? 'Please <a href="' + esc(waText(waMsg)) + '" target="_blank" rel="noopener">send it on WhatsApp</a>.' : 'Please email ' + esc(C.email) + '.'); return; }
      f.hidden = true;
      if (done) {
        done.hidden = false;
        var w = $('[data-wa-done]', done); if (w) { if (wa) w.href = waText(waMsg); else w.hidden = true; }
        var h = $('h3', done); if (h) { h.setAttribute('tabindex', '-1'); h.focus(); }
      }
    });
  });
})();
