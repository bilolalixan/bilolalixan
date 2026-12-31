/* AI Lead-to-Sales landing (/services/targeting).
   1. Calculator: an estimate of the funnel today and with the model, from
      the visitor's own numbers. Nothing leaves the page.
   2. Application form: posts to /api/lead (kind "partner"), which checks the
      fields again, keeps the honeypot and the "too fast" bot check, and sends
      the card to the team's Telegram group. Goals carry no personal data. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var lang = function () { return (window.I18N && window.I18N.lang) || document.documentElement.lang || 'ru'; };
  var msg = function (k) { var el = document.querySelector('#ltsMsg [data-k="' + k + '"]'); return el ? el.textContent : ''; };
  var fmt = function (n) {
    var s = Math.round(Math.abs(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, lang() === 'en' ? ',' : '\u00a0');
    return s;
  };
  var money = function (n, sign) { return (n < 0 ? '\u2212' : sign && n > 0 ? '+' : '') + '$' + fmt(n); };
  var num = function (n) { var r = Math.round(n * 10) / 10; return (Number.isInteger(r) ? fmt(r) : r.toFixed(1).replace('.', lang() === 'en' ? '.' : ',')); };

  /* ── Calculator ── */
  var calc = $('ltsCalc');
  if (calc) {
    var v = function (id) { var x = parseFloat(String($(id).value).replace(',', '.')); return isFinite(x) && x > 0 ? x : 0; };
    var pct = function (id) { return Math.min(v(id), 100) / 100; };
    var run = function () {
      var leads = v('c_leads'), conv = pct('c_conv'), check = v('c_check'), margin = v('c_margin');
      var ad = v('c_ad'), mgmt = v('c_mgmt');
      var ql0 = leads * pct('c_cur'), ql1 = leads * pct('c_mod');
      var pay0 = ql0 * conv, pay1 = ql1 * conv, payS = ql1 * pct('c_sens');
      // KPI only for counted qualified enquiries within the monthly limit;
      // the bonus only when the agreed target is reached and quality is met.
      var kpi = Math.min(ql1, v('c_limit')) * v('c_kpi');
      var bonus = $('c_bonusOn').checked && ql1 >= v('c_target') ? v('c_bonus') : 0;
      var cost0 = ad + mgmt, cost1 = ad + v('c_fix') + kpi + v('c_tech') + bonus;
      var c0 = pay0 * margin - cost0, c1 = pay1 * margin - cost1, cS = payS * margin - cost1;
      var gain = c1 - c0, extra = cost1 - cost0;
      $('o_pay0').textContent = num(pay0);
      $('o_pay1').textContent = num(pay1);
      $('o_rev').textContent = money((pay1 - pay0) * check, true);
      $('o_gain').textContent = money(gain, true);
      $('o_be').textContent = margin > 0 ? (extra > 0 ? Math.ceil(extra / margin - 1e-9) : 0) : '—';
      $('o_sensT').textContent = msg('sensTpl').replace('{x}', num(pct('c_sens') * 100));
      $('o_sensV').textContent = money(cS - c0, true);
      $('o_neg').hidden = gain >= 0;
    };
    // Keep the translated template once; the visible line is rebuilt from it.
    var tpl = document.createElement('span');
    tpl.setAttribute('data-k', 'sensTpl');
    tpl.textContent = $('o_sensT').textContent;
    $('ltsMsg').appendChild(tpl);
    calc.addEventListener('input', run);
    calc.addEventListener('change', run);
    run();
  }

  /* ── Application form ── */
  var form = $('ltsForm');
  if (!form) return;
  var COUNTER = 113189110;
  var goal = function (name) { if (typeof window.ym === 'function') window.ym(COUNTER, 'reachGoal', name, { service: 'targeting' }); };
  var started = Date.now(), touched = false, sending = false;
  form.addEventListener('input', function () {
    if (!touched) { touched = true; started = Math.min(started, Date.now()); goal('form_start'); }
  }, { once: false });

  var phone = $('f_phone');
  phone.addEventListener('focus', function () { if (!phone.value) phone.value = '+998 '; });
  phone.addEventListener('input', function () {
    var d = phone.value.replace(/\D/g, '');
    if (!d) { phone.value = ''; return; }
    if (!phone.value.trim().startsWith('+') && !d.startsWith('998')) d = '998' + d;
    if (d.startsWith('998')) {
      var r = d.slice(3, 12);
      phone.value = '+998 ' + [r.slice(0, 2), r.slice(2, 5), r.slice(5, 7), r.slice(7, 9)].filter(Boolean).join(' ');
    } else phone.value = '+' + d.slice(0, 15);
  });
  var phoneOk = function () {
    var d = phone.value.replace(/\D/g, '');
    return d.startsWith('998') ? d.length === 12 : d.length >= 9 && d.length <= 15;
  };
  var tgVal = function () { return $('f_tg').value.trim().replace(/^(https?:\/\/)?t\.me\//i, '').replace(/^@+/, ''); };

  var err = $('f_err');
  var mark = function (el, bad) { var box = el.closest('.lts-in, .lts-consent') || el; box.classList.toggle('bad', bad); if (bad) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid'); };
  var showErr = function (text) { err.textContent = text; err.hidden = !text; };

  var FIELDS = { name: 'f_name', company: 'f_company', product: 'f_product', check: 'f_check', leads: 'f_leads', budget: 'f_budget', team: 'f_team', phone: 'f_phone', telegram: 'f_tg', consent: 'f_consent' };
  function validate() {
    var bad = [];
    ['f_name', 'f_company', 'f_product', 'f_team'].forEach(function (id) { if ($(id).value.trim().length < 2) bad.push(id); });
    ['f_check', 'f_leads', 'f_budget'].forEach(function (id) { if (!$(id).value) bad.push(id); });
    if (!phoneOk()) bad.push('f_phone');
    var tg = tgVal();
    if (tg && !/^[A-Za-z0-9_]{4,32}$/.test(tg)) bad.push('f_tg');
    if (!$('f_consent').checked) bad.push('f_consent');
    Object.keys(FIELDS).forEach(function (k) { mark($(FIELDS[k]), bad.indexOf(FIELDS[k]) > -1); });
    if (bad.length) {
      showErr(bad.length === 1 && bad[0] === 'f_phone' ? msg('phone') : bad.length === 1 && bad[0] === 'f_tg' ? msg('tg') : msg('err'));
      $(bad[0]).focus();
      return false;
    }
    showErr('');
    return true;
  }
  form.addEventListener('change', function (e) { if (e.target.closest('.bad')) mark(e.target, false); });

  function source() {
    var q = new URLSearchParams(location.search);
    var utm = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].map(function (k) { return q.get(k); }).filter(Boolean).join(' / ');
    if (utm) return utm;
    try { var r = document.referrer && new URL(document.referrer); if (r && r.host !== location.host) return r.host; } catch (_) {}
    return '';
  }

  var btn = $('f_submit'), btnLabel = btn.querySelector('span');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (sending || !validate()) return;
    sending = true; btn.disabled = true;
    var label = btnLabel.textContent; btnLabel.textContent = msg('sending');
    var body = {
      kind: 'partner', service: 'targeting', lang: lang(),
      name: $('f_name').value, company: $('f_company').value, product: $('f_product').value,
      check: $('f_check').value, leads: $('f_leads').value, budget: $('f_budget').value,
      team: $('f_team').value, phone: phone.value, telegram: tgVal(), consent: $('f_consent').checked,
      source: source(), hp: $('f_hp').value, elapsed: Date.now() - started,
    };
    fetch('/api/lead', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (res) { return res.json().catch(function () { return { ok: false }; }); })
      .then(function (data) {
        if (!data.ok) {
          if (data.error === 'invalid' && data.fields) {
            data.fields.forEach(function (f) { if (FIELDS[f]) mark($(FIELDS[f]), true); });
            showErr(msg('err'));
            return;
          }
          throw new Error('failed');
        }
        goal('lead_sent');
        if (typeof window.fbq === 'function') window.fbq('track', 'Lead', { content_name: 'targeting' });
        form.hidden = true;
        $('f_ok').hidden = false;
        $('f_ok').focus();
      })
      .catch(function () { showErr(msg('net')); })
      .then(function () { sending = false; btn.disabled = false; btnLabel.textContent = label; });
  });
})();
