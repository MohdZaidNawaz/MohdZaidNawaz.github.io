// Walkie site: tiny progressive enhancements. Everything works without this file.
(function () {
  var header = document.querySelector('.site-header');
  function onScroll() {
    if (header) header.classList.toggle('scrolled', window.scrollY > 8);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Phone menu: close after a tap on a link, a tap outside, or Escape.
  var menu = document.querySelector('.menu');
  if (menu) {
    document.addEventListener('click', function (e) {
      if (menu.open && (!menu.contains(e.target) || e.target.closest('.menu-list a'))) menu.open = false;
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); }
    });
  }

  // Home page: press and hold the button on the phone. Only an animation: it never uses the microphone.
  var btn = document.getElementById('try-btn');
  if (btn) {
    var phone = document.getElementById('phone');
    var hint = document.getElementById('try-hint');
    var heard = document.getElementById('heard-card');
    var started = 0, tick = 0, later = [];
    var idle = 'Try it: press and hold';
    hint.textContent = idle;
    var after = function (ms, fn) { later.push(setTimeout(fn, ms)); };
    var start = function () {
      if (started) return;
      later.forEach(clearTimeout); later = [];
      started = Date.now();
      phone.classList.remove('sent'); heard.classList.remove('pop');
      phone.classList.add('rec');
      hint.textContent = 'Talking… let go to send';
      tick = setInterval(function () {
        var s = Math.floor((Date.now() - started) / 1000);
        if (s >= 1) hint.textContent = 'Talking… 0:' + (s < 10 ? '0' : '') + s;
        if (s >= 30) stop();
      }, 250);
    };
    var stop = function () {
      if (!started) return;
      var held = Date.now() - started;
      started = 0; clearInterval(tick);
      phone.classList.remove('rec');
      if (held < 350) { hint.textContent = 'Hold it a little longer'; after(1800, function () { hint.textContent = idle; }); return; }
      phone.classList.add('sent');
      hint.textContent = 'Sent to Mom and Team';
      after(700, function () { heard.classList.add('pop'); hint.textContent = 'Mom heard it'; });
      after(3200, function () { phone.classList.remove('sent'); heard.classList.remove('pop'); hint.textContent = idle; });
    };
    btn.addEventListener('pointerdown', function (e) {
      if (e.button) return;
      if (btn.setPointerCapture) btn.setPointerCapture(e.pointerId);
      start();
    });
    ['pointerup', 'pointercancel', 'lostpointercapture', 'blur'].forEach(function (t) { btn.addEventListener(t, stop); });
    btn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    btn.addEventListener('keydown', function (e) {
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) start(); }
    });
    btn.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') stop(); });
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
