(function (global) {
  "use strict";

  // O estado do "Ligue os pontos", sem tocar na tela: a etapa aberta, a
  // ordem dos itens de cada etapa (embaralhada a cada partida), o que já foi
  // ligado, os erros e a melhor quantidade de estrelas. Fica guardado no
  // navegador, separado por conta (a chave leva o id de quem entrou).

  var Catalog = global.LigueEtapas;
  var BASE = "ligue-os-pontos";
  var KEY = BASE;

  var state = { current: Catalog.list[0].key, stages: {} };

  function shuffle(list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  // Embaralha sem deixar os itens agrupados pelo conceito: se dois vizinhos
  // forem do mesmo conceito em mais da metade dos pares, tenta de novo.
  function order(stage) {
    var keys = stage.items.map(function (i) { return i.key; });
    var conceptOf = {};
    stage.items.forEach(function (i) { conceptOf[i.key] = i.concept; });
    var best = null, bestSame = Infinity;
    for (var tries = 0; tries < 12; tries++) {
      var a = shuffle(keys), same = 0;
      for (var k = 1; k < a.length; k++) if (conceptOf[a[k]] === conceptOf[a[k - 1]]) same++;
      if (same < bestSame) { best = a; bestSame = same; }
      if (same <= 1) break;
    }
    return best;
  }

  function fresh(stage, best) {
    return { order: order(stage), done: {}, errors: 0, finished: false, best: best || 0 };
  }

  // a etapa no estado; se os itens da etapa mudaram em ligue-etapas.js, a
  // partida dela recomeça (a melhor nota fica)
  function get(key) {
    var stage = Catalog.byKey(key);
    var s = state.stages[key];
    var keys = stage.items.map(function (i) { return i.key; }).sort().join("|");
    if (!s || !Array.isArray(s.order) || s.order.slice().sort().join("|") !== keys) {
      s = state.stages[key] = fresh(stage, s && s.best);
      save();
    }
    // um item ligado que não existe mais é esquecido
    Object.keys(s.done).forEach(function (k) { if (s.order.indexOf(k) === -1) delete s.done[k]; });
    return s;
  }

  function doneCount(key) {
    return Object.keys(get(key).done).length;
  }

  function stars(key) {
    return Catalog.starsFor(get(key).errors);
  }

  /* ============ jogar ============ */
  // Tenta ligar um item a um conceito. Devolve { ok, finished, stars,
  // lostStar } (lostStar: o erro custou uma estrela). Item já ligado não
  // muda nada.
  function connect(key, itemKey, conceptKey) {
    var stage = Catalog.byKey(key);
    var s = get(key);
    var item = null;
    stage.items.forEach(function (i) { if (i.key === itemKey) item = i; });
    if (!item || s.done[itemKey]) return { ok: false, ignored: true };

    var before = Catalog.starsFor(s.errors);
    var ok = item.concept === conceptKey;
    if (ok) {
      s.done[itemKey] = conceptKey;
    } else {
      s.errors++;
    }
    var after = Catalog.starsFor(s.errors);
    var finished = Object.keys(s.done).length === stage.items.length;
    if (finished && !s.finished) {
      s.finished = true;
      s.best = Math.max(s.best || 0, after);
    }
    save();
    return { ok: ok, finished: finished, stars: after, lostStar: after < before, item: item };
  }

  // começa a etapa de novo, com os itens em outra ordem (a melhor nota fica)
  function restart(key) {
    var s = get(key);
    state.stages[key] = fresh(Catalog.byKey(key), s.best);
    save();
    return state.stages[key];
  }

  function setCurrent(key) {
    if (!Catalog.byKey(key)) return;
    state.current = key;
    save();
  }

  function current() {
    return Catalog.byKey(state.current) ? state.current : Catalog.list[0].key;
  }

  // a próxima etapa ainda não terminada, a partir da etapa key (ou null)
  function nextOpen(key) {
    var list = Catalog.list;
    var start = 0;
    list.forEach(function (st, i) { if (st.key === key) start = i + 1; });
    for (var n = 0; n < list.length; n++) {
      var st = list[(start + n) % list.length];
      if (!get(st.key).finished) return st.key;
    }
    return null;
  }

  function totals() {
    var t = { stars: 0, maxStars: Catalog.list.length * Catalog.maxStars, finished: 0, stages: Catalog.list.length };
    Catalog.list.forEach(function (st) {
      var s = get(st.key);
      t.stars += s.best || 0;
      if (s.finished) t.finished++;
    });
    return t;
  }

  function started() {
    return Catalog.list.some(function (st) {
      var s = state.stages[st.key];
      return s && (s.finished || s.errors > 0 || Object.keys(s.done || {}).length > 0);
    });
  }

  /* ============ o que fica guardado ============ */
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (err) {}
  }

  function open(userId) {
    KEY = BASE + ":" + userId;
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (err) { saved = null; }
    state = { current: Catalog.list[0].key, stages: {} };
    if (saved && typeof saved === "object") {
      if (typeof saved.current === "string") state.current = saved.current;
      if (saved.stages && typeof saved.stages === "object") {
        Object.keys(saved.stages).forEach(function (k) {
          var s = saved.stages[k];
          if (!Catalog.byKey(k) || !s || typeof s !== "object") return;
          state.stages[k] = {
            order: Array.isArray(s.order) ? s.order : [],
            done: s.done && typeof s.done === "object" ? s.done : {},
            errors: Math.max(0, parseInt(s.errors, 10) || 0),
            finished: !!s.finished,
            best: Math.min(Catalog.maxStars, Math.max(0, parseInt(s.best, 10) || 0))
          };
        });
      }
    }
  }

  global.Ligue = {
    open: open,
    get: get,
    connect: connect,
    restart: restart,
    current: current,
    setCurrent: setCurrent,
    nextOpen: nextOpen,
    doneCount: doneCount,
    stars: stars,
    totals: totals,
    started: started
  };
})(window);
