// Walkie site: tiny progressive enhancements. Everything works without this file.
(function () {
  var header = document.querySelector('.site-header');
  function onScroll() {
    if (header) header.classList.toggle('scrolled', window.scrollY > 8);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Guide: the demo video is optional. Until assets/demo.mp4 exists, show a "coming soon" card.
  var demo = document.querySelector('.demo');
  var video = document.getElementById('demo-video');
  if (demo && video) {
    var none = function () { demo.classList.add('no-video'); };
    var source = video.querySelector('source');
    if (source) source.addEventListener('error', none);
    video.addEventListener('error', none);
    video.addEventListener('loadedmetadata', function () { demo.classList.remove('no-video'); });
    if (video.networkState === 3 /* NETWORK_NO_SOURCE */) none();
  }

  // Fade sections in as they scroll into view (CSS turns this off for reduced motion).
  var items = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    items.forEach(function (el) { el.classList.add('in'); });
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        io.unobserve(e.target);
      }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  items.forEach(function (el) { io.observe(el); });

})();
