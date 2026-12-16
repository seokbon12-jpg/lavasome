/* LAVASOME v3 — 홈 인터랙션
   1) 메인 배너  2) 제품 가로 스크롤  3) 원료 이름 위 샬레 따라오기  4) 사진 시차
   현무암 3D 장면은 stone3d.js(모듈)가 맡는다. */
(function () {
  'use strict';
  var d = document, w = window;
  var reduced = w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = !!(w.gsap && w.ScrollTrigger);
  if (hasGsap) gsap.registerPlugin(ScrollTrigger);

  /* ── 1. 메인 배너 ── */
  var hero = d.querySelector('[data-hero]');
  if (hero) {
    var slides = [].slice.call(hero.querySelectorAll('.hs'));
    var tabs = [].slice.call(hero.querySelectorAll('[data-hero-tab]'));
    var playBtn = hero.querySelector('[data-hero-play]');
    var video = hero.querySelector('[data-hero-video]');
    var DUR = 7000, cur = 0, t0 = performance.now(), elapsed = 0;
    var paused = reduced, hold = false, raf;

    var setTone = function () {
      var tone = slides[cur].getAttribute('data-tone');
      hero.setAttribute('data-tone', tone);
      hero.setAttribute('data-hdr-dark', tone === 'dark' ? '' : 'off');
      w.LV && w.LV.updateHeader && w.LV.updateHeader();
    };
    var go = function (n, user) {
      n = (n + slides.length) % slides.length;
      if (n === cur) return;
      var prev = slides[cur];
      prev.classList.add('is-leaving');
      prev.classList.remove('is-active');
      setTimeout(function () { prev.classList.remove('is-leaving'); }, 1300);
      cur = n;
      slides.forEach(function (s, i) {
        var on = i === cur;
        s.classList.toggle('is-active', on);
        s.setAttribute('aria-hidden', on ? 'false' : 'true');
        [].forEach.call(s.querySelectorAll('a, button'), function (el) { el.tabIndex = on ? 0 : -1; });
      });
      tabs.forEach(function (t, i) { t.setAttribute('aria-selected', i === cur); t.style.setProperty('--p', 0); });
      if (video) { if (cur === 0) { video.currentTime = 0; video.play().catch(function () {}); } else setTimeout(function () { video.pause(); }, 1300); }
      elapsed = 0; t0 = performance.now();
      setTone();
    };
    var tick = function (now) {
      if (!paused && !hold && !d.hidden) {
        elapsed += now - t0;
        if (elapsed >= DUR) go(cur + 1);
      }
      t0 = now;
      var tab = tabs[cur];
      if (tab) tab.querySelector('b').style.transform = 'scaleX(' + Math.min(1, elapsed / DUR) + ')';
      raf = requestAnimationFrame(tick);
    };
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { go(i, true); });
      t.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          var n = (i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
          tabs[n].focus(); go(n, true);
        }
      });
    });
    var setPaused = function (p) {
      paused = p;
      hero.classList.toggle('is-paused', p);
      playBtn.setAttribute('aria-label', p ? '자동 넘김 시작' : '자동 넘김 멈추기');
      if (video && cur === 0) { if (p && reduced) video.pause(); }
    };
    playBtn.addEventListener('click', function () { setPaused(!paused); });
    hero.addEventListener('mouseenter', function () { hold = true; });
    hero.addEventListener('mouseleave', function () { hold = false; });
    hero.addEventListener('focusin', function () { hold = true; });
    hero.addEventListener('focusout', function () { hold = false; });
    setPaused(paused);
    setTone();
    slides.forEach(function (s, i) { if (i) [].forEach.call(s.querySelectorAll('a, button'), function (el) { el.tabIndex = -1; }); });
    // 첫 장면 글자 등장
    if (!reduced) {
      hero.classList.add('is-booting');
      requestAnimationFrame(function () { requestAnimationFrame(function () { hero.classList.remove('is-booting'); }); });
    }
    if (video) {
      if (reduced) video.removeAttribute('autoplay');
      else video.play().catch(function () {});
    }
    raf = requestAnimationFrame(tick);

    // 쿠폰 기울기
    var tks = hero.querySelector('[data-tilt]');
    if (tks && !reduced && w.matchMedia('(hover: hover)').matches) {
      var cards = [].slice.call(tks.children);
      hero.addEventListener('pointermove', function (e) {
        if (cur !== 2) return;
        var r = hero.getBoundingClientRect();
        var nx = (e.clientX - r.left) / r.width - .5, ny = (e.clientY - r.top) / r.height - .5;
        tks.classList.add('is-tilting');
        cards.forEach(function (c, i) {
          var depth = (i + 1) * 10;
          c.style.transform = 'translate(calc(var(--x) + ' + (nx * depth) + 'px), calc(var(--y) + ' + (ny * depth) + 'px)) rotate(var(--r)) rotateY(' + (nx * 14) + 'deg) rotateX(' + (-ny * 10) + 'deg)';
        });
      });
      hero.addEventListener('pointerleave', function () { cards.forEach(function (c) { c.style.transform = ''; }); });
    }

    // 배너를 벗어나면 영상 멈춤(배터리)
    if (video && 'IntersectionObserver' in w) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (!e.isIntersecting) video.pause(); else if (cur === 0 && !reduced) video.play().catch(function () {}); });
      }).observe(hero);
    }
  }

  /* ── 2. 제품 가로 스크롤 ── */
  var line = d.querySelector('[data-line]');
  if (line) {
    var view = line.querySelector('[data-line-view]');
    var track = line.querySelector('[data-line-track]');
    var bar = line.querySelector('[data-line-bar]');
    var setBar = function (p) { bar.parentNode.parentNode.style.setProperty('--p', Math.max(.08, p)); bar.style.transform = 'scaleX(' + Math.max(.08, p) + ')'; };
    if (hasGsap && !reduced) {
      var mm = gsap.matchMedia();
      mm.add('(min-width: 961px)', function () {
        line.classList.add('is-pinned');
        var dist = function () {
          var last = track.lastElementChild, pad = parseFloat(getComputedStyle(track).paddingLeft) || 0;
          return Math.max(0, last.getBoundingClientRect().right - track.getBoundingClientRect().left + pad - w.innerWidth);
        };
        var tween = gsap.to(track, {
          x: function () { return -dist(); }, ease: 'none',
          scrollTrigger: {
            trigger: line, start: 'top top', end: function () { return '+=' + dist(); },
            pin: line.querySelector('.line__pin'), scrub: .6, invalidateOnRefresh: true,
            onUpdate: function (st) { setBar(st.progress); }
          }
        });
        // 숫자는 사진보다 살짝 빨리 — 깊이감
        var figs = track.querySelectorAll('.pc__val');
        var figTween = gsap.fromTo(figs, { xPercent: 0 }, { xPercent: -14, ease: 'none', scrollTrigger: { trigger: line, start: 'top top', end: function () { return '+=' + dist(); }, scrub: .6, invalidateOnRefresh: true } });
        // 키보드: 카드에 포커스가 가면 그 위치로 스크롤
        var onFocus = function (e) {
          var li = e.target.closest('.pc'); if (!li) return;
          var st = tween.scrollTrigger, idx = [].indexOf.call(track.children, li);
          var p = idx / (track.children.length - 1);
          w.scrollTo({ top: st.start + (st.end - st.start) * p, behavior: 'auto' });
        };
        track.addEventListener('focusin', onFocus);
        return function () { line.classList.remove('is-pinned'); track.removeEventListener('focusin', onFocus); gsap.set(track, { x: 0 }); gsap.set(figs, { xPercent: 0 }); figTween.kill(); };
      });
    }
    view.addEventListener('scroll', function () {
      if (line.classList.contains('is-pinned')) return;
      var max = view.scrollWidth - view.clientWidth;
      setBar(max > 0 ? view.scrollLeft / max : 0);
    }, { passive: true });
    setBar(0);
  }

  /* ── 3. 원료: 이름 위에서 샬레가 커서를 따라온다 ── */
  var ingr = d.querySelector('[data-ingr]');
  var flt = d.querySelector('[data-ingr-float]');
  if (ingr && flt && w.matchMedia('(hover: hover) and (min-width: 961px)').matches) {
    var img = flt.querySelector('img');
    var tx = 0, ty = 0, x = 0, y = 0, on = false, fr;
    var loop = function () {
      x += (tx - x) * (reduced ? 1 : .16); y += (ty - y) * (reduced ? 1 : .16);
      flt.style.setProperty('--fx', x + 'px'); flt.style.setProperty('--fy', y + 'px');
      if (on || Math.abs(tx - x) > .5) fr = requestAnimationFrame(loop); else fr = null;
    };
    [].forEach.call(ingr.querySelectorAll('[data-img]'), function (a) {
      a.addEventListener('pointerenter', function (e) {
        img.src = a.getAttribute('data-img');
        if (!on) { x = tx = e.clientX; y = ty = e.clientY; }
        on = true; flt.classList.add('is-on');
        if (!fr) fr = requestAnimationFrame(loop);
      });
      a.addEventListener('pointerleave', function () { on = false; flt.classList.remove('is-on'); });
    });
    ingr.addEventListener('pointermove', function (e) { tx = e.clientX; ty = e.clientY; });
    // 미리 받아 두기
    [].forEach.call(ingr.querySelectorAll('[data-img]'), function (a) { var i = new Image(); i.src = a.getAttribute('data-img'); });
  }

  /* ── 4. 사진 시차 ── */
  if (hasGsap && !reduced) {
    [].forEach.call(d.querySelectorAll('[data-parallax]'), function (el) {
      gsap.fromTo(el, { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: el.parentNode, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  }
})();
