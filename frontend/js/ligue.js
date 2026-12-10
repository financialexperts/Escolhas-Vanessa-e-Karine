(function (global) {
  "use strict";

  // O estado do "Ligue os pontos", sem tocar na tela: a etapa aberta, a
  // ordem dos itens de cada etapa (embaralhada a cada partida), o que já foi
  // ligado, os erros, os pontos da partida e o melhor resultado de cada
  // etapa. Fica guardado no navegador, separado por conta (a chave leva o
  // id de quem entrou). O melhor resultado também vai pro ranking
  // (ligue-ranking.js), e de lá volta quando o aluno joga em outro aparelho.
  //
  // As regras dos pontos ficam em backend/js/ligue-etapas.js (PONTOS).

  var Catalog = global.LigueEtapas;
  var P = Catalog.PONTOS;
  var BASE = "ligue-os-pontos";
  var KEY = BASE;
  var MAX_PAUSA = 20000;   // o tempo entre duas ligações conta até 20 s (parado mais que isso, não conta)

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

  function int(v) { return Math.max(0, parseInt(v, 10) || 0); }

  // o melhor resultado de uma etapa: { points, firstTry, streak, secs }, ou
  // null (nunca terminou)
  function cleanBest(b) {
    if (!b || typeof b !== "object") return null;
    return { points: int(b.points), firstTry: int(b.firstTry), streak: int(b.streak), secs: int(b.secs) };
  }

  function fresh(stage, best) {
    return {
      order: order(stage), done: {}, missed: {}, errors: 0,
      combo: 0, streak: 0, points: 0,
      tally: { hits: 0, combo: 0, penalty: 0, time: 0 },
      secs: 0, last: 0, finished: false,
      best: cleanBest(best)
    };
  }

  // a etapa no estado; se os itens da etapa mudaram em ligue-etapas.js, a
  // partida dela recomeça (o melhor resultado fica)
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

  /* ============ o tempo ============ */
  // O relógio da etapa anda de ligação em ligação. touch() zera a conta (na
  // hora em que a etapa abre ou a aba volta a aparecer), pra o tempo em que
  // o aluno não estava jogando não contar.
  function touch(key) {
    get(key).last = Date.now();
  }

  function tick(s) {
    var now = Date.now();
    if (s.last) s.secs += Math.min(Math.max(0, now - s.last), MAX_PAUSA) / 1000;
    s.last = now;
  }

  // o bônus de tempo de uma etapa terminada em secs segundos
  function timeBonus(stage, secs) {
    var folga = stage.items.length * P.segundosPorItem;
    return Math.max(0, Math.round(folga - secs)) * P.porSegundo;
  }

  /* ============ jogar ============ */
  // Tenta ligar um item a um conceito. Devolve { ok, gained (os pontos que
  // a ligação deu ou tirou), bonus (o da sequência), combo, points (o placar
  // da partida), finished e, no fim da etapa, timeBonus, result e record }.
  // Item já ligado não muda nada.
  function connect(key, itemKey, conceptKey) {
    var stage = Catalog.byKey(key);
    var s = get(key);
    var item = null;
    stage.items.forEach(function (i) { if (i.key === itemKey) item = i; });
    if (!item || s.done[itemKey] || s.finished) return { ok: false, ignored: true };

    tick(s);
    var ok = item.concept === conceptKey;
    var gained, bonus = 0;
    if (ok) {
      s.done[itemKey] = conceptKey;
      s.combo++;
      s.streak = Math.max(s.streak, s.combo);
      bonus = Math.min(P.sequenciaMax, P.sequencia * (s.combo - 1));
      gained = P.acerto + bonus;
      s.tally.hits += P.acerto;
      s.tally.combo += bonus;
    } else {
      s.errors++;
      s.missed[itemKey] = true;
      s.combo = 0;
      var lost = Math.min(P.erro, s.points);
      s.tally.penalty += lost;
      gained = -lost;
    }
    s.points += gained;

    var res = { ok: ok, gained: gained, bonus: bonus, combo: s.combo, item: item, finished: false };
    if (Object.keys(s.done).length === stage.items.length) {
      var tb = timeBonus(stage, s.secs);
      s.tally.time = tb;
      s.points += tb;
      s.finished = true;
      var result = {
        points: s.points,
        firstTry: stage.items.filter(function (i) { return !s.missed[i.key]; }).length,
        streak: s.streak,
        secs: Math.round(s.secs)
      };
      var old = s.best;
      res.record = !old || result.points > old.points;
      s.best = {
        points: Math.max(result.points, old ? old.points : 0),
        firstTry: Math.max(result.firstTry, old ? old.firstTry : 0),
        streak: Math.max(result.streak, old ? old.streak : 0),
        secs: res.record ? result.secs : old.secs
      };
      res.finished = true;
      res.timeBonus = tb;
      res.result = result;
      res.prev = old ? old.points : null;
    }
    res.points = s.points;
    save();
    return res;
  }

  // começa a etapa de novo, com os itens em outra ordem (o melhor resultado fica)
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

  // a próxima etapa que o aluno ainda não terminou nenhuma vez, a partir da
  // etapa key (ou null)
  function nextOpen(key) {
    var list = Catalog.list;
    var start = 0;
    list.forEach(function (st, i) { if (st.key === key) start = i + 1; });
    for (var n = 0; n < list.length; n++) {
      var st = list[(start + n) % list.length];
      if (st.key !== key && !get(st.key).best) return st.key;
    }
    return null;
  }

  // a etapa que vem depois de key na lista (ou null, se key é a última)
  function next(key) {
    var list = Catalog.list;
    for (var i = 0; i < list.length - 1; i++) if (list[i].key === key) return list[i + 1].key;
    return null;
  }

  // O que vai pro ranking: a soma dos melhores pontos e dos acertos de
  // primeira de cada etapa, e a maior sequência de todas.
  function totals() {
    var t = { points: 0, firstTry: 0, streak: 0, finished: 0, stages: Catalog.list.length };
    Catalog.list.forEach(function (st) {
      var b = get(st.key).best;
      if (!b) return;
      t.points += b.points;
      t.firstTry += b.firstTry;
      t.streak = Math.max(t.streak, b.streak);
      t.finished++;
    });
    return t;
  }

  // o melhor resultado de cada etapa terminada, pro ranking guardar
  function bests() {
    var out = {};
    Catalog.list.forEach(function (st) {
      var b = get(st.key).best;
      if (b) out[st.key] = b;
    });
    return out;
  }

  // Junta os melhores resultados guardados no ranking (de outro aparelho,
  // por exemplo) com os deste navegador, ficando com o maior de cada um.
  // Devolve true se algum mudou.
  function mergeBests(remote) {
    if (!remote || typeof remote !== "object") return false;
    var changed = false;
    Catalog.list.forEach(function (st) {
      var r = cleanBest(remote[st.key]);
      if (!r) return;
      var s = get(st.key);
      var b = s.best;
      var m = b ? {
        points: Math.max(b.points, r.points),
        firstTry: Math.max(b.firstTry, r.firstTry),
        streak: Math.max(b.streak, r.streak),
        secs: r.points > b.points ? r.secs : b.secs
      } : r;
      if (!b || m.points !== b.points || m.firstTry !== b.firstTry || m.streak !== b.streak) {
        s.best = m;
        changed = true;
      }
    });
    if (changed) save();
    return changed;
  }

  function started() {
    return Catalog.list.some(function (st) {
      var s = state.stages[st.key];
      return s && (s.best || s.errors > 0 || Object.keys(s.done || {}).length > 0);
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
    if (!saved || typeof saved !== "object") return;
    if (typeof saved.current === "string") state.current = saved.current;
    if (!saved.stages || typeof saved.stages !== "object") return;
    Object.keys(saved.stages).forEach(function (k) {
      var s = saved.stages[k];
      if (!Catalog.byKey(k) || !s || typeof s !== "object") return;
      var t = s.tally && typeof s.tally === "object" ? s.tally : {};
      state.stages[k] = {
        order: Array.isArray(s.order) ? s.order : [],
        done: s.done && typeof s.done === "object" ? s.done : {},
        missed: s.missed && typeof s.missed === "object" ? s.missed : {},
        errors: int(s.errors),
        combo: int(s.combo),
        streak: int(s.streak),
        points: int(s.points),
        tally: { hits: int(t.hits), combo: int(t.combo), penalty: int(t.penalty), time: int(t.time) },
        secs: Math.max(0, Number(s.secs) || 0),
        last: 0,
        finished: !!s.finished,
        best: cleanBest(s.best)
      };
    });
  }

  global.Ligue = {
    open: open,
    get: get,
    connect: connect,
    restart: restart,
    touch: touch,
    current: current,
    setCurrent: setCurrent,
    nextOpen: nextOpen,
    next: next,
    doneCount: doneCount,
    totals: totals,
    bests: bests,
    mergeBests: mergeBests,
    started: started,
    timeBonus: timeBonus
  };
})(window);
