/* Exam Trainer — Software Engineering & FBIS (KBTU). Vanilla JS, offline, progress in localStorage. */
(function () {
  'use strict';
  var ALL = (window.MODS || []).slice().sort(function (a, b) { return a.id < b.id ? -1 : 1; });
  var SUBJ = {
    SE: { name: 'Software Engineering', short: 'Software Eng', exam: 'AI-Driven Software Engineering' },
    FB: { name: 'Fundamentals of Business for IS', short: 'FBIS', exam: 'INFT3106 Fundamentals of Business for IS' }
  };
  var QBYID = {}, TOPIC = {};
  ALL.forEach(function (m) {
    (m.questions || []).forEach(function (q, i) { q.qid = m.id + '-' + i; q.mod = m.id; QBYID[q.qid] = q; });
    (m.topics || []).forEach(function (t, i) { t.tid = m.id + '-t' + i; t.mod = m.id; TOPIC[m.id + '|' + (t.term || '').toLowerCase()] = t; });
  });
  function mods(s) { return ALL.filter(function (m) { return m.subject === s; }); }
  function modById(id) { for (var i = 0; i < ALL.length; i++) if (ALL[i].id === id) return ALL[i]; return null; }

  // ---------- storage ----------
  function load(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var G = load('et:g', { s: 'SE' });
  var ST = {};
  function S() { var s = G.s; if (!ST[s]) ST[s] = load('et:' + s, { best: {}, last: {}, wrong: {}, read: {}, cards: {}, hist: [] }); return ST[s]; }
  function persist() { save('et:' + G.s, S()); save('et:g', G); }

  // ---------- helpers ----------
  var $app = document.getElementById('app');
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function txt(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\n/g, '<br>'); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pctCls(p) { return p == null ? '' : p >= 80 ? 'ok' : p >= 60 ? 'mid' : 'bad'; }
  function toast(t) { var el = document.getElementById('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { el.classList.remove('on'); }, 1800); }
  function fmt(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function topicOf(q) { return TOPIC[q.mod + '|' + (q.topic || '').toLowerCase()] || null; }
  function lessonPct(m) { var b = S().best[m.id]; return b == null ? null : b; }
  function subjPct() {
    var ms = mods(G.s); if (!ms.length) return 0;
    return Math.round(ms.reduce(function (a, m) { return a + (S().best[m.id] || 0); }, 0) / ms.length);
  }

  // ---------- subject switch ----------
  var subjBtns = document.querySelectorAll('#subj button');
  function paintSubj() { subjBtns.forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-s') === G.s); b.setAttribute('aria-selected', b.getAttribute('data-s') === G.s); }); }
  subjBtns.forEach(function (b) { b.onclick = function () { G.s = b.getAttribute('data-s'); persist(); paintSubj(); stopTimer(); location.hash = '#/'; render(); }; });

  // ---------- HOME ----------
  function viewHome() {
    var ms = mods(G.s), s = S();
    var wrongN = Object.keys(s.wrong).filter(function (k) { return QBYID[k] && QBYID[k].mod.slice(0, 2) === G.s; }).length;
    var qN = ms.reduce(function (a, m) { return a + m.questions.length; }, 0), tN = ms.reduce(function (a, m) { return a + m.topics.length; }, 0);
    var next = ms.filter(function (m) { return (s.best[m.id] || 0) < 80; })[0];
    var h = '<h1>' + esc(SUBJ[G.s].name) + '</h1><p class="muted small">' + ms.length + ' уроков · ' + tN + ' тем · ' + qN + ' вопросов</p>';
    h += '<div class="card"><div class="progressline"><span>Готовность к экзамену</span><span>' + subjPct() + '%</span></div><div class="bar"><i style="width:' + subjPct() + '%"></i></div>' +
      '<p class="small muted" style="margin:8px 0 0">Как учиться: открой урок → прочитай темы (👶 → 🔧 → 🇬🇧 → 🎯) → тест урока до 80%+. Потом микс и симулятор.</p></div>';
    h += '<div class="grid">';
    if (next) h += '<a class="btn pri" href="#/l/' + next.id + '"><b>▶ Продолжить</b><span>' + esc(next.title_ru) + '</span></a>';
    h += '<a class="btn" href="#/quiz/mix"><b>🔀 Микс 25</b><span>все уроки вперемешку</span></a>' +
      '<a class="btn" href="#/quiz/exam"><b>⏱ Экзамен 40</b><span>как на сессии, 45 мин</span></a>' +
      '<a class="btn" href="#/cards"><b>🃏 Карточки</b><span>термин → вспомни смысл</span></a>' +
      '<a class="btn" href="#/quiz/wrong"><b>🩹 Ошибки (' + wrongN + ')</b><span>повтори, где ошибался</span></a>' +
      '<a class="btn" href="#/quiz/hard"><b>🧠 Сценарии</b><span>только сложные (уровень 3)</span></a>' +
      '<a class="btn" href="#/tips"><b>🎓 Как сдать</b><span>на что смотрят преподаватели</span></a>';
    h += '</div><h2>Уроки</h2>';
    ms.forEach(function (m) {
      var p = lessonPct(m);
      h += '<div class="card"><a class="lesson" href="#/l/' + m.id + '"><div class="num">' + m.n + '</div><div class="t"><b>' + esc(m.title_ru) + '</b><span class="small muted">' + esc(m.title_en) + ' · ' + m.topics.length + ' тем · ' + m.questions.length + ' вопр.</span></div>' +
        '<span class="pill ' + pctCls(p) + '">' + (p == null ? '—' : p + '%') + '</span></a></div>';
    });
    if (!ms.length) h += '<p class="muted">Материалы для этого предмета ещё не загружены.</p>';
    $app.innerHTML = h;
  }

  // ---------- LESSON ----------
  function layerList(arr) { return '<ul>' + arr.map(function (x) { return '<li>' + txt(x) + '</li>'; }).join('') + '</ul>'; }
  function topicHtml(t, open) {
    var h = '<details class="card topic"' + (open ? ' open' : '') + '><summary>' + esc(t.term) + '</summary>';
    h += '<div class="layer kid"><h4>👶 Просто, как ребёнку</h4><p>' + txt(t.kid_ru) + '</p></div>';
    h += '<div class="layer tech"><h4>🔧 Технически</h4><p>' + txt(t.tech_ru) + '</p>' + (t.example_ru ? '<p class="small muted">Пример: ' + txt(t.example_ru) + '</p>' : '') + '</div>';
    h += '<div class="layer en"><h4>🇬🇧 Как в тесте (English)</h4><p lang="en">' + txt(t.en) + '</p></div>';
    h += '<div class="layer exam"><h4>🎯 Как могут спросить</h4>' + layerList(t.asked_as || []) + (t.trap_ru ? '<div class="trap">⚠️ ' + txt(t.trap_ru) + '</div>' : '') + '</div>';
    return h + '</details>';
  }
  function viewLesson(id) {
    var m = modById(id); if (!m) return viewHome();
    S().read[m.id] = 1; persist();
    var p = lessonPct(m);
    var h = '<p class="small"><a href="#/">← все уроки</a></p><h1>' + m.n + '. ' + esc(m.title_ru) + '</h1><p class="muted small">' + esc(m.title_en) + ' · ' + esc(m.source || '') + '</p>';
    h += '<div class="card"><p>' + txt(m.summary_ru) + '</p>';
    if (m.exam_focus_ru && m.exam_focus_ru.length) h += '<h3>🎯 Что почти точно спросят</h3><ul class="focus">' + m.exam_focus_ru.map(function (x) { return '<li>' + txt(x) + '</li>'; }).join('') + '</ul>';
    h += '</div><div class="grid">' +
      '<a class="btn pri" href="#/quiz/l/' + m.id + '"><b>✅ Тест урока</b><span>' + m.questions.length + ' вопросов · лучший ' + (p == null ? '—' : p + '%') + '</span></a>' +
      '<a class="btn" href="#/quiz/l15/' + m.id + '"><b>⚡ Быстрые 15</b><span>случайные из урока</span></a>' +
      '<a class="btn" href="#/cards/' + m.id + '"><b>🃏 Карточки</b><span>' + m.topics.length + ' терминов</span></a></div>';
    h += '<h2>Темы (' + m.topics.length + ')</h2><p class="small muted">Открывай по одной: 👶 → 🔧 → 🇬🇧 → 🎯</p>';
    m.topics.forEach(function (t, i) { h += topicHtml(t, i === 0); });
    $app.innerHTML = h;
  }

  // ---------- QUIZ ----------
  var Q = null, timerInt = null;
  function stopTimer() { if (timerInt) { clearInterval(timerInt); timerInt = null; } }
  function spread(ms, n, filter) {
    var pool = []; ms.forEach(function (m) { pool = pool.concat(m.questions.filter(filter || function () { return true; })); });
    return shuffle(pool).slice(0, n);
  }
  function makeQuiz(kind, id) {
    var ms = mods(G.s), s = S();
    if (kind === 'l') { var m = modById(id); return { title: 'Тест: ' + m.title_ru, qs: shuffle(m.questions), mode: 'practice', key: m.id, back: '#/l/' + m.id }; }
    if (kind === 'l15') { var m2 = modById(id); return { title: 'Быстрые 15: ' + m2.title_ru, qs: shuffle(m2.questions).slice(0, 15), mode: 'practice', back: '#/l/' + m2.id }; }
    if (kind === 'mix') return { title: 'Микс по всем урокам', qs: spread(ms, 25), mode: 'practice', back: '#/' };
    if (kind === 'hard') return { title: 'Сценарии и сложные', qs: spread(ms, 25, function (q) { return q.level === 3; }), mode: 'practice', back: '#/' };
    if (kind === 'exam') {
      // even spread: ~3 per lesson, then fill
      var qs = []; ms.forEach(function (m) { qs = qs.concat(shuffle(m.questions).slice(0, Math.ceil(40 / ms.length))); });
      return { title: 'Симулятор экзамена', qs: shuffle(qs).slice(0, 40), mode: 'exam', time: 45 * 60, back: '#/' };
    }
    if (kind === 'wrong') {
      var ids = Object.keys(s.wrong).filter(function (k) { return QBYID[k] && QBYID[k].mod.slice(0, 2) === G.s; });
      return { title: 'Работа над ошибками', qs: shuffle(ids).slice(0, 25).map(function (k) { return QBYID[k]; }), mode: 'practice', back: '#/' };
    }
    return null;
  }
  function startQuiz(kind, id) {
    stopTimer();
    var d = makeQuiz(kind, id);
    if (!d || !d.qs.length) { $app.innerHTML = '<p>Здесь пока нет вопросов. 👍</p><p><a href="#/">← назад</a></p>'; return; }
    Q = d; Q.i = 0; Q.items = d.qs.map(function (q) {
      var it = { q: q, ans: null, checked: false, ok: null };
      if (q.type === 'mc' || q.type === 'multi') it.order = shuffle(q.options.map(function (_, i) { return i; }));
      if (q.type === 'match') { it.rights = shuffle(q.pairs.map(function (_, i) { return i; })); it.ans = q.pairs.map(function () { return null; }); }
      if (q.type === 'multi') it.ans = [];
      return it;
    });
    Q.start = Date.now();
    if (Q.mode === 'exam') timerInt = setInterval(function () {
      var left = Q.time - (Date.now() - Q.start) / 1000, el = document.getElementById('tm');
      if (el) el.textContent = fmt(left);
      if (left <= 0) { stopTimer(); finish(); }
    }, 1000);
    drawQ();
  }
  function grade(it) {
    var q = it.q;
    if (q.type === 'mc') return it.ans === q.answer ? 1 : 0;
    if (q.type === 'tf') return it.ans === q.answer ? 1 : 0;
    if (q.type === 'multi') { var need = q.answer, a = it.ans; return a.length === need.length && a.every(function (x) { return need.indexOf(x) >= 0; }) ? 1 : 0; }
    if (q.type === 'match') { var ok = 0; it.ans.forEach(function (x, i) { if (x === i) ok++; }); return ok === q.pairs.length ? 1 : 0; }
    return 0;
  }
  function answered(it) {
    var q = it.q;
    if (q.type === 'multi') return it.ans.length > 0;
    if (q.type === 'match') return it.ans.every(function (x) { return x != null; });
    return it.ans != null;
  }
  function record(it) {
    var s = S();
    if (it.ok) { if (s.wrong[it.q.qid]) { s.wrong[it.q.qid]--; if (s.wrong[it.q.qid] <= 0) delete s.wrong[it.q.qid]; } }
    else s.wrong[it.q.qid] = (s.wrong[it.q.qid] || 0) + 2;
    persist();
  }
  function typeLabel(q) { return q.type === 'multi' ? 'Выбери несколько' : q.type === 'tf' ? 'True / False' : q.type === 'match' ? 'Сопоставь' : 'Один ответ'; }
  function drawQ() {
    var it = Q.items[Q.i], q = it.q, show = it.checked && Q.mode === 'practice';
    var right = Q.items.filter(function (x) { return x.checked && x.ok; }).length, done = Q.items.filter(function (x) { return x.checked; }).length;
    var h = '<div class="progressline"><a href="' + Q.back + '" id="quit">✕ выйти</a><span>' + (Q.i + 1) + ' / ' + Q.items.length + (Q.mode === 'practice' ? ' · ✓ ' + right + '/' + done : '') + '</span>' +
      (Q.mode === 'exam' ? '<span class="timer" id="tm">' + fmt(Q.time - (Date.now() - Q.start) / 1000) + '</span>' : '<span>' + esc(q.mod) + '</span>') + '</div>';
    h += '<div class="bar"><i style="width:' + Math.round(100 * (Q.i) / Q.items.length) + '%"></i></div>';
    h += '<p class="small muted" style="margin:12px 0 0">' + typeLabel(q) + ' · уровень ' + (q.level || 1) + '</p><p class="q" lang="en">' + txt(q.q) + '</p>';
    if (q.type === 'mc' || q.type === 'multi') {
      it.order.forEach(function (oi) {
        var sel = q.type === 'mc' ? it.ans === oi : it.ans.indexOf(oi) >= 0, c = sel ? ' sel' : '';
        if (show) { var corr = q.type === 'mc' ? q.answer === oi : q.answer.indexOf(oi) >= 0; c = corr ? (sel ? ' right' : ' missed') : (sel ? ' wrong' : ''); }
        h += '<button class="opt' + c + '" data-o="' + oi + '" lang="en"' + (it.checked ? ' disabled' : '') + '>' + txt(q.options[oi]) + '</button>';
      });
    } else if (q.type === 'tf') {
      [true, false].forEach(function (v) {
        var sel = it.ans === v, c = sel ? ' sel' : '';
        if (show) c = q.answer === v ? (sel ? ' right' : ' missed') : (sel ? ' wrong' : '');
        h += '<button class="opt' + c + '" data-tf="' + v + '"' + (it.checked ? ' disabled' : '') + '>' + (v ? 'True — верно' : 'False — неверно') + '</button>';
      });
    } else if (q.type === 'match') {
      h += '<div class="match">';
      q.pairs.forEach(function (p, i) {
        var c = show ? (it.ans[i] === i ? ' right' : ' wrong') : '';
        h += '<label class="' + c + '"><span lang="en"><b>' + txt(p[0]) + '</b></span><select data-m="' + i + '"' + (it.checked ? ' disabled' : '') + '><option value="">— выбери —</option>' +
          it.rights.map(function (ri) { return '<option value="' + ri + '"' + (it.ans[i] === ri ? ' selected' : '') + '>' + esc(q.pairs[ri][1]) + '</option>'; }).join('') + '</select>' +
          (show && it.ans[i] !== i ? '<span class="small" style="color:var(--ok)">✓ ' + esc(p[1]) + '</span>' : '') + '</label>';
      });
      h += '</div>';
    }
    if (show) {
      var t = topicOf(q);
      h += '<div class="explain ' + (it.ok ? 'good' : 'badx') + '"><b>' + (it.ok ? '✅ Верно' : '❌ Неверно') + '</b><p>' + txt(q.explain_ru) + '</p>' +
        (t ? '<details><summary class="small">Объяснить тему «' + esc(t.term) + '» ещё раз</summary><p class="small"><b>👶</b> ' + txt(t.kid_ru) + '</p><p class="small"><b>🔧</b> ' + txt(t.tech_ru) + '</p>' + (t.trap_ru ? '<p class="small"><b>⚠️</b> ' + txt(t.trap_ru) + '</p>' : '') + '</details>' : '') + '</div>';
    }
    h += '<div class="nav">';
    if (Q.mode === 'exam') {
      if (Q.i > 0) h += '<button class="btn" id="prev">← Назад</button>';
      h += Q.i < Q.items.length - 1 ? '<button class="btn pri" id="next">Дальше →</button>' : '<button class="btn pri" id="fin">Сдать экзамен</button>';
    } else {
      h += !it.checked ? '<button class="btn pri" id="chk"' + (answered(it) ? '' : ' disabled') + '>Проверить</button>'
        : (Q.i < Q.items.length - 1 ? '<button class="btn pri" id="next">Дальше →</button>' : '<button class="btn pri" id="fin">Результат</button>');
    }
    h += '</div>';
    $app.innerHTML = h; window.scrollTo(0, 0);
    bindQ();
  }
  function bindQ() {
    var it = Q.items[Q.i], q = it.q;
    $app.querySelectorAll('[data-o]').forEach(function (b) {
      b.onclick = function () {
        var o = +b.getAttribute('data-o');
        if (q.type === 'mc') it.ans = o; else { var k = it.ans.indexOf(o); if (k >= 0) it.ans.splice(k, 1); else it.ans.push(o); }
        if (Q.mode === 'exam') it.ok = grade(it);
        drawQ();
      };
    });
    $app.querySelectorAll('[data-tf]').forEach(function (b) { b.onclick = function () { it.ans = b.getAttribute('data-tf') === 'true'; if (Q.mode === 'exam') it.ok = grade(it); drawQ(); }; });
    $app.querySelectorAll('[data-m]').forEach(function (sel) { sel.onchange = function () { it.ans[+sel.getAttribute('data-m')] = sel.value === '' ? null : +sel.value; if (Q.mode === 'exam') it.ok = grade(it); drawQ(); }; });
    var b;
    if ((b = document.getElementById('chk'))) b.onclick = function () { it.checked = true; it.ok = grade(it); record(it); drawQ(); };
    if ((b = document.getElementById('next'))) b.onclick = function () { Q.i++; drawQ(); };
    if ((b = document.getElementById('prev'))) b.onclick = function () { Q.i--; drawQ(); };
    if ((b = document.getElementById('fin'))) b.onclick = function () {
      if (Q.mode === 'exam') { var un = Q.items.filter(function (x) { return !answered(x); }).length; if (un && !confirmInline(un)) return; }
      finish();
    };
    if ((b = document.getElementById('quit'))) b.onclick = function () { stopTimer(); Q = null; };
  }
  var confirmArmed = false;
  function confirmInline(un) { if (confirmArmed) { confirmArmed = false; return true; } confirmArmed = true; toast('Без ответа: ' + un + '. Нажми ещё раз, чтобы сдать'); return false; }
  function finish() {
    stopTimer();
    if (Q.mode === 'exam') Q.items.forEach(function (it) { it.ok = answered(it) ? grade(it) : 0; it.checked = true; record(it); });
    var n = Q.items.length, ok = Q.items.filter(function (x) { return x.ok; }).length, p = Math.round(100 * ok / n), s = S();
    if (Q.key) s.best[Q.key] = Math.max(s.best[Q.key] || 0, p);
    s.hist.push({ t: Date.now(), title: Q.title, p: p }); if (s.hist.length > 50) s.hist.shift();
    persist();
    var weak = {};
    Q.items.forEach(function (it) { if (!it.ok) { var t = topicOf(it.q); var k = t ? t.term : it.q.mod; weak[k] = (weak[k] || 0) + 1; } });
    var mood = p >= 90 ? 'Отлично — так и сдашь 🔥' : p >= 75 ? 'Хорошо. Добей ошибки — и будет 90+' : p >= 50 ? 'Половина есть. Перечитай слабые темы и повтори' : 'Сначала прочитай темы урока (👶 → 🔧), потом тест ещё раз';
    var h = '<h1>' + esc(Q.title) + '</h1><div class="card" style="text-align:center"><div class="big">' + p + '%</div><p>' + ok + ' из ' + n + ' · ' + mood + '</p></div>';
    var wk = Object.keys(weak).sort(function (a, b) { return weak[b] - weak[a]; });
    if (wk.length) h += '<h2>Слабые темы</h2><div class="card">' + wk.slice(0, 8).map(function (k) { return '<span class="pill bad" style="margin:3px">' + esc(k) + ' ×' + weak[k] + '</span>'; }).join('') + '</div>';
    var wrongs = Q.items.filter(function (x) { return !x.ok; });
    if (wrongs.length) {
      h += '<h2>Разбор ошибок</h2>';
      wrongs.forEach(function (it) {
        var q = it.q, corr;
        if (q.type === 'mc') corr = q.options[q.answer];
        else if (q.type === 'multi') corr = q.answer.map(function (i) { return q.options[i]; }).join(' · ');
        else if (q.type === 'tf') corr = q.answer ? 'True' : 'False';
        else corr = q.pairs.map(function (p) { return p[0] + ' → ' + p[1]; }).join('; ');
        h += '<div class="card"><p class="small muted">' + esc(q.mod) + '</p><p lang="en"><b>' + txt(q.q) + '</b></p><p class="small" style="color:var(--ok)">✓ ' + txt(corr) + '</p><p class="small">' + txt(q.explain_ru) + '</p></div>';
      });
    }
    h += '<div class="nav"><a class="btn" href="' + Q.back + '">← Назад</a><a class="btn pri" href="#/quiz/wrong">🩹 Повторить ошибки</a></div>';
    Q = null; $app.innerHTML = h; window.scrollTo(0, 0);
  }

  // ---------- FLASHCARDS (Leitner-lite) ----------
  var F = null;
  function startCards(id) {
    var ms = id ? [modById(id)] : mods(G.s), s = S(), deck = [];
    ms.forEach(function (m) { m.topics.forEach(function (t) { deck.push(t); }); });
    deck = shuffle(deck).sort(function (a, b) { return (s.cards[a.tid] || 0) - (s.cards[b.tid] || 0); }).slice(0, 30);
    F = { deck: deck, i: 0, flip: false, known: 0, back: id ? '#/l/' + id : '#/' };
    drawCard();
  }
  function drawCard() {
    if (!F.deck.length || F.i >= F.deck.length) {
      $app.innerHTML = '<h1>Карточки</h1><div class="card" style="text-align:center"><div class="big">' + F.known + '/' + F.deck.length + '</div><p>знаю сразу</p></div><div class="nav"><a class="btn" href="' + F.back + '">← Назад</a><a class="btn pri" href="#/cards' + (F.back.indexOf('#/l/') === 0 ? '/' + F.back.slice(4) : '') + '" id="again">Ещё раз</a></div>';
      var a = document.getElementById('again'); if (a) a.onclick = function (e) { e.preventDefault(); startCards(F.back.indexOf('#/l/') === 0 ? F.back.slice(4) : null); };
      return;
    }
    var t = F.deck[F.i];
    var h = '<div class="progressline"><a href="' + F.back + '">✕ выйти</a><span>' + (F.i + 1) + ' / ' + F.deck.length + '</span><span>' + esc(t.mod) + '</span></div>';
    h += '<div class="card flash"><div class="term" lang="en">' + esc(t.term) + '</div>';
    if (!F.flip) h += '<p class="muted">Скажи вслух: что это, своими словами + пример. Потом открой.</p></div><div class="nav"><button class="btn pri" id="flip">Показать ответ</button></div>';
    else h += '</div>' + topicHtml(t, true).replace('<details class="card topic" open>', '<details class="card topic" open>') +
      '<div class="nav"><button class="btn" id="no">😕 Не знал</button><button class="btn pri" id="yes">😎 Знал</button></div>';
    $app.innerHTML = h; window.scrollTo(0, 0);
    var b;
    if ((b = document.getElementById('flip'))) b.onclick = function () { F.flip = true; drawCard(); };
    if ((b = document.getElementById('yes'))) b.onclick = function () { var s = S(); s.cards[t.tid] = (s.cards[t.tid] || 0) + 1; persist(); F.known++; F.i++; F.flip = false; drawCard(); };
    if ((b = document.getElementById('no'))) b.onclick = function () { var s = S(); s.cards[t.tid] = 0; persist(); F.deck.push(t); F.i++; F.flip = false; drawCard(); };
  }

  // ---------- TIPS ----------
  function viewTips() {
    var ms = mods(G.s), h = '<p class="small"><a href="#/">← назад</a></p><h1>🎓 Как сдать ' + esc(SUBJ[G.s].short) + '</h1>';
    h += '<div class="card"><h3>Что обычно ставят на тест</h3><ul>' +
      '<li><b>Определения</b>: «Which of the following best describes…» — учи английские формулировки из блока 🇬🇧.</li>' +
      '<li><b>Сравнения</b>: чем X отличается от Y (два похожих термина) — смотри ⚠️ ловушки.</li>' +
      '<li><b>Списки</b>: «Which TWO/THREE are…», «Which is NOT…» — запоминай состав списков целиком.</li>' +
      '<li><b>Сценарии</b>: «A team/company wants…, what should it use?» — режим 🧠 Сценарии.</li>' +
      (G.s === 'FB' ? '<li><b>Расчёты</b> по теории решений: maximax, maximin, minimax regret, Laplace, Hurwicz, EV, EVPI — решай на бумаге, потом сверяй.</li>' : '<li><b>Практика курса</b>: AGENTS.md, тесты, CI, ревью ИИ, риски — вопросы «что сделать команде».</li>') +
      '</ul></div><div class="card"><h3>Стратегия на экзамене</h3><ul>' +
      '<li>Сначала пройди все вопросы быстро, сложные пропусти и вернись.</li>' +
      '<li>Ищи ключевые слова: <i>NOT, EXCEPT, BEST, FIRST, MOST</i>.</li>' +
      '<li>Если два ответа «верные», выбирай более точный и полный по определению из слайдов.</li>' +
      '<li>Абсолютные слова (<i>always, never, only</i>) в True/False чаще означают False.</li></ul></div>';
    h += '<h2>Главное по урокам</h2>';
    ms.forEach(function (m) { h += '<div class="card"><h3>' + m.n + '. ' + esc(m.title_ru) + '</h3><ul class="focus">' + (m.exam_focus_ru || []).map(function (x) { return '<li>' + txt(x) + '</li>'; }).join('') + '</ul></div>'; });
    var hist = S().hist.slice(-8).reverse();
    if (hist.length) h += '<h2>Последние попытки</h2><div class="card">' + hist.map(function (x) { return '<div class="row" style="justify-content:space-between"><span class="small">' + esc(x.title) + '</span><span class="pill ' + pctCls(x.p) + '">' + x.p + '%</span></div>'; }).join('') + '</div>';
    $app.innerHTML = h;
  }

  // ---------- router ----------
  function render() {
    var r = (location.hash || '#/').slice(2).split('/');
    if (r[0] !== 'quiz') stopTimer();
    if (r[0] === 'l' && r[1]) { var m = modById(r[1]); if (m && m.subject !== G.s) { G.s = m.subject; persist(); paintSubj(); } return viewLesson(r[1]); }
    if (r[0] === 'quiz') return startQuiz(r[1], r[2]);
    if (r[0] === 'cards') return startCards(r[1]);
    if (r[0] === 'tips') return viewTips();
    viewHome();
  }
  var hs = (location.search.match(/[?&]s=(SE|FB)/) || [])[1]; if (hs) { G.s = hs; persist(); }
  paintSubj();
  window.addEventListener('hashchange', function () { render(); document.getElementById('app').focus({ preventScroll: true }); });
  render();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(function () {});
})();
