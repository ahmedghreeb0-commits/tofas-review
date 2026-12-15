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
  var stopTrace = null;
  var hpTotal = document.getElementById('hpTotal') || hpNum.nextElementSibling;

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
    if (hpTotal) hpTotal.textContent = hpTotal.id ? ar(TOPICS.length) : ' من ' + ar(TOPICS.length);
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
      return '<a class="tcard reveal' + (done ? ' done' : '') + '" style="--i:' + (i % 3) + '" href="#/t/' + (i + 1) + '" data-card="' + t.id + '">' +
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
            '<p>١٢ محور مشروحين من الصفر، من أول الطباعة لحد أنواع القيم وتحويلها. كل محور فيه مثال بيتنفّذ سطر بسطر، المخرج الحقيقي بتاعه، أشهر الأخطاء اللي بتوقّع الطلبة، وسؤال سريع بيصحّح نفسه.</p>' +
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
        '<section class="card practice-strip" aria-label="التدريب"><div><strong>جرّب نفسك</strong><p class="body">أسئلة تدريبية مشروحة، وامتحان تجريبي بوقت تختاره.</p></div><nav class="practice-nav" aria-label="أدوات التدريب"><a class="btn btn-ghost" href="#/bank">بنك الأسئلة</a><a class="btn btn-primary" href="#/exam">امتحان بوقت</a></nav></section>' +
        '<div class="sec-title"><h2>المحاور</h2><span>' + ar(TOPICS.length) + ' محور</span></div>' +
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
          '<p><b>' + (index + 1 < total ? 'خلّصت المحور؟' : 'دي كانت كل المحاور') + '</b>' +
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
    var lines = $$('.lab pre.code .ln');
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
        varsEl.innerHTML = '<span class="vars-empty">مفيش متغيرات معروضة في الخطوة دي</span>';
      }

      var outs = steps.slice(0, i + 1).filter(function (s) { return s.out !== null; });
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
    stopTrace = stop;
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
      fb.innerHTML = '<div class="fb-title">' + (good ? '✓ إجابة صحيحة' : '✕ الإجابة دي مش صح') + '</div>' + text;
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

  /* ================== بنك الأسئلة والامتحان التجريبي ================== */
  var BANK = DATA.questions || [];
  var BANK_KEYS = ['أ', 'ب', 'ج', 'د'];
  var QMAP = Object.create(null);
  BANK.forEach(function (q) { QMAP[q.id] = q; });
  var practice = { topic: 'all', index: 0, picked: Object.create(null) };
  var EXAM_KEY = 'jsreview:exam:v1';
  var EXAM_COUNT = 20;
  var examTime = null;
  var exam = readExam();

  function shuffle(list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var hold = a[i]; a[i] = a[j]; a[j] = hold;
    }
    return a;
  }
  function choices(q) { return [q.answer].concat(q.distractors); }
  function formOpts(q, order, selected, reveal) {
    return order.map(function (pos, i) {
      var cl = selected === pos ? ' chosen' : '';
      if (reveal) cl += pos === 0 ? ' good' : selected === pos ? ' bad' : '';
      var mark = reveal ? (pos === 0 ? '✓' : selected === pos ? '✕' : '') : selected === pos ? '●' : '';
      return '<button type="button" class="opt' + cl + '" data-choice="' + pos + '" aria-pressed="' + (selected === pos) + '">' +
        '<span class="k">' + BANK_KEYS[i] + '</span><span class="v qa-value" dir="auto">' + esc(choices(q)[pos]) + '</span>' +
        '<span aria-hidden="true" class="m">' + mark + '</span></button>';
    }).join('');
  }
  function topicName(id) {
    var t = TOPICS.find(function (x) { return x.id === id; });
    return t ? t.title : '';
  }
  function topicLink(id) {
    return '#/t/' + (TOPICS.findIndex(function (x) { return x.id === id; }) + 1);
  }
  function practiceHead(name, desc) {
    return '<a class="back" href="#/">‹ الرئيسية</a>' +
      '<nav class="practice-nav" aria-label="المراجعة والتدريب"><a class="btn btn-ghost" href="#/bank"' + (name === 'بنك الأسئلة' ? ' aria-current="page"' : '') + '>بنك الأسئلة</a>' +
      '<a class="btn btn-ghost" href="#/exam"' + (name !== 'بنك الأسئلة' ? ' aria-current="page"' : '') + '>امتحان بوقت</a></nav>' +
      '<header class="practice-head"><h1>' + esc(name) + '</h1><p class="body">' + esc(desc) + '</p></header>';
  }
  function trainQuestion(q, i, total, num) {
    return '<div class="qa-meta"><span class="qa-chip">' + ar(i + 1) + ' من ' + ar(total) + '</span>' +
      (num ? '<span class="qa-chip">' + esc(topicName(q.topic)) + '</span>' : '') + '</div>' +
      '<h2 class="quiz-q" id="qaPrompt">إيه اللي هيظهر في المخرج؟</h2>' + codeBlock(q.code);
  }
  function scrollPractice() {
    window.scrollTo({ top: 0, behavior: 'auto' });
    var h = $('#qaPrompt') || $('.practice-head h1');
    if (h) { h.setAttribute('tabindex', '-1'); h.focus({preventScroll:true}); }
  }
  function viewBank() {
    var pool = practice.topic === 'all' ? BANK : BANK.filter(function (q) { return q.topic === practice.topic; });
    var at = practice.index;
    var q = pool[at];
    var picked = practice.picked[q.id];
    var order = [[1,0,3,2],[2,3,1,0],[0,1,2,3],[3,2,0,1]][BANK.indexOf(q) % 4];
    var panel = picked == null ? '' : '<div class="feedback show ' + (picked === 0 ? 'good' : 'bad') + '" role="status">' +
      '<b>' + (picked === 0 ? '✓ إجابة صحيحة' : '✕ راجع الإجابة') + '</b><br>' + esc(q.note) + ' <a class="qa-link" href="' + topicLink(q.topic) + '">راجع المحور</a></div>';
    app.innerHTML = '<div class="view wrap practice-view">' + practiceHead('بنك الأسئلة', ar(BANK.length) + ' سؤال تدريب من تأليفنا. اختار محور، وجاوب وشوف الشرح في نفس اللحظة.') +
      '<section class="card"><div class="qa-filter"><label for="bankTopic">تدرّب على</label><select id="bankTopic"><option value="all">كل المحاور</option>' +
      TOPICS.map(function (t) { return '<option value="' + t.id + '"' + (practice.topic === t.id ? ' selected' : '') + '>' + esc(t.title) + '</option>'; }).join('') + '</select></div>' +
      trainQuestion(q, at, pool.length, true) + '<div class="opts qa-options" aria-labelledby="qaPrompt">' + formOpts(q, order, picked, picked != null) + '</div>' + panel +
      '<div class="qa-toolbar"><button class="btn btn-ghost" id="bankPrev"' + (!at ? ' disabled' : '') + '>السابق</button>' +
      '<button class="btn btn-primary" id="bankNext"' + (at === pool.length - 1 ? ' disabled' : '') + '>السؤال التالي</button></div></section></div>';
    document.title = 'بنك الأسئلة · مراجعة جافاسكريبت';
    $('#bankTopic').addEventListener('change', function (e) { practice.topic = e.target.value; practice.index = 0; viewBank(); $('#bankTopic').focus({preventScroll:true}); });
    $('#bankPrev').onclick = function () { practice.index--; viewBank(); scrollPractice(); };
    $('#bankNext').onclick = function () { practice.index++; viewBank(); scrollPractice(); };
    $$('[data-choice]').forEach(function (el) {
      el.onclick = function () {
        practice.picked[q.id] = +el.dataset.choice;
        viewBank();
        var current = $('[data-choice="' + practice.picked[q.id] + '"]');
        if (current) current.focus({preventScroll:true});
      };
    });
  }
  function readExam() {
    try {
      var x = JSON.parse(localStorage.getItem(EXAM_KEY) || 'null');
      if (!x || !Array.isArray(x.items) || x.items.length !== EXAM_COUNT || !x.answers ||
        !Number.isInteger(x.at) || x.at < 0 || x.at >= EXAM_COUNT || !Number.isFinite(x.deadline) ||
        !x.items.every(function (i) { return i && QMAP[i.id] && Array.isArray(i.order) && i.order.slice().sort().join(',') === '0,1,2,3'; })) return null;
      return x;
    } catch (err) { return null; }
  }
  function saveExam() {
    try { localStorage.setItem(EXAM_KEY, JSON.stringify(exam)); } catch (err) { /* يمكن يكمل في نفس التبويب */ }
  }
  function startExam(mins) {
    var sample = TOPICS.map(function (t) { return shuffle(BANK.filter(function (q) { return q.topic === t.id; }))[0]; });
    var used = new Set(sample.map(function (q) { return q.id; }));
    var rest = shuffle(BANK.filter(function (q) { return !used.has(q.id); }));
    var items = shuffle(sample.concat(rest.slice(0, EXAM_COUNT - sample.length)));
    exam = { items: items.map(function (q) { return {id: q.id, order: shuffle([0,1,2,3])}; }),
      answers: {}, at: 0, deadline: Date.now() + mins * 60000, finished: null };
    saveExam();
    viewExam();
    scrollPractice();
  }
  function stopClock() { if (examTime) { clearInterval(examTime); examTime = null; } }
  function finishExam(reason) {
    exam.finished = reason;
    saveExam();
    stopClock();
    viewExam();
    scrollPractice();
  }
  function elapsed() { return Date.now() >= exam.deadline; }
  function remainingAnswer(id) { return Number.isInteger(exam.answers[id]) && exam.answers[id] >= 0 && exam.answers[id] <= 3; }
  function remainingCount() { return EXAM_COUNT - exam.items.filter(function (i) { return remainingAnswer(i.id); }).length; }
  function tick() {
    if (!exam || exam.finished) return;
    if (elapsed()) { finishExam('time'); return; }
    var sec = Math.ceil((exam.deadline - Date.now()) / 1000);
    var timer = $('#examClock');
    if (!timer) return;
    timer.textContent = ar(Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'));
    timer.classList.toggle('urgent', sec <= 60);
  }
  function renderExamSetup() {
    app.innerHTML = '<div class="view wrap practice-view">' + practiceHead('امتحان بوقت', 'محاكاة تدريبية من ٢٠ سؤال. مش اختبار رسمي، والوقت بتختاره قبل ما تبدأ.') +
      '<section class="card exam-setup"><h2>جهّز المحاولة</h2><ul class="qa-rules"><li>فيه سؤال واحد على الأقل من كل محور.</li><li>تقدر ترجع للسؤال وتعدّل اختيارك قبل التسليم.</li><li>التصحيح يظهر في الآخر. لو الوقت خلص، المحاولة بتتسلّم تلقائيًا.</li><li>التايمر يكمّل لو رجعت للرئيسية أو حدّثت الصفحة؛ المحاولة محفوظة في نفس المتصفح.</li></ul>' +
      '<div class="qa-filter"><label for="examMins">مدة المحاولة</label><select id="examMins"><option value="10">١٠ دقائق</option><option value="15" selected>١٥ دقيقة</option><option value="20">٢٠ دقيقة</option><option value="30">٣٠ دقيقة</option></select></div>' +
      '<button class="btn btn-primary" id="examStart" type="button">ابدأ الامتحان التجريبي</button></section></div>';
    $('#examStart').onclick = function () { startExam(+$('#examMins').value); };
  }
  function renderExamInProgress() {
    var item = exam.items[exam.at];
    var q = QMAP[item.id];
    var left = remainingCount();
    app.innerHTML = '<div class="view wrap practice-view">' + practiceHead('امتحان بوقت', 'اختار الإجابة واضغط التالي. النتيجة مش هتظهر لحد ما تسلّم.') +
      '<section class="card"><div class="qa-status"><span>اتجاوب: <b>' + ar(EXAM_COUNT - left) + ' من ' + ar(EXAM_COUNT) + '</b></span>' +
      '<span>الوقت الباقي <b class="qa-clock" role="timer" dir="ltr" id="examClock" aria-label="الوقت الباقي"></b></span></div>' +
      '<nav class="qa-grid" aria-label="تنقّل بين أسئلة الامتحان">' + exam.items.map(function (entry,i) {
        return '<button class="qa-jump' + (remainingAnswer(entry.id) ? ' answered' : '') + '" type="button" data-jump="' + i + '" aria-label="السؤال ' + ar(i+1) + (remainingAnswer(entry.id) ? '، تمت الإجابة' : '، بدون إجابة') + '"' + (i === exam.at ? ' aria-current="step"' : '') + '>' + ar(i + 1) + '</button>';
      }).join('') + '</nav>' +
      trainQuestion(q, exam.at, EXAM_COUNT, false) + '<div class="opts qa-options" aria-labelledby="qaPrompt">' + formOpts(q, item.order, exam.answers[q.id], false) + '</div>' +
      '<div class="qa-toolbar"><button class="btn btn-ghost" id="examPrev"' + (!exam.at ? ' disabled' : '') + '>السابق</button><button class="btn btn-primary" id="examNext"' + (exam.at === EXAM_COUNT - 1 ? ' disabled' : '') + '>التالي</button></div>' +
      '<details class="qa-submit" id="examSubmit"><summary>سلّم الامتحان</summary><p class="body">' + (left ? 'فيه ' + ar(left) + ' سؤال لسه من غير إجابة. ' : '') + 'بعد التسليم مش هتقدر تعدّل إجابات المحاولة دي.</p><button class="btn btn-primary" type="button" id="confirmExam">أكّد التسليم</button></details></section></div>';
    function move(i) {
      if (elapsed()) { finishExam('time'); return; }
      exam.at = i; saveExam(); viewExam(); scrollPractice();
    }
    $('#examPrev').onclick = function () { move(exam.at - 1); };
    $('#examNext').onclick = function () { move(exam.at + 1); };
    $('#confirmExam').onclick = function () { finishExam(elapsed() ? 'time' : 'submitted'); };
    $$('[data-jump]').forEach(function (el) { el.onclick = function () { move(+el.dataset.jump); }; });
    $$('[data-choice]').forEach(function (el) {
      el.onclick = function () {
        if (elapsed()) { finishExam('time'); return; }
        var pos = +el.dataset.choice;
        exam.answers[q.id] = pos;
        saveExam();
        viewExam();
        $('[data-choice="' + pos + '"]').focus({preventScroll:true});
      };
    });
    examTime = setInterval(tick, 250);
    tick();
  }
  function renderExamResults() {
    var right = exam.items.filter(function (i) { return exam.answers[i.id] === 0; }).length;
    var blank = remainingCount();
    app.innerHTML = '<div class="view wrap practice-view">' + practiceHead('نتيجة الامتحان', exam.finished === 'time' ? 'الوقت خلص والمحاولة اتسلّمت تلقائيًا.' : 'تم تسليم المحاولة. راجع الإجابات والشرح تحت.') +
      '<section class="card qa-result"><div class="qa-score"><span>الدرجة</span><strong>' + ar(right) + ' من ' + ar(EXAM_COUNT) + '</strong></div>' +
      '<div><p>صح: <b>' + ar(right) + '</b> · غلط: <b>' + ar(EXAM_COUNT - right - blank) + '</b> · من غير إجابة: <b>' + ar(blank) + '</b></p>' +
      '<button type="button" class="btn btn-primary" id="examNew">جهّز محاولة جديدة</button></div></section>' +
      '<section class="card"><h2>راجع الأسئلة</h2>' + exam.items.map(function (i, n) {
        var q = QMAP[i.id];
        var a = exam.answers[i.id];
        var text = a === 0 ? '✓ صح' : remainingAnswer(i.id) ? '✕ غلط' : 'بدون إجابة';
        return '<details class="qa-review"><summary><span>' + ar(n + 1) + ' · ' + esc(topicName(q.topic)) + '</span><b>' + text + '</b></summary>' +
          codeBlock(q.code) + '<div class="qa-review-answer"><span>إجابتك</span><code dir="auto">' + esc(remainingAnswer(i.id) ? choices(q)[a] : 'بدون إجابة') + '</code>' +
          '<span>الصح</span><code dir="auto">' + esc(q.answer) + '</code></div><p class="body">' + esc(q.note) + ' <a class="qa-link" href="' + topicLink(q.topic) + '">راجع المحور</a></p></details>';
      }).join('') + '</section></div>';
    $('#examNew').onclick = function () { exam = null; saveExam(); viewExam(); scrollPractice(); };
  }
  function viewExam() {
    stopClock();
    if (!exam) renderExamSetup();
    else if (!exam.finished && elapsed()) finishExam('time');
    else if (exam.finished) renderExamResults();
    else renderExamInProgress();
    document.title = (exam && exam.finished ? 'نتيجة الامتحان' : 'امتحان بوقت') + ' · مراجعة جافاسكريبت';
  }
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && examTime) tick();
  });

  /* ---------- التوجيه ---------- */
  function route() {
    stopClock();
    if (stopTrace) { stopTrace(); stopTrace = null; }
    var hash = (location.hash || '').replace(/^#\/?/, '');
    var m = hash.match(/^t\/(\d+)$/);
    if (m) {
      var idx = parseInt(m[1], 10) - 1;
      if (idx < 0 || idx >= TOPICS.length) { location.replace('#/'); return; }
      viewTopic(idx);
    } else if (hash === 'bank' && BANK.length) {
      viewBank();
    } else if (hash === 'exam' && BANK.length >= EXAM_COUNT) {
      viewExam();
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
