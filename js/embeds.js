// Lazy-inject the HighLevel calendar + form when #book gets near the viewport.
// (form_embed.js parks iframes at left:-9999px until they report a height, so native loading="lazy" never fires.)
(function () {
  var done = false;
  function load() {
    if (done) return; done = true;
    document.querySelectorAll('template[data-embed]').forEach(function (t) { t.replaceWith(t.content.cloneNode(true)); });
    var s = document.createElement('script'); s.src = 'https://link.msgsndr.com/js/form_embed.js'; document.body.appendChild(s);
  }
  var b = document.getElementById('book');
  if ('IntersectionObserver' in window && b) {
    var io = new IntersectionObserver(function (e) { if (e.some(function (x) { return x.isIntersecting; })) { io.disconnect(); load(); } }, { rootMargin: '1200px 0px' });
    io.observe(b);
  } else { load(); }
  document.querySelectorAll('a[href="#book"]').forEach(function (a) { a.addEventListener('click', load); });
  if (location.hash === '#book') load();
})();
