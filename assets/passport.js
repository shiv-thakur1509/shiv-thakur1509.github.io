/* Business Passport page: ready-made looks gallery, only from SITE_CONFIG.passportLooks (real looks from the OS). */
(function () {
  'use strict';
  var C = window.SITE_CONFIG || {}, esc = (window.TT || {}).esc || String;
  var hex = function (v) { return /^#[0-9a-f]{3,8}$/i.test(v || '') ? v : ''; };
  var L = (C.passportLooks || []).filter(function (l) { return l && l[0] && hex(l[1]) && hex(l[2]); }).slice(0, 9);
  if (!L.length) return;
  document.getElementById('lookList').innerHTML = L.map(function (l) {
    var ac = hex(l[3]) || hex(l[2]);
    return '<figure class="look"><div class="lk" style="--lb:' + l[1] + ';--li:' + l[2] + ';--la:' + ac + '" aria-hidden="true"><i class="c"></i><i class="o"></i><b></b><s></s><span><u></u><u></u><u></u></span><s></s><s class="sh"></s></div><figcaption>' + esc(l[0]) + '</figcaption></figure>';
  }).join('');
  document.getElementById('looks').hidden = false;
})();
