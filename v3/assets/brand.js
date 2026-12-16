/* LAVASOME v3 — 브랜드 스토리 인터랙션
   1. 히어로: 스크롤에 따라 사진이 천천히 다가온다
   2. Origin: 오른쪽 장이 화면 가운데를 지나면 왼쪽 사진이 바뀐다(넓은 화면)
   3. Ingredients: 섹션 고정 + 스크롤로 샬레 일곱 개를 차례로(GSAP ScrollTrigger)
   4. Skin science: 섹션 진행도로 상자 프레임을 그린다
   5. Journey: 넓은 화면에서 섹션 고정 + 가로 흐름, 그 밖에는 손가락 스와이프
   동작 줄이기면 2·3·5 는 켜지지 않고 정적인 목록이 된다. 4 는 마지막 프레임 한 장. */
(function () {
  'use strict';
  var d = document, w = window;
  var reduced = w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = !!(w.gsap && w.ScrollTrigger);
  if (hasGsap) gsap.registerPlugin(ScrollTrigger);
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  /* 섹션 진행도 0→1 : 섹션 위끝이 화면 위에 닿을 때 0, 아래끝이 화면 아래에 닿을 때 1 */
  function progressOf(el) {
    var r = el.getBoundingClientRect(), span = r.height - w.innerHeight;
    return span > 0 ? clamp(-r.top / span, 0, 1) : (r.top < 0 ? 1 : 0);
  }

  /* ── 1. 히어로 ─────────────────────────────── */
  var bh = d.querySelector('[data-bh]'), bhImg = d.querySelector('[data-bh-img]');
  if (bh && bhImg && !reduced) {
    var bhTick = function () {
      var r = bh.getBoundingClientRect();
      if (r.bottom < 0) return;
      var p = clamp(-r.top / r.height, 0, 1);
      bhImg.style.transform = 'scale(' + (1.06 + p * .14) + ') translateY(' + (p * 6) + '%)';
    };
    bhTick();
    addEventListener('scroll', bhTick, { passive: true });
  }

  /* ── 2. Origin ─────────────────────────────── */
  var og = d.querySelector('[data-og]');
  var ogWide = w.matchMedia('(min-width: 961px) and (min-height: 600px)');
  if (og && !reduced && 'IntersectionObserver' in w) {
    var steps = [].slice.call(og.querySelectorAll('[data-og-step]'));
    var imgs = [].slice.call(og.querySelectorAll('[data-og-img]'));
    var cap = og.querySelector('[data-og-cap]');
    var cur = 0;
    var setOg = function (i) {
      if (i === cur) return;
      imgs.forEach(function (im, k) {
        im.classList.toggle('is-prev', k === cur);
        im.classList.toggle('is-on', k === i);
      });
      steps.forEach(function (s, k) { s.classList.toggle('is-on', k === i); });
      if (cap) cap.textContent = steps[i].getAttribute('data-cap');
      cur = i;
    };
    var ogIo = new IntersectionObserver(function (ents) {
      ents.forEach(function (e) { if (e.isIntersecting) setOg(+e.target.getAttribute('data-og-step')); });
    }, { rootMargin: '-45% 0px -45% 0px' });
    var ogApply = function () {
      var on = ogWide.matches;
      og.classList.toggle('is-live', on);
      if (on) { steps[0].classList.add('is-on'); steps.forEach(function (s) { ogIo.observe(s); }); }
      else { ogIo.disconnect(); }
    };
    ogApply();
    ogWide.addEventListener('change', ogApply);
  }

  /* ── 3. Ingredients ────────────────────────── */
  var ig = d.querySelector('[data-ig]');
  if (ig && hasGsap && !reduced && w.innerHeight >= 560) {
    var items = [].slice.call(ig.querySelectorAll('.spx__it'));
    var idx = ig.querySelector('[data-ig-idx]');
    var btns = idx ? [].slice.call(idx.querySelectorAll('button')) : [];
    var arc = ig.querySelector('[data-ig-arc]');
    var ring = ig.querySelector('.ig__ring');
    var n = items.length, now = -1, st;
    ig.classList.add('is-seq');
    if (idx) idx.hidden = false;
    items.forEach(function (it, k) {
      it.style.setProperty('--k', k % 2 ? -1 : 1);
      it.setAttribute('aria-hidden', 'true');
    });
    var setIg = function (i) {
      if (i === now) return;
      items.forEach(function (it, k) {
        it.classList.toggle('is-on', k === i);
        it.classList.toggle('is-past', k < i);
        it.setAttribute('aria-hidden', k === i ? 'false' : 'true');
      });
      btns.forEach(function (b, k) { b.setAttribute('aria-current', k === i ? 'true' : 'false'); });
      ig.style.setProperty('--ig-c', items[i].getAttribute('data-glow'));
      if (arc) arc.style.setProperty('--arc', ((i + 1) / n * 100).toFixed(2));
      now = i;
    };
    setIg(0);
    st = ScrollTrigger.create({
      trigger: ig,
      start: 'top top',
      end: function () { return '+=' + Math.round(w.innerHeight * .7 * (n - 1)); },
      pin: ig.querySelector('[data-ig-pin]'),
      pinSpacing: true,
      anticipatePin: 1,
      snap: { snapTo: 1 / (n - 1), duration: { min: .2, max: .5 }, delay: .05, ease: 'power2.inOut' },
      onUpdate: function (self) {
        var p = self.progress;
        setIg(Math.round(p * (n - 1)));
        var spin = (p * 160).toFixed(2) + 'deg';
        if (ring) ring.style.setProperty('--spin', spin);
        items.forEach(function (it) { it.style.setProperty('--spin-d', (p * 40).toFixed(2) + 'deg'); });
      }
    });
    btns.forEach(function (b, k) {
      b.addEventListener('click', function () {
        var y = st.start + (st.end - st.start) * (k / (n - 1));
        w.scrollTo({ top: Math.round(y) + 2, behavior: 'smooth' });
      });
    });
    // 바로가기(#ingredients)로 들어오면 첫 원료부터
    if (location.hash === '#ingredients') setTimeout(function () { w.scrollTo(0, st.start + 1); }, 120);
  }

  /* ── 4. Skin science — 상자 프레임 ─────────── */
  var sc = d.querySelector('[data-sc]'), canvas = d.querySelector('[data-sc-canvas]');
  if (sc && canvas) {
    var ctx = canvas.getContext('2d', { alpha: false });
    var mobile = w.matchMedia('(max-width: 760px)').matches;
    var set = mobile ? { dir: 'mobile', count: 41 } : { dir: 'desktop', count: 121 };
    // 프레임 경로는 이 스크립트 위치 기준(v3/assets/ → ../../assets/img/box/)
    var me = d.querySelector('script[src$="brand.js"]');
    var base = new URL('../../assets/img/box/', me ? me.src : location.href).href;
    var urls = [];
    for (var i = 1; i <= set.count; i++) urls.push(base + set.dir + '/' + ('00' + i).slice(-3) + '.webp');
    var frames = new Array(set.count), curF = -1, BG = '#F2F1ED', ZOOM = mobile ? 1.2 : 1.32;
    var pct = sc.querySelector('[data-sc-pct]'), hint = sc.querySelector('.sc__hint');
    var side = sc.querySelector('.sc__side'), narrow = w.matchMedia('(max-width: 960px)');
    var load = function (k) {
      if (frames[k]) return frames[k];
      var im = new Image(); im.decoding = 'async'; im.src = urls[k]; frames[k] = im; return im;
    };
    var size = function () {
      var dpr = Math.min(w.devicePixelRatio || 1, 2);
      var cw = Math.max(1, Math.round(canvas.clientWidth * dpr)), ch = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; curF = -1; }
    };
    var paint = function (k) {
      var im = frames[k];
      if (!im || !im.complete || !im.naturalWidth) return false;
      var cw = canvas.width, ch = canvas.height;
      ctx.fillStyle = BG; ctx.fillRect(0, 0, cw, ch);
      // 프레임 둘레의 빈 바탕이 넓어서 조금 당겨 그린다(상자가 무대를 채우게)
      var s = Math.min(cw / im.naturalWidth, ch / im.naturalHeight) * ZOOM;
      var dw = im.naturalWidth * s, dh = im.naturalHeight * s;
      ctx.drawImage(im, (cw - dw) / 2, (ch - dh) / 2 - dh * .03, dw, dh);
      curF = k; return true;
    };
    var show = function (k) {
      k = clamp(k | 0, 0, set.count - 1);
      if (k === curF) return;
      var im = load(k);
      if (!paint(k)) {
        im.onload = function () { if (want === k) paint(k); };
        // 가장 가까운 로드된 프레임으로 대신
        for (var j = 1; j < set.count; j++) {
          if (frames[k - j] && frames[k - j].complete && frames[k - j].naturalWidth) { paint(k - j); break; }
        }
      }
    };
    var want = 0;
    if (reduced) {
      size();
      var last = load(set.count - 1);
      last.onload = function () { paint(set.count - 1); };
      if (pct) pct.textContent = '100';
      if (hint) hint.style.setProperty('--p', 1);
    } else {
      var scTick = function () {
        var r = sc.getBoundingClientRect();
        if (r.bottom < -200 || r.top > w.innerHeight + 200) return;
        var p;
        if (narrow.matches) {
          // 좁은 화면: 무대가 화면 아래에서 올라와 위로 빠지는 사이에 열린다
          var rs = side.getBoundingClientRect();
          p = clamp((w.innerHeight * .85 - rs.top) / (rs.height * .9), 0, 1);
        } else {
          // 넓은 화면: 섹션 진행도 4%→66% 사이에 열린다
          p = clamp((progressOf(sc) - .04) / .62, 0, 1);
        }
        want = Math.round(p * (set.count - 1));
        show(want);
        if (pct) pct.textContent = Math.round(p * 100);
        if (hint) hint.style.setProperty('--p', p.toFixed(3));
      };
      // 가까워지면 프레임 미리 받기: 첫 장 → 몇 장 간격 → 나머지
      var pre = new IntersectionObserver(function (ents) {
        if (!ents[0].isIntersecting) return;
        pre.disconnect();
        load(0).onload = function () { size(); curF = -1; scTick(); };
        for (var a = 0; a < set.count; a += 6) load(a);
        setTimeout(function () { for (var b = 0; b < set.count; b++) load(b); }, 400);
      }, { rootMargin: '120% 0px' });
      pre.observe(sc);
      size();
      addEventListener('scroll', scTick, { passive: true });
      addEventListener('resize', function () { size(); scTick(); });
    }
  }

  /* ── 5. Journey ────────────────────────────── */
  var jr = d.querySelector('[data-jr]');
  if (jr) {
    var view = jr.querySelector('[data-jr-view]'), track = jr.querySelector('[data-jr-track]'), bar = jr.querySelector('[data-jr-bar]');
    var setBar = function (p) { if (bar) bar.style.setProperty('--p', (.18 + p * .82).toFixed(3)); };
    var jrWide = w.matchMedia('(min-width: 961px) and (min-height: 640px)').matches;
    if (hasGsap && !reduced && jrWide) {
      jr.classList.add('is-pin');
      var dist = function () { return Math.max(0, track.scrollWidth - (view.clientWidth - parseFloat(getComputedStyle(view).paddingLeft) * 2)); };
      gsap.to(track, {
        x: function () { return -dist(); },
        ease: 'none',
        scrollTrigger: {
          trigger: jr, start: 'top top', end: function () { return '+=' + Math.round(dist() * 1.1); },
          pin: jr.querySelector('[data-jr-pin]'), scrub: .6, invalidateOnRefresh: true, anticipatePin: 1,
          onUpdate: function (self) { setBar(self.progress); }
        }
      });
      view.removeAttribute('tabindex');
    } else if (view) {
      var vTick = function () {
        var max = view.scrollWidth - view.clientWidth;
        setBar(max > 0 ? view.scrollLeft / max : 1);
      };
      view.addEventListener('scroll', vTick, { passive: true });
      vTick();
    }
  }

  if (hasGsap) addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
