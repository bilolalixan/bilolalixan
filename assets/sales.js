/* Sticky audit button on phones: hidden over the hero, the final call to
   action band and the footer, shown everywhere in between. */
(function () {
  var btn = document.querySelector('.sticky-cta');
  if (!btn || !('IntersectionObserver' in window)) return;
  var watch = document.querySelectorAll('.hero, .cta-band, #siteFooter');
  var seen = new Set();
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target); });
    btn.classList.toggle('on', seen.size === 0);
  });
  watch.forEach(function (el) { io.observe(el); });
})();
