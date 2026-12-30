/* EMA-X preview — interactions */
(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* header state */
  var hdr = document.querySelector('.hdr');
  var onScroll = function () {
    if (!hdr) return;
    hdr.classList.toggle('is-stuck', window.scrollY > 24);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* mobile nav */
  var burger = document.querySelector('.burger');
  var nav = document.querySelector('.nav');
  if (burger && nav) {
    burger.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.body.style.overflow = open ? 'hidden' : '';
    });
    nav.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        nav.classList.remove('is-open');
        burger.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      });
    });
  }

  /* scroll reveals */
  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && items.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* the cut: drag to reveal the engine */
  document.querySelectorAll('[data-cut]').forEach(function (cut) {
    var bar = cut.querySelector('.cut__bar');
    var engineTag = cut.querySelector('.cut__tag--engine');
    var faceTag = cut.querySelector('.cut__tag--face');
    var dragging = false;
    var touched = false;
    var auto = null;

    function setX(pct, silent) {
      pct = Math.max(6, Math.min(94, pct));
      cut.style.setProperty('--x', pct + '%');
      if (bar) bar.setAttribute('aria-valuenow', Math.round(pct));
      if (engineTag) engineTag.style.opacity = pct < 24 ? 0.25 : 1;
      if (faceTag) faceTag.style.opacity = pct > 76 ? 0.25 : 1;
      if (!silent && !touched) {
        touched = true;
        cut.classList.add('is-touched');
      }
    }

    function fromEvent(e) {
      var r = cut.getBoundingClientRect();
      var x = (e.touches ? e.touches[0].clientX : e.clientX) - r.left;
      return (x / r.width) * 100;
    }

    function down(e) {
      dragging = true;
      if (auto) { clearInterval(auto); auto = null; }
      setX(fromEvent(e));
      if (cut.setPointerCapture && e.pointerId != null) {
        try { cut.setPointerCapture(e.pointerId); } catch (err) {}
      }
    }
    function move(e) {
      if (!dragging) return;
      setX(fromEvent(e));
      if (e.cancelable && e.pointerType === 'mouse') e.preventDefault();
    }
    function up() { dragging = false; }

    cut.addEventListener('pointerdown', down);
    cut.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);

    if (bar) {
      bar.addEventListener('keydown', function (e) {
        var cur = parseFloat(bar.getAttribute('aria-valuenow') || '50');
        if (e.key === 'ArrowLeft') { setX(cur - 4); e.preventDefault(); }
        if (e.key === 'ArrowRight') { setX(cur + 4); e.preventDefault(); }
        if (e.key === 'Home') { setX(8); e.preventDefault(); }
        if (e.key === 'End') { setX(92); e.preventDefault(); }
      });
    }

    /* opening move: slide the cut open once the panel is on screen */
    setX(46, true);
    var started = false;
    function play() {
      if (started || reduce) return;
      started = true;
      var pos = 100, target = 46, step = 0;
      setX(100, true);
      auto = setInterval(function () {
        step++;
        pos += (target - pos) * 0.16;
        setX(pos, true);
        if (Math.abs(pos - target) < 0.6 || step > 90) {
          clearInterval(auto); auto = null;
          cut.classList.remove('is-touched');
        }
      }, 16);
    }
    if ('IntersectionObserver' in window) {
      var cio = new IntersectionObserver(function (es) {
        es.forEach(function (en) { if (en.isIntersecting) { play(); cio.disconnect(); } });
      }, { threshold: 0.35 });
      cio.observe(cut);
    } else { play(); }
  });

  /* hover preview on the work index */
  var peek = document.querySelector('.peek');
  if (peek && window.matchMedia('(hover: hover)').matches) {
    var peekImg = peek.querySelector('img');
    document.querySelectorAll('.row[data-img]').forEach(function (row) {
      row.addEventListener('mouseenter', function () {
        peekImg.src = row.getAttribute('data-img');
        peek.classList.add('is-on');
      });
      row.addEventListener('mouseleave', function () { peek.classList.remove('is-on'); });
      row.addEventListener('mousemove', function (e) {
        peek.style.left = e.clientX + 'px';
        peek.style.top = e.clientY + 'px';
      });
    });
  }

  /* cursor */
  var cur = document.querySelector('.cur');
  if (cur && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    var cx = 0, cy = 0, tx = 0, ty = 0;
    window.addEventListener('mousemove', function (e) {
      tx = e.clientX; ty = e.clientY;
      var t = e.target;
      var hot = t.closest && t.closest('a, button, .row, .cut');
      cur.classList.toggle('is-big', !!hot);
    });
    (function loop() {
      cx += (tx - cx) * 0.18;
      cy += (ty - cy) * 0.18;
      cur.style.transform = 'translate(' + cx + 'px,' + cy + 'px) translate(-50%,-50%)';
      requestAnimationFrame(loop);
    })();
  } else if (cur) {
    cur.style.display = 'none';
  }

  /* count up */
  var nums = document.querySelectorAll('[data-count]');
  if (nums.length && 'IntersectionObserver' in window && !reduce) {
    var nio = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target;
        var end = parseFloat(el.getAttribute('data-count'));
        var suffix = el.getAttribute('data-suffix') || '';
        var t0 = performance.now();
        var dur = 1200;
        (function tick(now) {
          var p = Math.min(1, (now - t0) / dur);
          var v = Math.round(end * (1 - Math.pow(1 - p, 3)));
          el.textContent = v + suffix;
          if (p < 1) requestAnimationFrame(tick);
        })(t0);
        nio.unobserve(el);
      });
    }, { threshold: 0.5 });
    nums.forEach(function (el) { nio.observe(el); });
  }

  /* work filter */
  var filters = document.querySelectorAll('[data-filter]');
  if (filters.length) {
    filters.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-filter');
        filters.forEach(function (b) { b.classList.toggle('is-on', b === btn); });
        document.querySelectorAll('.row[data-kind]').forEach(function (row) {
          var kinds = row.getAttribute('data-kind').split(' ');
          row.style.display = (key === 'all' || kinds.indexOf(key) > -1) ? '' : 'none';
        });
      });
    });
  }

  /* contact form -> mailto */
  var form = document.querySelector('[data-mailto]');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var to = form.getAttribute('data-mailto');
      var name = (form.querySelector('[name=name]') || {}).value || '';
      var from = (form.querySelector('[name=email]') || {}).value || '';
      var msg = (form.querySelector('[name=message]') || {}).value || '';
      var subject = form.getAttribute('data-subject') || 'Website';
      var body = msg + '\n\n— ' + name + (from ? ' (' + from + ')' : '');
      window.location.href = 'mailto:' + to + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    });
  }
})();
