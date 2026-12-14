/* ================== مراجعة جافاسكريبت · منطق التطبيق ================== */
(function () {
  'use strict';

  var DATA = window.REVIEW;
  var TOPICS = DATA.topics;
  var STORE_KEY = 'jsreview:v1';
  var AR = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  var app = document.getElementById('app');
  var ring = document.getElementById('ring');
  var hpNum = document.getElementById('hpNum');
  var revealObserver = null;

  /* ---------- أدوات صغيرة ---------- */
  function ar(n) {
    return String(n).replace(/\d/g, function (d) { return AR[+d]; });
  }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* ---------- تلوين بسيط للكود ---------- */
  var TOKEN = /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\b\d+\b|\b(?:let|const|var|if|else|console|log|function|for|while|return|true|false|undefined|null)\b)/g;
  function hl(line) {
    var out = '', last = 0, m;
    TOKEN.lastIndex = 0;
    while ((m = TOKEN.exec(line)) !== null) {
      out += esc(line.slice(last, m.index));
      var tok = m[0];
      if (/^["']/.test(tok)) {
        /* علامات التنصيص تفضل برة العزل علشان تطلع في مكانها الصح */
        var q = tok.charAt(0);
        out += '<span class="tk-str">' + q + '<bdi>' + esc(tok.slice(1, -1)) + '</bdi>' + q + '</span>';
      } else {
        var cls = /^\d/.test(tok) ? 'tk-num' : 'tk-key';
        out += '<span class="' + cls + '">' + esc(tok) + '</span>';
      }
      last = m.index + tok.length;
    }
    out += esc(line.slice(last));
    return out.length ? out : '&nbsp;';
  }
  function codeBlock(code, extraClass) {
    var lines = code.split('\n').map(function (l, i) {
      return '<span class="ln"><span class="no">' + (i + 1) + '</span><span class="tx">' + hl(l) + '</span></span>';
    }).join('');
    return '<div class="codebox ' + (extraClass || '') + '">' +
      '<div class="code-top"><span class="dots"><i></i><i></i><i></i></span>' +
      '<span class="fname">example.js</span><span class="lang">JS</span></div>' +
      '<pre class="code" dir="ltr">' + lines + '</pre></div>';
  }
  function miniCode(code, ok) {
    var body = code.split('\n').map(hl).join('\n');
    return '<div class="mini-code' + (ok ? ' ok' : '') + '" dir="ltr">' + body + '</div>';
  }

  /* ---------- تشغيل حقيقي للكود ---------- */
  function fmt(v) {
    if (typeof v === 'string') return v;
    if (v === undefined) return 'undefined';
    if (v === null) return 'null';
    if (typeof v === 'object') { try { return JSON.stringify(v); } catch (e) { return String(v); } }
    return String(v);
  }
  function runReal(code) {
    var logs = [];
    var fake = {
      log: function () { logs.push(Array.prototype.map.call(arguments, fmt).join(' ')); },
      info: function () { logs.push(Array.prototype.map.call(arguments, fmt).join(' ')); },
      warn: function () { logs.push(Array.prototype.map.call(arguments, fmt).join(' ')); },
      error: function () { logs.push(Array.prototype.map.call(arguments, fmt).join(' ')); }
    };
    try {
      /* eslint-disable no-new-func */
      new Function('console', code)(fake);
    } catch (e) {
      return { ok: false, logs: logs, error: (e && e.name ? e.name : 'Error') + ': ' + (e && e.message ? e.message : '') };
    }
    return { ok: true, logs: logs };
  }
  function consoleLines(logs) {
    if (!logs.length) return '<div class="cl"><span class="caret">›</span><span class="txt" style="color:#4E7A6B">(مفيش طباعة)</span></div>';
    return logs.map(function (l) {
      return '<div class="cl"><span class="caret">›</span><span class="txt">' + esc(l) + '</span></div>';
    }).join('');
  }

  /* ---------- التقدّم ---------- */
  function loadState() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function saveState(s) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch (e) { /* private mode */ }
  }
  var state = loadState();
  state.done = state.done || {};
  state.quiz = state.quiz || {};

  function doneCount() {
    return TOPICS.filter(function (t) { return state.done[t.id]; }).length;
  }
  function markDone(id) {
    if (state.done[id]) return;
    state.done[id] = true;
    saveState(state);
    paintProgress();
    paintCardState(id);
  }
  function paintProgress() {
    var n = doneCount();
    ring.style.setProperty('--p', Math.round((n / TOPICS.length) * 100));
    hpNum.textContent = ar(n);
  }
  function paintCardState(id) {
    var card = document.querySelector('[data-card="' + id + '"]');
    if (!card) return;
    card.classList.add('done');
    var st = $('.tcard-state', card);
    if (st) st.innerHTML = '✓ اتحل';
  }

  /* ---------- حركة الظهور ---------- */
  function observeReveals() {
    if (revealObserver) revealObserver.disconnect();
    var items = $$('.reveal');
    if (!('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('in'); });
      return;
    }
    revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('in');
          revealObserver.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    items.forEach(function (el) { revealObserver.observe(el); });
  }

  /* ================== الصفحة الرئيسية ================== */
  function viewHome() {
    var cards = TOPICS.map(function (t, i) {
      var done = !!state.done[t.id];
      return '<a class="tcard reveal' + (done ? ' done' : '') + '" style="--i:' + i + '" href="#/t/' + (i + 1) + '" data-card="' + t.id + '">' +
        '<div class="tcard-top"><span class="tcard-num">' + t.num + '</span>' +
        '<div class="tcard-h"><h3>' + esc(t.title) + '</h3><code>' + esc(t.api) + '</code></div></div>' +
        '<p>' + esc(t.tagline) + '</p>' +
        '<div class="tcard-foot"><span class="tcard-meta">' + ar(t.steps.length) + ' خطوات تتبع · ' + ar(t.mistakes.length) + ' أخطاء · سؤال</span>' +
        '<span class="tcard-state">' + (done ? '✓ اتحل' : 'لسه ما بدأتش') + '</span></div>' +
        '</a>';
    }).join('');

    app.innerHTML =
      '<div class="view wrap">' +
        '<section class="hero">' +
          '<div class="hero-copy">' +
            '<span class="hero-kicker"><i></i>مراجعة سريعة قبل الامتحان</span>' +
            '<h1>جافاسكريبت بأبسط شكل: شوف الكود بيتنفّذ قدامك.</h1>' +
            '<p>ثلاثة محاور مشروحة من الصفر: الطباعة، المتغيرات، والشرط <span dir="ltr">if / else</span>. كل محور فيه مثال بيتنفّذ سطر بسطر، المخرج الحقيقي بتاعه، أشهر الأخطاء اللي بتوقّع الطلبة، وسؤال سريع بيصحّح نفسه.</p>' +
            '<div class="hero-chips"><span>معمل تتبع</span><span>مخرج حقيقي</span><span>تصحيح فوري</span></div>' +
            '<a class="hero-cta" href="#/t/1">ابدأ من المحور الأول' +
              '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M14 6l-6 6 6 6"/></svg>' +
            '</a>' +
          '</div>' +
          '<div class="hero-demo" aria-hidden="true">' +
            '<div class="codebox">' +
              '<div class="code-top"><span class="dots"><i></i><i></i><i></i></span><span class="fname">example.js</span><span class="lang">JS</span></div>' +
              '<pre class="code" dir="ltr">' +
                '<span class="ln"><span class="no">1</span><span class="tx">' + hl('let score = 72;') + '</span></span>' +
                '<span class="ln"><span class="no">2</span><span class="tx">' + hl('if (score >= 70) {') + '</span></span>' +
                '<span class="ln"><span class="no">3</span><span class="tx">' + hl('  console.log("جيد جدًا");') + '</span></span>' +
                '<span class="ln"><span class="no">4</span><span class="tx">' + hl('}') + '</span></span>' +
              '</pre>' +
            '</div>' +
            '<span class="hero-demo-cap"><i></i>مخرج حقيقي: جيد جدًا</span>' +
          '</div>' +
        '</section>' +
        '<div class="sec-title"><h2>المحاور</h2><span>٣ محاور · نسخة أولية</span></div>' +
        '<div class="cards">' + cards + '</div>' +
        '<div class="sec-title"><h2>إزاي تستخدم الصفحة</h2><span>٣ خطوات</span></div>' +
        '<section class="card reveal" style="--i:3">' +
          '<p class="body"><b>١. اقرأ الشرح</b>: قصير ومباشر، وبعده نقطة مهمة لازم تفتكرها.</p>' +
          '<p class="body"><b>٢. شغّل التتبع</b>: اضغط «شغّل التتبع» وشوف السطر اللي بيتنفّذ، وقيم المتغيرات، والمخرج وهو بيتكوّن سطر بسطر.</p>' +
          '<p class="body"><b>٣. جاوب السؤال</b>: التصحيح فوري مع سبب الإجابة، ولما تجاوب صح المحور بيتعلّم كمكتمل في الشريط اللي فوق.</p>' +
        '</section>' +
      '</div>';

    document.title = 'مراجعة جافاسكريبت · أولى ثانوي';
    observeReveals();
  }

  /* ================== صفحة المحور ================== */
  function viewTopic(index) {
    var t = TOPICS[index];
    if (!t) { location.hash = '#/'; return; }
    var total = TOPICS.length;

    var pills = TOPICS.map(function (x, i) {
      var done = state.done[x.id] ? ' done' : '';
      return '<a class="pill' + done + '" href="#/t/' + (i + 1) + '"' + (i === index ? ' aria-current="true"' : '') + '>' +
        x.num + ' · ' + esc(x.title) + '</a>';
    }).join('');

    var mistakes = t.mistakes.map(function (m) {
      return '<article class="mistake">' +
        '<div class="mis-head"><span class="mis-ico">✕</span><h4>' + esc(m.t) + '</h4></div>' +
        '<div class="mis-body">' +
          '<div class="mis-pair">' +
            '<div><div class="pair-label bad">✕ الغلط</div>' + miniCode(m.wrong, false) + '</div>' +
            '<div><div class="pair-label ok">✓ الصح</div>' + miniCode(m.fix, true) + '</div>' +
          '</div>' +
          '<div class="err-line">' + esc(m.err) + '</div>' +
          '<p class="why">' + m.why + '</p>' +
        '</div>' +
      '</article>';
    }).join('');

    var keys = ['أ', 'ب', 'ج', 'د'];
    var opts = t.quiz.opts.map(function (o, i) {
      return '<button class="opt" type="button" data-i="' + i + '">' +
        '<span class="k">' + keys[i] + '</span>' +
        '<span class="v">' + esc(o.v) + '</span>' +
        '<span class="m"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg></span>' +
      '</button>';
    }).join('');

    var next = index + 1 < total
      ? { label: 'المحور التالي: ' + TOPICS[index + 1].title, href: '#/t/' + (index + 2) }
      : { label: 'رجّع من الأول: كل المحاور', href: '#/' };

    app.innerHTML =
      '<div class="view wrap">' +
        '<a class="back" href="#/">' +
          '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10 6l6 6-6 6"/></svg>' +
          'كل المحاور</a>' +
        '<header class="topic-head">' +
          '<div class="th-row"><span class="th-num">' + t.num + '</span>' +
            '<div><h1>' + esc(t.title) + '</h1><p class="th-sub" dir="auto">' + esc(t.api) + ' · ' + esc(t.tagline) + '</p></div>' +
          '</div>' +
          '<nav class="pills" aria-label="المحاور">' + pills + '</nav>' +
        '</header>' +

        /* ١ الشرح */
        '<section class="card reveal" style="--i:0">' +
          '<div class="sec-head"><span class="sec-idx">١</span><h2>الشرح</h2><span class="sec-hint">اقرأه مرة واحدة بتركيز</span></div>' +
          t.intro.map(function (p) { return '<p class="body">' + p + '</p>'; }).join('') +
          '<div class="callout"><span class="co-ico">!</span><div><b>' + esc(t.key.t) + '</b><span>' + t.key.x + '</span></div></div>' +
        '</section>' +

        /* ٢ معمل التتبع */
        '<section class="card reveal" style="--i:1">' +
          '<div class="sec-head"><span class="sec-idx">٢</span><h2>معمل التتبع</h2><span class="sec-hint">الكود بيتنفّذ قدامك سطر بسطر</span></div>' +
          '<div class="lab">' +
            '<div>' + codeBlock(t.code) + '</div>' +
            '<div class="lab-side">' +
              '<div class="ctl">' +
                '<button class="btn btn-primary" id="btnPlay" type="button">' +
                  '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5l12 7-12 7z"/></svg>' +
                  '<span>شغّل التتبع</span></button>' +
                '<button class="btn btn-ghost" id="btnStep" type="button">خطوة</button>' +
                '<button class="btn btn-quiet" id="btnReset" type="button">إعادة</button>' +
              '</div>' +
              '<div class="stepbar"><span class="track"><span class="fill" id="fill"></span></span><span class="count" id="count">خطوة ٠ من ' + ar(t.steps.length) + '</span></div>' +
              '<div class="panel"><div class="panel-h"><span class="dot"></span>الخطوة الحالية</div>' +
                '<div class="note idle" id="note" aria-live="polite">اضغط «شغّل التتبع» أو «خطوة» وابدأ من أول سطر.</div></div>' +
              '<div class="panel"><div class="panel-h"><span class="dot"></span>قيم المتغيرات</div>' +
                '<div class="vars" id="vars"><span class="vars-empty">لسه مفيش متغيرات</span></div></div>' +
              '<div class="panel"><div class="panel-h"><span class="dot"></span>المخرج</div>' +
                '<div class="outbox" id="out" aria-live="polite"><span class="empty">لسه فاضي</span></div></div>' +
            '</div>' +
          '</div>' +
        '</section>' +

        /* ٣ المخرج الحقيقي */
        '<section class="card reveal" style="--i:2">' +
          '<div class="sec-head"><span class="sec-idx">٣</span><h2>المخرج الحقيقي</h2></div>' +
          '<div class="real-top"><span class="true-badge"><i></i>تشغيل حقيقي</span>' +
            '<span class="real-hint">' + esc(t.realNote) + '</span></div>' +
          '<div class="console"><div class="console-top"><span class="live"></span>console · output</div>' +
            '<div class="console-body" id="realOut"></div></div>' +
        '</section>' +

        /* ٤ الأخطاء الشائعة */
        '<section class="card reveal" style="--i:3">' +
          '<div class="sec-head"><span class="sec-idx">٤</span><h2>الأخطاء الشائعة</h2><span class="sec-hint">' + ar(t.mistakes.length) + ' أخطاء بتتكرر في الامتحان</span></div>' +
          '<div class="mistakes">' + mistakes + '</div>' +
        '</section>' +

        /* ٥ السؤال السريع */
        '<section class="card reveal" style="--i:4">' +
          '<div class="sec-head"><span class="sec-idx">٥</span><h2>سؤال سريع</h2><span class="sec-hint">تصحيح فوري</span></div>' +
          '<p class="quiz-q">' + esc(t.quiz.q) + '</p>' +
          (t.quiz.code ? '<div class="quiz-code">' + codeBlock(t.quiz.code) + '</div>' : '') +
          '<div class="opts" id="opts">' + opts + '</div>' +
          '<div class="feedback" id="feedback" aria-live="polite"></div>' +
        '</section>' +

        '<div class="nextbar">' +
          '<p><b>' + (index + 1 < total ? 'خلّصت المحور؟' : 'دي كانت المحاور التلاتة') + '</b>' +
            (index + 1 < total ? 'كمّل على اللي بعده، التتبع بيبني على اللي قبله.' : 'ارجع لأي محور تحب تراجعه تاني، تقدّمك محفوظ في المتصفح.') + '</p>' +
          '<a class="btn btn-primary" href="' + next.href + '">' + esc(next.label) + '</a>' +
        '</div>' +
      '</div>';

    document.title = t.title + ' · مراجعة جافاسكريبت';
    initTrace(t);
    initReal(t);
    initQuiz(t);
    observeReveals();
  }

  /* ---------- محرّك التتبع ---------- */
  function initTrace(t) {
    var lines = $$('pre.code .ln');
    var noteEl = $('#note'), varsEl = $('#vars'), outEl = $('#out'),
      fillEl = $('#fill'), countEl = $('#count'),
      btnPlay = $('#btnPlay'), btnStep = $('#btnStep'), btnReset = $('#btnReset');
    var steps = t.steps;
    var i = -1, timer = null;

    function stop() {
      if (timer) { clearInterval(timer); timer = null; }
      setPlayLabel(false);
    }
    function setPlayLabel(playing) {
      btnPlay.innerHTML = playing
        ? '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg><span>إيقاف مؤقت</span>'
        : '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5l12 7-12 7z"/></svg><span>' + (i >= steps.length - 1 ? 'شغّل تاني' : 'شغّل التتبع') + '</span>';
    }
    function paint() {
      var st = steps[i];
      lines.forEach(function (el, idx) { el.classList.toggle('active', idx === st.line - 1); });

      var n = noteEl;
      n.classList.remove('idle');
      n.innerHTML = st.note;
      n.classList.remove('note-anim');
      void n.offsetWidth;
      n.classList.add('note-anim');

      if (st.vars.length) {
        varsEl.innerHTML = st.vars.map(function (v) {
          var isPulse = st.pulse && st.pulse === v[0];
          return '<span class="var' + (isPulse ? ' pulse' : '') + '">' +
            '<span class="vn">' + esc(v[0]) + '</span><span class="ve">=</span>' +
            '<span class="vv ' + v[2] + '">' + esc(v[1]) + '</span></span>';
        }).join('');
      } else {
        varsEl.innerHTML = '<span class="vars-empty">الطباعة لوحدها، مفيش متغيرات</span>';
      }

      var outs = steps.slice(0, i + 1).filter(function (s) { return s.out; });
      outEl.innerHTML = outs.length
        ? outs.map(function (s, k) {
            return '<div class="oline"' + (k === outs.length - 1 ? ' style="animation-delay:0s"' : '') + '>' +
              '<span class="p">›</span><span class="t">' + esc(s.out) + '</span></div>';
          }).join('')
        : '<span class="empty">لسه فاضي</span>';

      fillEl.style.width = Math.round(((i + 1) / steps.length) * 100) + '%';
      countEl.textContent = 'خطوة ' + ar(i + 1) + ' من ' + ar(steps.length) + (i === steps.length - 1 ? ' ✓' : '');
      btnStep.disabled = i >= steps.length - 1;
      setPlayLabel(!!timer);
    }
    function next() {
      if (i >= steps.length - 1) { stop(); return false; }
      i++;
      paint();
      if (i >= steps.length - 1) stop();
      return true;
    }
    function reset() {
      stop();
      i = -1;
      lines.forEach(function (el) { el.classList.remove('active'); });
      noteEl.className = 'note idle';
      noteEl.textContent = 'اضغط «شغّل التتبع» أو «خطوة» وابدأ من أول سطر.';
      varsEl.innerHTML = '<span class="vars-empty">لسه مفيش متغيرات</span>';
      outEl.innerHTML = '<span class="empty">لسه فاضي</span>';
      fillEl.style.width = '0%';
      countEl.textContent = 'خطوة ٠ من ' + ar(steps.length);
      btnStep.disabled = false;
      setPlayLabel(false);
    }

    btnStep.addEventListener('click', function () { stop(); next(); });
    btnReset.addEventListener('click', reset);
    btnPlay.addEventListener('click', function () {
      if (timer) { stop(); return; }
      if (i >= steps.length - 1) reset();
      next();
      if (i >= steps.length - 1) return;
      timer = setInterval(function () { next(); }, 1500);
      setPlayLabel(true);
    });
    reset();
  }

  /* ---------- المخرج الحقيقي ---------- */
  function initReal(t) {
    var box = $('#realOut');
    var res = runReal(t.code);
    box.innerHTML = consoleLines(res.logs) + (res.ok ? '' : '<div class="cl"><span class="caret">✕</span><span class="txt err">' + esc(res.error) + '</span></div>');
  }

  /* ---------- السؤال السريع ---------- */
  function initQuiz(t) {
    var wrap = $('#opts');
    var fb = $('#feedback');
    if (!wrap) return;
    var opts = $$('.opt', wrap);
    var answered = false;

    function showFeedback(good, text) {
      fb.className = 'feedback show ' + (good ? 'good' : 'bad');
      fb.innerHTML = '<div class="fb-title">' + (good ? '✓ إجابة صحيحة' : '✕ مش للأسف') + '</div>' + text;
    }

    opts.forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (answered) return;
        var i = +btn.dataset.i;
        var o = t.quiz.opts[i];
        if (o.ok) {
          answered = true;
          btn.classList.add('good');
          opts.forEach(function (b) { b.disabled = true; });
          showFeedback(true, esc(o.note) + ' <b>المحور اتعلّم كمكتمل ✓</b>');
          markDone(t.id);
        } else {
          btn.classList.add('bad');
          btn.disabled = true;
          showFeedback(false, esc(o.note) + ' جرّب اختيار تاني.');
        }
      });
    });

    if (state.done[t.id]) {
      var correct = t.quiz.opts.findIndex(function (o) { return o.ok; });
      answered = true;
      opts.forEach(function (b, i) {
        b.disabled = true;
        if (i === correct) b.classList.add('good');
      });
      showFeedback(true, esc(t.quiz.opts[correct].note) + ' <b>جاوبت عليه قبل كده صح ✓</b>');
    }
  }

  /* ---------- التوجيه ---------- */
  function route() {
    var hash = (location.hash || '').replace(/^#\/?/, '');
    var m = hash.match(/^t\/(\d+)$/);
    if (m) {
      var idx = parseInt(m[1], 10) - 1;
      if (idx < 0 || idx >= TOPICS.length) { location.replace('#/'); return; }
      viewTopic(idx);
    } else {
      viewHome();
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
    app.focus({ preventScroll: true });
  }

  window.addEventListener('hashchange', route);
  paintProgress();
  route();
})();
