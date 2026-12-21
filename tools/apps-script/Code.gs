/**
 * The Transcendence — website enquiry receiver (Google Apps Script web app).
 * Paste this whole file into your Apps Script project, replacing the old code.
 * Steps are in DEPLOY.md next to this file.
 *
 * What it does on the server (the browser cannot be trusted):
 *  - checks every field and cuts it to a safe length
 *  - drops bot submissions that fill the hidden trap field
 *  - rate limits: per phone, per email, and a global cap per minute
 *  - stops spreadsheet formula injection (cells starting with = + - @ get a ' in front)
 *  - answers {ok:true} or {ok:false, error:"..."} as JSON
 */

var SHEET_NAME = 'Leads';             // tab name; created if missing
var NOTIFY_EMAIL = '';                // optional: your email to get a mail for every lead ('' = off)
var PER_CONTACT_LIMIT = 3;            // max enquiries per phone or email ...
var PER_CONTACT_WINDOW = 60 * 60;     // ... in this many seconds (1 hour)
var GLOBAL_PER_MINUTE = 20;           // max enquiries from everyone per minute

var FIELDS = [ // name, max length, required
  ['name', 100, true], ['business', 150, false], ['phone', 30, true], ['email', 200, false],
  ['business_type', 60, false], ['budget', 60, false], ['city', 100, false], ['message', 3000, false],
  ['website', 300, false], ['audit_score', 5, false], ['form', 40, false],
  ['utm_source', 100, false], ['utm_medium', 100, false], ['utm_campaign', 150, false],
  ['utm_content', 150, false], ['gclid', 200, false], ['fbclid', 300, false], ['landing', 500, false]
];
// Column order A..P matches what Tropical Buddy OS reads (Leads!A2:P). Do not reorder.
// A time | B name | C business | D phone | E email | F budget | G services | H message | I utm_source
// J utm_campaign | K page | L utm_medium | M utm_content | N gclid | O fbclid | P form ; then extra columns.
var HEADERS = ['received_at', 'name', 'business', 'phone', 'email', 'budget', 'services', 'message',
  'utm_source', 'utm_campaign', 'landing', 'utm_medium', 'utm_content', 'gclid', 'fbclid', 'form',
  'business_type', 'city', 'website', 'audit_score', 'consent'];

function doPost(e) {
  try {
    var raw = (e && e.postData && e.postData.contents) || '';
    if (raw.length > 20000) return reply_(false, 'too_large');
    var d;
    try { d = JSON.parse(raw); } catch (x) { return reply_(false, 'bad_json'); }
    if (!d || typeof d !== 'object' || Array.isArray(d)) return reply_(false, 'bad_json');

    // QR code scans from /q/ (no personal data: no IP, no name; Apps Script never sees the IP)
    if (d.type === 'scan') return logScan_(d);

    // Honeypot: real people never see or fill these. Pretend success so bots learn nothing.
    if (d.trap_ok || d.company_website || d.hp) return reply_(true);

    var clean = {};
    for (var i = 0; i < FIELDS.length; i++) {
      var f = FIELDS[i], v = str_(d[f[0]], f[1]);
      if (f[2] && !v) return reply_(false, 'missing_' + f[0]);
      clean[f[0]] = v;
    }
    // services: list of short strings
    var svc = Array.isArray(d.services) ? d.services : (d.services ? [d.services] : []);
    clean.services = svc.slice(0, 12).map(function (s) { return str_(s, 40); }).filter(String).join(', ');
    clean.consent = d.consent ? 'yes' : '';
    if (!clean.consent) return reply_(false, 'consent_required');

    var digits = clean.phone.replace(/\D/g, '');
    if (digits.length < 8 || digits.length > 15) return reply_(false, 'bad_phone');
    if (clean.email && !/^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(clean.email)) return reply_(false, 'bad_email');
    if (clean.website && !/^https?:\/\/[^\s]{3,}$/i.test(clean.website)) clean.website = '';

    // Rate limits
    var cache = CacheService.getScriptCache();
    var minuteKey = 'g_' + Math.floor(Date.now() / 60000);
    var g = Number(cache.get(minuteKey) || 0);
    if (g >= GLOBAL_PER_MINUTE) return reply_(false, 'busy');
    var keys = ['p_' + digits];
    if (clean.email) keys.push('e_' + clean.email.toLowerCase());
    for (var k = 0; k < keys.length; k++) {
      if (Number(cache.get(hash_(keys[k])) || 0) >= PER_CONTACT_LIMIT) return reply_(false, 'too_many');
    }

    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      var ss = SpreadsheetApp.getActiveSpreadsheet();
      var sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
      if (sh.getLastRow() === 0) sh.appendRow(HEADERS);
      clean.received_at = new Date().toISOString();
      var extra = [];
      if (clean.business_type) extra.push('Type: ' + clean.business_type);
      if (clean.city) extra.push('City: ' + clean.city);
      if (clean.budget) extra.push('Budget: ' + clean.budget);
      if (clean.website) extra.push('Website: ' + clean.website + (clean.audit_score ? ' (audit ' + clean.audit_score + '/100)' : ''));
      if (clean.form) extra.push('Form: ' + clean.form);
      clean.message = [clean.message, extra.join(' | ')].filter(String).join('\n').slice(0, 3500);
      sh.appendRow(HEADERS.map(function (h) { return safeCell_(clean[h] || ''); }));
    } finally { lock.releaseLock(); }

    cache.put(minuteKey, String(g + 1), 120);
    for (var j = 0; j < keys.length; j++) {
      var hk = hash_(keys[j]);
      cache.put(hk, String(Number(cache.get(hk) || 0) + 1), PER_CONTACT_WINDOW);
    }

    if (NOTIFY_EMAIL) {
      try {
        MailApp.sendEmail(NOTIFY_EMAIL, 'New website enquiry: ' + clean.name,
          HEADERS.map(function (h) { return h + ': ' + (clean[h] || ''); }).join('\n'));
      } catch (m) { /* mail quota reached: the lead is already saved */ }
    }
    return reply_(true);
  } catch (err) {
    console.error(err);
    return reply_(false, 'server_error');
  }
}

function logScan_(d) {
  var code = str_(d.code, 40).toLowerCase();
  if (!/^[a-z0-9-]{3,40}$/.test(code)) return reply_(false, 'bad_code');
  var device = ['mobile', 'tablet', 'desktop'].indexOf(d.device) >= 0 ? d.device : 'other';
  var cache = CacheService.getScriptCache(), key = 's_' + Math.floor(Date.now() / 60000), n = Number(cache.get(key) || 0);
  if (n >= 600) return reply_(false, 'busy');
  cache.put(key, String(n + 1), 120);
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName('Scans') || ss.insertSheet('Scans');
  if (sh.getLastRow() === 0) sh.appendRow(['scanned_at', 'code', 'device']);
  sh.appendRow([new Date().toISOString(), code, device]);
  return reply_(true);
}

function doGet() { return reply_(true, 'alive'); }

function str_(v, max) {
  if (v === null || v === undefined) return '';
  return String(v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, max);
}

// Stop formula injection: a cell that starts with = + - @ (or tab/CR) is stored as text.
function safeCell_(v) {
  v = String(v);
  return /^[=+\-@\t\r]/.test(v) ? "'" + v : v;
}

function hash_(s) {
  var b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s);
  return 'r_' + Utilities.base64EncodeWebSafe(b).slice(0, 32);
}

function reply_(ok, code) {
  var o = { ok: !!ok };
  if (code) o[ok ? 'note' : 'error'] = code;
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
