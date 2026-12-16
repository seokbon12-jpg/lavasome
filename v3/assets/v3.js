/* LAVASOME v3 — 공통 인터랙션
   헤더(스크롤 방향에 따라 숨김/고정, 어두운 첫 화면 위 흰 글자), 모바일 메뉴,
   언어 목록, 줄 단위 텍스트 리빌, 요소 리빌. 라이브러리 없음. */
(function () {
  'use strict';
  var d = document, w = window;
  var reduced = w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  w.LV = { reduced: reduced };

  /* ── 헤더 ── */
  var hdr = d.querySelector('[data-hdr]');
  if (hdr) {
    var lastY = w.scrollY, darkEls = [].slice.call(d.querySelectorAll('[data-hdr-dark]'));
    var onScroll = function () {
      var y = w.scrollY;
      hdr.classList.toggle('is-solid', y > 40);
      if (!d.body.classList.contains('menu-open')) {
        hdr.classList.toggle('is-hidden', y > 320 && y > lastY + 2);
        if (y < lastY - 2) hdr.classList.remove('is-hidden');
      }
      lastY = y;
      // 헤더 아래에 어두운 섹션이 있으면 흰 글자
      var mid = 30, onDark = false;
      for (var i = 0; i < darkEls.length; i++) {
        if (darkEls[i].getAttribute('data-hdr-dark') === 'off') continue;
        var r = darkEls[i].getBoundingClientRect();
        if (r.top <= mid && r.bottom >= mid) { onDark = true; break; }
      }
      hdr.classList.toggle('on-dark', onDark);
    };
    onScroll();
    addEventListener('scroll', onScroll, { passive: true });
    w.LV.updateHeader = onScroll; // 히어로 슬라이드 톤이 바뀔 때 호출
    hdr.addEventListener('focusin', function () { hdr.classList.remove('is-hidden'); });
  }

  /* ── 모바일 메뉴 ── */
  var mbtn = d.querySelector('[data-menu-btn]'), mnav = d.getElementById('mnav');
  if (mbtn && mnav) {
    var setMenu = function (open) {
      mbtn.setAttribute('aria-expanded', open);
      mbtn.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
      mnav.classList.toggle('is-open', open);
      mnav.toggleAttribute('inert', !open);
      d.body.classList.toggle('menu-open', open);
      if (open) hdr && hdr.classList.remove('is-hidden');
    };
    mnav.setAttribute('inert', '');
    mbtn.addEventListener('click', function () { setMenu(mbtn.getAttribute('aria-expanded') !== 'true'); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && mnav.classList.contains('is-open')) { setMenu(false); mbtn.focus(); } });
    mnav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    w.matchMedia('(min-width: 961px)').addEventListener('change', function (m) { if (m.matches) setMenu(false); });
  }

  /* ── 언어 목록 ── */
  [].forEach.call(d.querySelectorAll('[data-lang]'), function (lang) {
    d.addEventListener('click', function (e) { if (lang.open && !lang.contains(e.target)) lang.open = false; });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && lang.open) { lang.open = false; lang.querySelector('summary').focus(); } });
  });

  /* ── 줄 나누기: [data-split] 의 <br> 기준 ── */
  [].forEach.call(d.querySelectorAll('[data-split]'), function (el) {
    var parts = el.innerHTML.split(/<br\s*\/?>/i);
    el.innerHTML = parts.map(function (p, i) {
      return '<span class="ln"><span class="ln__i" style="--i:' + i + '">' + p.trim() + '</span></span>';
    }).join('');
    if (!el.hasAttribute('data-rv')) el.setAttribute('data-rv-split', '');
  });

  /* ── 리빌 ── */
  var targets = [].slice.call(d.querySelectorAll('[data-rv], [data-rv-split]'));
  targets.forEach(function (el) {
    var dl = el.getAttribute('data-delay');
    if (dl) el.style.setProperty('--d', dl + 'ms');
  });
  if (reduced || !('IntersectionObserver' in w)) {
    targets.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    targets.forEach(function (el) { io.observe(el); });
    // 앵커 점프 직후 화면 안 요소 즉시 표시
    var sync = function () {
      var vh = w.innerHeight;
      targets.forEach(function (el) { var r = el.getBoundingClientRect(); if (r.top < vh && r.bottom > 0) el.classList.add('is-in'); });
    };
    addEventListener('hashchange', sync);
    if (location.hash) setTimeout(sync, 80);
  }

  /* ── 연도 ── */
  [].forEach.call(d.querySelectorAll('[data-year]'), function (el) { el.textContent = new Date().getFullYear(); });
})();
