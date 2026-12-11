(function (global) {
  "use strict";

  // O estado da cruzadinha, sem tocar na tela: as letras que o aluno pôs, as
  // palavras já certas, os erros, as dicas, o relógio e o melhor resultado.
  // Fica guardado no navegador, separado por conta (a chave leva o id de quem
  // entrou). O melhor resultado também vai pro ranking (ligue-ranking.js), e
  // de lá volta quando o aluno joga em outro aparelho.
  //
  // As regras dos pontos ficam em backend/js/cruzadinha-palavras.js (PONTOS).

  var P = global.CruzaPalavras.PONTOS;
  var BASE = "cruzadinha";
  var KEY = BASE;
  var PASSO_MAX = 5;   // segundos: um "pulo" maior no relógio (o celular dormiu) não conta

  var grade = null;    // a grade (cruzadinha-grade.js)
  var state = null;
  var running = false; // o relógio está andando
  var lastTick = 0;

  function int(v) { return Math.max(0, parseInt(v, 10) || 0); }

  function cleanBest(b) {
    if (!b || typeof b !== "object") return null;
    var points = int(b.points);
    if (!points) return null;
    return { points: points, secs: int(b.secs), errors: int(b.errors), hints: int(b.hints) };
  }

  function fresh(best) {
    return {
      sig: grade.sig,
      letters: {},     // "r,c" -> "A" (o que está escrito em cada casa)
      locked: {},      // "r,c" -> true (casa de palavra certa ou revelada: não muda mais)
      revealed: {},    // "r,c" -> true (revelada pela dica)
      solved: {},      // key da palavra -> true
      order: [],       // as palavras na ordem em que o aluno acertou
      errors: 0,
      hints: 0,
      secs: 0,         // o tempo do relógio, sem os castigos
      started: false,
      finished: false,
      result: null,
      best: cleanBest(best)
    };
  }

  /* ============ o relógio ============ */
  // Anda enquanto a cruzadinha está aberta e a página está à vista. A tela
  // chama tick() a cada pouco (e ele mesmo guarda o tempo); pause() para.
  function tick() {
    if (!running) return;
    var now = Date.now();
    var dt = Math.min(Math.max(0, now - lastTick) / 1000, PASSO_MAX);
    lastTick = now;
    state.secs += dt;
    save();
  }

  function resume() {
    if (!state.started || state.finished) return;
    running = true;
    lastTick = Date.now();
  }

  function pause() {
    tick();
    running = false;
  }

  function penalty() { return state.errors * P.erroSegundos + state.hints * P.dicaSegundos; }

  // o que o relógio mostra: o tempo mais os castigos (em segundos)
  function clock() { return state.secs + penalty(); }

  function pointsFor(total) {
    return P.terminar + Math.max(0, Math.round(P.limite - total)) * P.porSegundo;
  }

  /* ============ as palavras ============ */
  function wordByKey(key) {
    for (var i = 0; i < grade.words.length; i++) if (grade.words[i].key === key) return grade.words[i];
    return null;
  }

  function isFull(w) {
    return w.cells.every(function (c) { return !!state.letters[c]; });
  }

  // Confere as palavras que passam pela casa cell e que ficaram completas.
  // A certa trava (com as casas dela); a errada conta um erro e perde as
  // letras erradas (as certas ficam). Devolve [{ word, ok, wrong: [casas],
  // was: { casa: a letra errada que saiu } }].
  function check(cell) {
    var c = grade.cells[cell];
    var out = [];
    ["a", "d"].forEach(function (dir) {
      var w = c.words[dir] && wordByKey(c.words[dir]);
      if (!w || state.solved[w.key] || !isFull(w)) return;
      var wrong = w.cells.filter(function (k) { return state.letters[k] !== grade.cells[k].ch; });
      out.push({ word: w, ok: !wrong.length, wrong: wrong });
    });
    // primeiro as certas (travam as casas delas), depois as erradas
    out.forEach(function (res) {
      if (!res.ok) return;
      state.solved[res.word.key] = true;
      state.order.push(res.word.key);
      res.word.cells.forEach(function (k) { state.locked[k] = true; });
    });
    // uma letra que fecha duas palavras erradas conta um erro só
    if (out.some(function (res) { return !res.ok; })) state.errors++;
    out.forEach(function (res) {
      if (res.ok) return;
      res.wrong = res.wrong.filter(function (k) { return !state.locked[k]; });
      res.was = {};
      res.wrong.forEach(function (k) {
        if (state.letters[k]) res.was[k] = state.letters[k];
        delete state.letters[k];
      });
    });
    return out;
  }

  // Quando todas as palavras estão certas: o resultado, os pontos e o
  // recorde. Devolve { points, secs, errors, hints, play, pen, record, prev }.
  function finish() {
    tick();
    running = false;
    state.finished = true;
    var total = Math.round(clock());
    var r = {
      points: pointsFor(total),
      secs: total,
      play: Math.round(state.secs),
      pen: penalty(),
      errors: state.errors,
      hints: state.hints
    };
    var old = state.best;
    r.prev = old ? old.points : null;
    r.record = !old || r.points > old.points || (r.points === old.points && r.secs < old.secs);
    if (r.record) state.best = { points: r.points, secs: r.secs, errors: r.errors, hints: r.hints };
    state.result = r;
    save();
    return r;
  }

  function after(results) {
    var done = grade.words.every(function (w) { return state.solved[w.key]; });
    save();
    return { results: results, finished: done ? finish() : null };
  }

  /* ============ jogar ============ */
  // Escreve a letra ch na casa cell (se ela não está travada) e confere as
  // palavras que ficaram completas.
  function type(cell, ch) {
    if (!state.started || state.finished || !grade.cells[cell] || state.locked[cell]) return null;
    tick();
    state.letters[cell] = ch;
    return after(check(cell));
  }

  function erase(cell) {
    if (!state.started || state.finished || state.locked[cell] || !state.letters[cell]) return false;
    delete state.letters[cell];
    save();
    return true;
  }

  // A dica: mostra a letra certa da casa cell (ou, se ela já está certa, da
  // primeira casa errada ou vazia da palavra). Soma dicaSegundos no relógio.
  function hint(cell, wordKey) {
    if (!state.started || state.finished) return null;
    var w = wordByKey(wordKey);
    if (!w || state.solved[w.key]) return null;
    var target = cell;
    if (!grade.cells[target] || state.locked[target] || state.letters[target] === grade.cells[target].ch) {
      target = null;
      for (var i = 0; i < w.cells.length; i++) {
        var k = w.cells[i];
        if (!state.locked[k] && state.letters[k] !== grade.cells[k].ch) { target = k; break; }
      }
    }
    if (!target) return null;
    tick();
    state.hints++;
    state.letters[target] = grade.cells[target].ch;
    state.locked[target] = true;
    state.revealed[target] = true;
    var res = after(check(target));
    res.cell = target;
    return res;
  }

  function start() {
    if (state.finished) return;
    state.started = true;
    save();
    resume();
  }

  // começa de novo, com a grade limpa (o melhor resultado fica)
  function restart() {
    running = false;
    state = fresh(state.best);
    save();
  }

  // O que vai pro ranking: os pontos e o tempo do melhor resultado (e os
  // erros e as dicas dele). picks guarda o melhor, pra outro aparelho trazer
  // de volta.
  function rankResult() {
    var b = state.best;
    if (!b) return { scores: { pontos: 0 }, picks: {} };
    return {
      scores: { pontos: b.points, tempo: b.secs, erros: b.errors, dicas: b.hints },
      picks: { best: b }
    };
  }

  // Junta o melhor resultado guardado no ranking (de outro aparelho, por
  // exemplo) com o deste navegador. Devolve true se mudou.
  function mergeBest(picks) {
    var r = cleanBest(picks && picks.best);
    if (!r) return false;
    var b = state.best;
    if (b && (b.points > r.points || (b.points === r.points && b.secs <= r.secs))) return false;
    state.best = r;
    save();
    return true;
  }

  /* ============ o que fica guardado ============ */
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (err) {}
  }

  function obj(v) { return v && typeof v === "object" && !Array.isArray(v) ? v : {}; }

  // Abre a partida de quem entrou. Se a grade mudou desde a última vez, a
  // partida recomeça (o melhor resultado fica).
  function open(userId, g) {
    grade = g;
    KEY = BASE + ":" + userId;
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (err) { saved = null; }
    saved = obj(saved);
    state = fresh(saved.best);
    if (saved.sig !== grade.sig) { save(); return; }
    var letters = obj(saved.letters);
    Object.keys(letters).forEach(function (k) {
      if (grade.cells[k] && /^[A-Z]$/.test(letters[k])) state.letters[k] = letters[k];
    });
    var solved = obj(saved.solved);
    grade.words.forEach(function (w) {
      // só conta como certa a palavra que está mesmo certa na grade
      if (solved[w.key] && w.cells.every(function (k) { return state.letters[k] === grade.cells[k].ch; })) {
        state.solved[w.key] = true;
        w.cells.forEach(function (k) { state.locked[k] = true; });
      }
    });
    state.order = (Array.isArray(saved.order) ? saved.order : []).filter(function (k) { return state.solved[k]; });
    var revealed = obj(saved.revealed);
    Object.keys(revealed).forEach(function (k) {
      if (grade.cells[k] && state.letters[k] === grade.cells[k].ch) { state.revealed[k] = true; state.locked[k] = true; }
    });
    state.errors = int(saved.errors);
    state.hints = int(saved.hints);
    state.secs = Math.max(0, Number(saved.secs) || 0);
    state.started = !!saved.started;
    state.finished = !!saved.finished && grade.words.every(function (w) { return state.solved[w.key]; });
    state.result = state.finished && saved.result && typeof saved.result === "object" ? saved.result : null;
    save();
  }

  global.Cruza = {
    open: open,
    get: function () { return state; },
    grade: function () { return grade; },
    start: start,
    resume: resume,
    pause: pause,
    tick: tick,
    isRunning: function () { return running; },
    clock: clock,
    penalty: penalty,
    pointsFor: pointsFor,
    type: type,
    erase: erase,
    hint: hint,
    restart: restart,
    rankResult: rankResult,
    mergeBest: mergeBest,
    wordByKey: wordByKey
  };
})(window);
