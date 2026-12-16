/* LAVASOME v3 — 브랜드 소식 · 공지사항 · 자주 묻는 질문
   분류 칩, 웰컴 쿠폰 티켓, 자주 묻는 질문(탭 · 검색 · 아코디언). 라이브러리 없음. */
(function () {
  'use strict';
  var d = document, w = window;
  var reduced = w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $$ = function (sel, root) { return [].slice.call((root || d).querySelectorAll(sel)); };

  /* ── 분류 칩 (소식 · 공지) ── */
  $$('[data-filter-root]').forEach(function (root) {
    var chips = $$('[data-filter]', root);
    var items = $$('[data-cat]', root).filter(function (el) { return !el.hasAttribute('data-filter'); });
    var count = root.querySelector('[data-filter-count]');
    var empty = root.querySelector('[data-empty]');
    var stories = root.querySelector('.stories');
    var apply = function (cat) {
      var n = 0;
      items.forEach(function (el) {
        var on = cat === 'all' || el.getAttribute('data-cat') === cat;
        el.classList.toggle('is-out', !on);
        if (on) { n++; el.querySelectorAll('[data-rv], [data-rv-split]').forEach(function (r) { r.classList.add('is-in'); }); }
      });
      chips.forEach(function (c) { c.setAttribute('aria-pressed', c.getAttribute('data-filter') === cat); });
      if (count) count.textContent = n;
      if (empty) empty.hidden = n > 0;
      if (stories) stories.classList.toggle('is-filtered', cat !== 'all' && n === 1);
    };
    chips.forEach(function (c) { c.addEventListener('click', function () { apply(c.getAttribute('data-filter')); }); });
  });

  /* ── 웰컴 쿠폰: 겹쳐 있던 티켓이 화면에 들어오면 펼쳐진다 ── */
  var tix = d.querySelector('[data-tix]');
  if (tix) {
    if (reduced || !('IntersectionObserver' in w)) tix.classList.add('is-in');
    else {
      var tio = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { setTimeout(function () { tix.classList.add('is-in'); }, 250); tio.disconnect(); } });
      }, { threshold: 0.35 });
      tio.observe(tix);
      // 마우스를 따라 살짝 기운다(데스크톱)
      if (w.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        var raf = 0;
        tix.addEventListener('pointermove', function (e) {
          var r = tix.getBoundingClientRect();
          var x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
          cancelAnimationFrame(raf);
          raf = requestAnimationFrame(function () { tix.style.transform = 'rotateY(' + (x * 6) + 'deg) rotateX(' + (-y * 5) + 'deg)'; });
        });
        tix.addEventListener('pointerleave', function () { tix.style.transform = ''; });
        tix.style.transition = 'transform .8s cubic-bezier(.2,.7,.1,1)';
        tix.style.transformStyle = 'preserve-3d';
      }
    }
  }

  /* ── 자주 묻는 질문 ── */
  var faq = d.querySelector('[data-faq]');
  if (!faq) return;
  faq.classList.add('is-js');
  var tabs = $$('[role="tab"]', faq);
  var panel = d.getElementById('faq-panel');
  var qas = $$('.qa', faq);
  var input = d.querySelector('[data-faq-q]');
  var clear = d.querySelector('[data-faq-clear]');
  var status = faq.querySelector('[data-faq-status]');
  var empty = faq.querySelector('[data-faq-empty]');
  var cur = 'all', query = '';

  // 아코디언
  var setOpen = function (qa, open) {
    qa.classList.toggle('is-open', open);
    qa.querySelector('.qa__btn').setAttribute('aria-expanded', open);
  };
  qas.forEach(function (qa) {
    var btn = qa.querySelector('.qa__btn');
    btn.addEventListener('click', function () { setOpen(qa, !qa.classList.contains('is-open')); });
    // 원문 보관(검색 강조를 지우고 다시 칠할 때)
    qa._q = qa.querySelector('.qa__q');
    qa._in = qa.querySelector('.qa__in');
    qa._qHTML = qa._q.innerHTML;
    qa._inHTML = qa._in.innerHTML;
    qa._text = (qa._q.textContent + ' ' + qa._in.textContent).toLowerCase();
  });

  // 개수
  var counts = { all: qas.length };
  qas.forEach(function (qa) { var c = qa.getAttribute('data-cat'); counts[c] = (counts[c] || 0) + 1; });

  // 텍스트 노드만 골라 <mark> 로 감싼다
  var mark = function (root, q) {
    var walker = d.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var nodes = [], n;
    while ((n = walker.nextNode())) nodes.push(n);
    nodes.forEach(function (node) {
      var t = node.nodeValue, lower = t.toLowerCase(), i = lower.indexOf(q);
      if (i < 0) return;
      var frag = d.createDocumentFragment(), last = 0;
      while (i > -1) {
        frag.appendChild(d.createTextNode(t.slice(last, i)));
        var m = d.createElement('mark'); m.textContent = t.slice(i, i + q.length); frag.appendChild(m);
        last = i + q.length; i = lower.indexOf(q, last);
      }
      frag.appendChild(d.createTextNode(t.slice(last)));
      node.parentNode.replaceChild(frag, node);
    });
  };

  var render = function () {
    var q = query.trim().toLowerCase(), shown = 0, perCat = {};
    qas.forEach(function (qa) {
      var c = qa.getAttribute('data-cat');
      var hit = !q || qa._text.indexOf(q) > -1;
      if (hit) { perCat[c] = (perCat[c] || 0) + 1; perCat.all = (perCat.all || 0) + 1; }
      var on = hit && (cur === 'all' || c === cur);
      qa.hidden = !on;
      qa._q.innerHTML = qa._qHTML; qa._in.innerHTML = qa._inHTML;
      if (on) {
        shown++;
        if (q) { mark(qa._q, q); mark(qa._in, q); }
      }
      // 검색 중엔 답이 바로 보이게, 지우면 닫는다
      if (q && on && qa._in.textContent.toLowerCase().indexOf(q) > -1) setOpen(qa, true);
      else if (q) setOpen(qa, false);
    });
    $$('[data-n]', faq).forEach(function (el) {
      var k = el.getAttribute('data-n');
      el.textContent = q ? (perCat[k] || 0) : counts[k];
    });
    empty.hidden = shown > 0;
    status.innerHTML = q
      ? '<b>“' + query.trim().replace(/[<>&]/g, '') + '”</b> 검색 결과 ' + shown + '개'
      : shown + '개의 질문';
  };

  // 탭 (화살표 · Home · End)
  var select = function (tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
    });
    cur = tab.getAttribute('data-cat');
    panel.setAttribute('aria-labelledby', tab.id);
    if (focus) tab.focus();
    if (tab.scrollIntoView && w.innerWidth < 961) tab.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduced ? 'auto' : 'smooth' });
    render();
  };
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { select(t); });
    t.addEventListener('keydown', function (e) {
      var k = e.key, j = -1;
      if (k === 'ArrowDown' || k === 'ArrowRight') j = (i + 1) % tabs.length;
      else if (k === 'ArrowUp' || k === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
      else if (k === 'Home') j = 0;
      else if (k === 'End') j = tabs.length - 1;
      if (j > -1) { e.preventDefault(); select(tabs[j], true); }
    });
  });

  // 검색
  var timer = 0;
  input.addEventListener('input', function () {
    clearTimeout(timer);
    timer = setTimeout(function () { query = input.value; clear.hidden = !query; render(); }, 120);
  });
  input.addEventListener('keydown', function (e) { if (e.key === 'Escape' && input.value) { e.preventDefault(); input.value = ''; query = ''; clear.hidden = true; render(); } });
  clear.addEventListener('click', function () { input.value = ''; query = ''; clear.hidden = true; render(); input.focus(); });

  // 주소의 #qa-3 같은 앵커로 들어오면 그 답을 연다
  var openHash = function () {
    var id = location.hash.slice(1), el = id && d.getElementById(id);
    var qa = el && el.closest && el.closest('.qa');
    if (qa) { setOpen(qa, true); qa.scrollIntoView({ block: 'center' }); }
  };
  render();
  openHash();
  addEventListener('hashchange', openHash);
})();
