/* LAVASOME v3 — 제품 페이지
   1) 제품 종류 거르기(전체 · 앰플 · 클렌저 · 선케어): 빠지는 행은 흐려지며 접히고, 남는 행은 차례로 떠오른다.
   2) 핵심 수치 세기: 화면에 들어오면 0에서 실제 함량까지 올라간다(읽기 도구에는 처음부터 최종값).
   3) 스크롤 시차: 사진은 판 안에서 천천히, 숫자는 옆으로 살짝 흐른다. GSAP 가 없거나 동작 줄이기면 생략. */
(function () {
  'use strict';
  var d = document, w = window;
  var reduced = w.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── 1) 거르기 ── */
  var root = d.querySelector('[data-filter-root]');
  if (root) {
    var btns = [].slice.call(root.querySelectorAll('[data-filter]'));
    var rows = [].slice.call(root.querySelectorAll('.pr'));
    var status = root.querySelector('[data-filter-status]');
    var list = root.querySelector('.plx__list');
    var busy = false;

    var apply = function (cat, label) {
      if (busy) return;
      var show = rows.filter(function (r) { return cat === 'all' || r.dataset.cat === cat; });
      var leaving = rows.filter(function (r) { return !r.hidden && show.indexOf(r) < 0; });
      btns.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.filter === cat); });
      if (status) status.textContent = label + ' ' + show.length + '개 제품';

      var swap = function () {
        rows.forEach(function (r) { r.hidden = show.indexOf(r) < 0; r.classList.remove('is-enter'); });
        // 레이아웃을 다시 번갈아 배치 (A/B)
        show.forEach(function (r, i) {
          if (!r.classList.contains('pr--feat')) {
            r.classList.toggle('pr--a', i % 2 === 0);
            r.classList.toggle('pr--b', i % 2 === 1);
          }
          if (!reduced) { r.style.setProperty('--k', i); void r.offsetWidth; r.classList.add('is-enter'); }
          // 걸러진 뒤 보이는 행의 리빌/숫자는 바로 완료 상태로
          [].forEach.call(r.querySelectorAll('[data-rv]'), function (el) { el.classList.add('is-in'); });
        });
        // 목록 머리로 부드럽게 이동(목록이 화면 위로 지나갔을 때만)
        var top = list.getBoundingClientRect().top;
        if (top < 0) w.scrollTo({ top: w.scrollY + top - 90, behavior: reduced ? 'auto' : 'smooth' });
        if (w.ScrollTrigger) w.ScrollTrigger.refresh();
        busy = false;
      };

      if (reduced || !leaving.length || !leaving[0].animate) { swap(); return; }
      busy = true;
      var anims = leaving.map(function (r) {
        return r.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-16px)' }],
          { duration: 320, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' });
      });
      Promise.all(anims.map(function (a) { return a.finished; })).then(function () {
        anims.forEach(function (a) { a.cancel(); });
        swap();
      });
    };

    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        if (b.getAttribute('aria-pressed') === 'true') return;
        apply(b.dataset.filter, b.firstChild.textContent.trim());
      });
    });

    // 선반이나 다른 페이지의 #앵커로 왔는데 그 제품이 걸러져 있으면 전체로 되돌린다
    var reveal = function () {
      var t = location.hash && d.getElementById(location.hash.slice(1));
      if (t && t.classList.contains('pr') && t.hidden) apply('all', '전체');
    };
    addEventListener('hashchange', reveal);
  }

  /* ── 2) 숫자 세기 ── */
  var nums = [].slice.call(d.querySelectorAll('.pr__num[data-count]'));
  var fmt = function (v, dec) {
    return dec ? v.toFixed(dec) : Math.round(v).toLocaleString('en-US');
  };
  if (!reduced && 'IntersectionObserver' in w) {
    // 첫 화면 아래에 있는 숫자만 0으로 내려 두고, 들어올 때 센다(첫 화면 안의 숫자는 바로 센다)
    nums.forEach(function (el) { el.dataset.final = el.textContent; el.textContent = fmt(0, +el.dataset.dec); });
    addEventListener('beforeprint', function () { nums.forEach(function (el) { el.textContent = el.dataset.final; }); });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        var el = e.target, to = +el.dataset.count, dec = +el.dataset.dec, t0 = performance.now(), dur = 1600;
        var tick = function (t) {
          var p = Math.min(1, (t - t0) / dur), k = 1 - Math.pow(1 - p, 4);
          el.textContent = fmt(to * k, dec);
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
    }, { threshold: 0.35 });
    nums.forEach(function (el) { io.observe(el); });
  }

  /* ── 3) 스크롤 시차 ── */
  if (!reduced && w.gsap && w.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    [].forEach.call(d.querySelectorAll('.pr'), function (r) {
      var img = r.querySelector('.pr__shot img'), num = r.querySelector('.pr__figin');
      var dir = r.classList.contains('pr--b') ? 1 : -1;
      gsap.fromTo(img, { '--py': '-5%' }, { '--py': '5%', ease: 'none', scrollTrigger: { trigger: r, start: 'top bottom', end: 'bottom top', scrub: true } });
      if (num && w.matchMedia('(min-width: 961px)').matches) {
        gsap.fromTo(num, { '--fx': (dir * -28) + 'px' }, { '--fx': (dir * 28) + 'px', ease: 'none', scrollTrigger: { trigger: r, start: 'top bottom', end: 'bottom top', scrub: true } });
      }
    });
  }
})();
