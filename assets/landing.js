/* Service landing pages (/services/website-development, /services/targeting).
   1. Adds this page's service and the visit's UTM tags to the /booking links,
      so a lead from an ad campaign keeps its page and source.
   2. Sends click goals to the site's existing Yandex Metrica counter:
      cta_click (booking buttons and on-page application links), phone_click (tel: links) and
      messenger_click (Telegram links). Parameters hold only the page and the
      button position, never personal data. */
(function () {
  var COUNTER = 113189110;
  var landing = document.body.getAttribute('data-landing') || '';
  var KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];

  // Every /booking link (the footer's too) names this page as the service.
  var q = new URLSearchParams(location.search);
  var utm = KEYS.filter(function (k) { return q.get(k); });
  document.querySelectorAll('a[href*="/booking"]').forEach(function (a) {
    var u = new URL(a.getAttribute('href'), location.origin);
    if (landing && !u.searchParams.get('service')) u.searchParams.set('service', landing);
    utm.forEach(function (k) { u.searchParams.set(k, q.get(k)); });
    a.setAttribute('href', u.pathname + u.search + u.hash);
  });

  // Footer language links point to a bare path; keep the UTM tags when switching.
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-lang-link]');
    if (!a || !utm.length) return;
    var u = new URL(a.getAttribute('href'), location.origin);
    utm.forEach(function (k) { u.searchParams.set(k, q.get(k)); });
    a.setAttribute('href', u.pathname + u.search + u.hash);
  }, true);
  function goal(name, params) {
    if (typeof window.ym === 'function') window.ym(COUNTER, 'reachGoal', name, params);
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var href = a.getAttribute('href');
    if (/\/booking/.test(href) || href === '#ariza') goal('cta_click', { landing: landing, place: a.getAttribute('data-place') || 'link' });
    else if (/^tel:/.test(href)) goal('phone_click', { landing: landing });
    else if (/t\.me\//.test(href)) goal('messenger_click', { landing: landing });
  });
})();
