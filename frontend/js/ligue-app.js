// O "Ligue os pontos" só começa quando alguém entra (session.js): cada conta
// tem a sua partida guardada no navegador, e o melhor resultado de cada
// etapa vai pro ranking da turma (ligue-ranking.js).
window.Session.ready(function (user) {
  "use strict";

  var Catalog = window.LigueEtapas;
  var P = Catalog.PONTOS;
  var Game = window.Ligue;
  var Fx = window.LigueFx;
  var Ranking = window.LigueRanking;
  var Icons = window.Icons;
  var esc = window.Format.esc;
  var fmt = window.Format.int;

  Game.open(user.id);

  function el(id) { return document.getElementById(id); }

  var current = Game.current();
  var totalItems = Catalog.list.reduce(function (t, st) { return t + st.items.length; }, 0);
  // com uma etapa só, o jogo não fala em etapas
  var single = Catalog.list.length === 1;

  function restartAnim(node, cls) {
    if (!node) return;
    node.classList.remove(cls);
    void node.offsetWidth;
    node.classList.add(cls);
  }

  function conceptOf(st, key) {
    for (var i = 0; i < st.concepts.length; i++) if (st.concepts[i].key === key) return st.concepts[i];
    return null;
  }

  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }
  function ptsText(n) { return fmt(n) + (Math.abs(n) === 1 ? " ponto" : " pontos"); }

  // "ativo ou passivo", "a, b ou c"
  function orList(names) {
    names = names.map(function (n) { return n.toLowerCase(); });
    return names.length < 2 ? names.join("") : names.slice(0, -1).join(", ") + " ou " + names[names.length - 1];
  }

  // Um número que conta do valor que está na tela até o novo (quem pede
  // menos movimento já vê o número pronto).
  var counting = {};
  function countTo(node, to, ms) {
    if (!node) return;
    var id = node.id;
    cancelAnimationFrame(counting[id]);
    var from = parseInt(String(node.getAttribute("data-value") || "0"), 10) || 0;
    node.setAttribute("data-value", to);
    if (Fx.reduce || from === to) { node.textContent = fmt(to); return; }
    var t0 = null;
    var dur = ms || 450;
    function step(now) {
      if (t0 === null) t0 = now;
      var p = Math.min((now - t0) / dur, 1);
      var e = 1 - Math.pow(1 - p, 3);
      node.textContent = fmt(Math.round(from + (to - from) * e));
      if (p < 1) counting[id] = requestAnimationFrame(step);
    }
    counting[id] = requestAnimationFrame(step);
  }

  /* ============ a abertura ============ */
  (function () {
    var regra = "Cada acerto vale " + P.acerto + " pontos, e acertos seguidos valem mais.";
    if (single) {
      var only = Catalog.list[0];
      el("l-lead").textContent = "Ligue cada um dos " + only.items.length + " itens ao conceito certo: " +
        orList(only.concepts.map(function (c) { return c.name; })) + "? " + regra +
        " Quem faz mais pontos sobe no ranking da turma.";
      el("fact-stages-label").textContent = "Conceitos";
      el("fact-stages").textContent = only.concepts.length;
    } else {
      el("l-lead").textContent = "Ligue cada item ao conceito certo. São " + Catalog.list.length +
        " etapas sobre as escolhas da Vanessa e da Karine, com " + totalItems + " ligações no total. " + regra +
        " Quem faz mais pontos sobe no ranking da turma.";
      el("fact-stages-label").textContent = "Etapas";
      el("fact-stages").textContent = Catalog.list.length;
    }
    el("fact-links").textContent = totalItems;
    el("fact-points").textContent = "+" + fmt(P.acerto);
    el("how-points").innerHTML = "Cada acerto vale <strong>" + P.acerto + " pontos</strong>, e acertos seguidos valem mais. " +
      "Cada erro tira " + P.erro + ". Terminar rápido dá bônus.";
  })();

  function renderIntro() {
    var t = Game.totals();
    var started = Game.started();
    el("btn-play-text").textContent = !started ? "Começar a jogar"
      : single && Game.get(current).finished ? "Jogar de novo" : "Continuar o jogo";
    var p = el("intro-progress");
    p.hidden = !started;
    if (!started) return;
    p.innerHTML = Icons.svg("trofeu") + (!t.finished
      ? "<span>Você já começou: continue de onde parou.</span>"
      : single
        ? "<span>Seu recorde: <strong>" + ptsText(t.points) + "</strong>.</span>"
        : "<span>Você tem <strong>" + ptsText(t.points) + "</strong> e terminou <strong>" + t.finished +
          " de " + t.stages + "</strong> etapas.</span>");
  }

  el("btn-play").addEventListener("click", function () {
    if (single && Game.get(current).finished) {
      // com uma etapa só, a terminada começa de novo (o recorde fica)
      Game.restart(current);
      openStage(current);
      renderIntro();
    } else if (Game.get(current).finished) {
      var next = Game.nextOpen(current) || Game.next(current);
      if (next) openStage(next);
    }
    scrollToEl(el("sec-game"));
  });

  function scrollToEl(node) {
    var bar = document.querySelector(".topbar");
    var top = node.getBoundingClientRect().top + window.pageYOffset - (bar ? bar.offsetHeight : 0) - 12;
    window.scrollTo({ top: top, behavior: Fx.reduce ? "auto" : "smooth" });
  }

  /* ============ as etapas do alto ============ */
  function renderChips() {
    el("stages-nav").hidden = single;
    if (single) return;
    el("stages").innerHTML = Catalog.list.map(function (st, i) {
      var s = Game.get(st.key);
      var on = st.key === current;
      var b = s.best;
      var label = "Etapa " + (i + 1) + ": " + st.short + (b ? ", recorde de " + ptsText(b.points) : "");
      return '<li class="lchip-cell">' +
        '<button class="lchip fx' + (on ? " is-active" : "") + (b ? " is-done" : "") + '" type="button" data-stage="' + st.key + '"' +
          (on ? ' aria-current="step"' : "") + ' aria-label="' + esc(label) + '">' +
          '<span class="lchip__num">' + (i + 1) + "</span>" +
          '<span class="lchip__body"><span class="lchip__name">' + esc(st.short) + "</span>" +
            '<span class="lchip__pts" aria-hidden="true">' + (b ? fmt(b.points) + " pts" : "Ainda não jogou") + "</span></span>" +
        "</button></li>";
    }).join("");
    // a etapa aberta aparece na faixa (no celular ela rola de lado)
    var list = el("stages");
    var act = list.querySelector(".is-active");
    if (act) {
      var cell = act.parentNode;
      var left = cell.offsetLeft - (list.clientWidth - cell.offsetWidth) / 2;
      list.scrollTo({ left: Math.max(0, left), behavior: "auto" });
    }
  }

  el("stages").addEventListener("click", function (e) {
    var b = e.target.closest(".lchip");
    if (!b) return;
    var key = b.getAttribute("data-stage");
    if (key === current) return;
    openStage(key);
  });

  /* ============ a etapa ============ */
  var board = window.LigueBoard.create(el("board"), {
    onTry: onTry,
    onLocked: onLocked,
    onMissed: onMissed,
    onReview: onReview,
    onNeedItem: onNeedItem,
    onGrab: function () { hideCoach(); },
    onSelect: function (key) { if (key) hideCoach(); }
  });

  function openStage(key) {
    if (!Catalog.byKey(key)) key = Catalog.list[0].key;
    Game.setCurrent(key);
    current = key;
    var st = Catalog.byKey(key);
    var s = Game.get(key);
    var idx = Catalog.list.indexOf(st);
    el("stage-ico").innerHTML = Icons.tile(st.icon, st.tone, "itile--lg");
    el("stage-kicker").textContent = (single ? "" : "Etapa " + (idx + 1) + " de " + Catalog.list.length + " · ") +
      "Aula: " + st.lesson;
    el("stage-title").textContent = st.title;
    el("stage-lead").textContent = st.lead;
    board.render(st, s.order, s.done);
    Game.touch(key);
    hideCoach();
    el("hud-points").setAttribute("data-value", s.points);
    el("hud-points").textContent = fmt(s.points);
    renderHud();
    renderChips();
    restartAnim(el("stage"), "is-in");
    preload(Game.next(key) || Game.nextOpen(key));
  }

  // as fotos da próxima etapa já vão sendo baixadas
  function preload(key) {
    var st = key && Catalog.byKey(key);
    if (!st) return;
    setTimeout(function () {
      st.items.forEach(function (it) { var img = new Image(); img.src = it.img; });
    }, 1500);
  }

  // o tempo em que a aba ficou escondida não conta
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) Game.touch(current);
  });

  /* ============ o placar da etapa ============ */
  function renderHud() {
    var st = Catalog.byKey(current);
    var s = Game.get(current);
    var doneN = Object.keys(s.done).length;
    el("hud-done").textContent = doneN;
    el("hud-total").textContent = st.items.length;
    el("hud-errors").textContent = s.errors;
    el("hud-bar").style.width = (doneN / st.items.length * 100) + "%";
    countTo(el("hud-points"), s.points);
    var combo = el("hud-combo");
    var showCombo = s.combo >= 2 && !s.finished;
    if (showCombo) {
      combo.textContent = "Sequência ×" + s.combo;
      if (combo.hidden) { combo.hidden = false; restartAnim(combo, "is-in"); }
      else restartAnim(combo, "is-bump");
    } else {
      combo.hidden = true;
    }
    el("stage").classList.toggle("is-finished", s.finished);
    el("stage-tip").textContent = s.finished
      ? (single ? "Terminou!" : "Etapa concluída!") + " Toque num item para ver de novo o porquê da ligação, ou recomece para tentar mais pontos."
      : "Arraste a linha do item até o conceito, ou toque no item e depois no conceito.";
  }

  // os pontos que sobem do conceito: "+140" (com a sequência embaixo) ou "−40"
  function popAt(conceptKey, gained, bonus, combo) {
    if (!gained) return;
    var card = document.querySelector('.lconcept[data-concept="' + conceptKey + '"]');
    if (!card) return;
    var r = card.getBoundingClientRect();
    var pop = document.createElement("span");
    pop.className = "lpop " + (gained > 0 ? "lpop--ok" : "lpop--erro");
    pop.setAttribute("aria-hidden", "true");
    pop.innerHTML = (gained > 0 ? "+" : "−") + fmt(Math.abs(gained)) +
      (bonus > 0 ? '<small class="lpop__combo">sequência ×' + combo + "</small>" : "");
    pop.style.left = (r.left + r.width / 2) + "px";
    pop.style.top = (r.top + Math.min(r.height / 2, 40)) + "px";
    document.body.appendChild(pop);
    setTimeout(function () { if (pop.parentNode) pop.parentNode.removeChild(pop); }, 1300);
  }

  /* ============ o recado do pé da tela ============ */
  var coachTimer = null;

  function coach(kind, title, html, ms) {
    var c = el("coach");
    c.hidden = true;
    void c.offsetWidth;
    c.className = "lcoach lcoach--" + kind;
    el("coach-ico").innerHTML = Icons.svg(kind === "ok" ? "conferir" : kind === "erro" ? "alerta" : "ligar");
    el("coach-title").textContent = title;
    el("coach-text").innerHTML = html;
    c.hidden = false;
    clearTimeout(coachTimer);
    coachTimer = setTimeout(hideCoach, ms || 6000);
  }

  function hideCoach() {
    clearTimeout(coachTimer);
    var c = el("coach");
    if (c.hidden) return;
    c.classList.add("is-leaving");
    setTimeout(function () { if (c.classList.contains("is-leaving")) c.hidden = true; }, 220);
  }
  el("coach-close").addEventListener("click", hideCoach);

  /* ============ jogar ============ */
  function onTry(itemKey, conceptKey) {
    var res = Game.connect(current, itemKey, conceptKey);
    if (res.ignored) return res;
    if (res.ok) { Fx.play("ok"); Fx.buzz(18); }
    else { Fx.play("erro"); Fx.buzz([40, 60, 40]); }
    return res;
  }

  function onLocked(itemKey, conceptKey, res) {
    var st = Catalog.byKey(current);
    var c = conceptOf(st, conceptKey);
    renderHud();
    restartAnim(el("hud-done").parentNode, "is-bump");
    restartAnim(el("hud-points").parentNode, "is-up");
    popAt(conceptKey, res.gained, res.bonus, res.combo);
    var title = res.combo >= 3 ? res.combo + " acertos seguidos!" : pick(["Isso!", "Boa!", "Mandou bem!", "Certinho!", "Exato!"]);
    coach("ok", title, pairHTML(res.item, c) + esc(res.item.why));
    if (res.finished) finishStage(res);
  }

  // "Imóvel para alugar → [Ativo]", com a cor do conceito
  function pairHTML(item, c) {
    return '<span class="lcoach__pair"><strong>' + esc(item.name) + "</strong>" +
      '<span class="lcoach__arrow" aria-hidden="true">→</span>' +
      '<span class="ltag tone-' + c.tone + '">' + esc(c.name) + "</span></span>";
  }

  function onMissed(itemKey, conceptKey, res) {
    renderHud();
    restartAnim(el("hud-errors").parentNode, "is-shake");
    if (res.gained < 0) restartAnim(el("hud-points").parentNode, "is-down");
    popAt(conceptKey, res.gained, 0, 0);
    coach("erro", pick(["Ops!", "Quase!", "Não é bem isso."]),
      esc(res.item.hint) + (res.gained < 0
        ? ' <span class="lcoach__lost">−' + fmt(-res.gained) + " pontos, e a sequência recomeça.</span>"
        : ""), 7000);
  }

  function onReview(itemKey, conceptKey) {
    var st = Catalog.byKey(current);
    var it = null;
    st.items.forEach(function (i) { if (i.key === itemKey) it = i; });
    var c = conceptOf(st, conceptKey);
    if (!it || !c) return;
    coach("ok", "Por que essa ligação?", pairHTML(it, c) + esc(it.why));
  }

  function onNeedItem() {
    coach("info", "Primeiro, um item", "Toque num item da coluna da esquerda e depois no conceito. Ou arraste a linha do item até o conceito.", 4500);
  }

  /* ============ o ranking ============ */
  var rankMe = null;      // { pos, total } da última leitura do ranking
  var rankFresh = false;  // a leitura já tem o resultado da etapa que acabou

  function rankResult() {
    var t = Game.totals();
    return {
      scores: { pontos: t.points, acertos: t.firstTry, sequencia: t.streak, etapas: t.finished },
      picks: Game.bests()
    };
  }

  function rankName() {
    return (window.Session.fullName && window.Session.fullName()) || String(user.email || "").split("@")[0];
  }

  function onRank(me) {
    rankMe = me;
    rankFresh = true;
    renderDoneRank();
  }

  // Primeiro traz o melhor de cada etapa que ficou no banco (o aluno pode
  // ter jogado em outro aparelho); depois mostra o ranking.
  Ranking.mine(user.id).then(function (picks) {
    if (Game.mergeBests(picks)) { renderChips(); renderIntro(); }
    Ranking.show(el("ranking"), { userId: user.id, name: rankName, result: rankResult, onRank: onRank },
      Game.totals().finished > 0);
  });

  /* ============ o fim da etapa ============ */
  function finishStage(res) {
    renderChips();
    renderIntro();
    rankFresh = false;
    Ranking.update();
    setTimeout(function () {
      board.celebrate();
      Fx.confetti();
      Fx.play("fim");
      Fx.buzz([20, 40, 20, 40, 60]);
    }, 520);
    setTimeout(function () { showDone(res); }, Fx.reduce ? 600 : 1700);
  }

  var dlg = el("done");

  function tallyRow(label, detail, value, cls) {
    return '<li class="ldone__trow' + (cls ? " " + cls : "") + '">' +
      '<span class="ldone__tlabel">' + label + (detail ? ' <span class="ldone__tdetail">' + detail + "</span>" : "") + "</span>" +
      '<span class="ldone__tval">' + value + "</span></li>";
  }

  function renderDoneRank() {
    var p = el("done-rank");
    if (!dlg.open) return;
    if (!rankFresh) {
      p.hidden = false;
      p.innerHTML = Icons.svg("trofeu") + "<span>Salvando os seus pontos no ranking…</span>";
      return;
    }
    if (!rankMe) { p.hidden = true; return; }
    p.hidden = false;
    p.innerHTML = Icons.svg("trofeu") + "<span>" + (rankMe.total < 2
      ? "Você está no ranking da turma. Quando mais gente jogar, dá para ver a sua posição."
      : "Você está em <strong>" + rankMe.pos + "º lugar</strong> no ranking da turma, entre " + rankMe.total + " jogadores.") +
      "</span>";
  }

  function showDone(res) {
    var st = Catalog.byKey(current);
    var s = Game.get(current);
    var idx = Catalog.list.indexOf(st);
    var r = res.result;
    var t = Game.totals();
    var all = t.finished === t.stages;
    var next = Game.nextOpen(current) || Game.next(current);
    var hits = st.items.length;

    el("done-medal").innerHTML = Icons.tile("trofeu", "amber", "itile--lg");
    el("done-kicker").textContent = single ? "Atividade concluída"
      : "Etapa " + (idx + 1) + " de " + Catalog.list.length + " concluída";
    el("done-title").textContent = s.errors === 0 ? "Perfeito!" : s.errors <= 2 ? "Mandou bem!" : single ? "Você terminou!" : "Etapa concluída!";
    el("done-sub").textContent = s.errors === 0
      ? "Você ligou tudo de primeira, sem nenhum erro."
      : "Você terminou com " + s.errors + (s.errors === 1 ? " erro" : " erros") +
        ". Sem errar, a sequência vai mais longe e os pontos sobem!";

    var rec = el("done-record");
    rec.hidden = res.prev == null;
    rec.className = "ldone__record" + (res.record ? " is-new" : "");
    if (res.prev != null) {
      rec.textContent = res.record
        ? "Novo recorde! O anterior era " + ptsText(res.prev) + "."
        : "O seu recorde" + (single ? "" : " nesta etapa") + " continua " + ptsText(res.prev) + ".";
    }

    el("done-tally").innerHTML =
      tallyRow("Acertos", hits + " × " + P.acerto, "+" + fmt(s.tally.hits)) +
      tallyRow("Sequência", "a maior foi de " + r.streak, "+" + fmt(s.tally.combo)) +
      tallyRow("Tempo", r.secs + " s", "+" + fmt(s.tally.time)) +
      // erro antes de ter ponto não tira nada: aparece 0, sem o sinal
      (s.errors ? tallyRow("Erros", String(s.errors), s.tally.penalty ? "−" + fmt(s.tally.penalty) : "0",
        s.tally.penalty ? "is-minus" : "") : "") +
      tallyRow("Total", "", fmt(r.points), "is-total");

    // o troféu de todas as etapas (com uma só, não faz sentido)
    var total = el("done-total");
    total.hidden = single || !all;
    if (!single && all) {
      total.innerHTML = Icons.tile("trofeu", "amber", "itile--lg") +
        "<div><p class=\"ldone__total-title\">Você terminou todas as etapas!</p>" +
        "<p>Somando o melhor de cada uma, você tem <strong>" + ptsText(t.points) + "</strong> no ranking.</p></div>";
    }

    el("done-list").innerHTML = st.items.map(function (it) {
      var c = conceptOf(st, it.concept);
      return '<li class="ldone__row">' +
        '<img class="ldone__img" src="' + esc(it.img) + '" alt="" loading="lazy">' +
        '<div class="ldone__body"><p class="ldone__pair"><span class="ldone__name">' + esc(it.name) + "</span>" +
          '<span class="ldone__tag tone-' + c.tone + '">' + esc(c.name) + "</span></p>" +
          '<p class="ldone__why">' + esc(it.why) + "</p></div></li>";
    }).join("");

    el("done-next-text").textContent = next ? "Próxima etapa" : "Ver o ranking";
    el("done-next").setAttribute("data-next", next || "");

    var num = el("done-points");
    num.setAttribute("data-value", 0);
    num.textContent = "0";

    if (typeof dlg.showModal === "function") dlg.showModal();
    else dlg.setAttribute("open", "");
    dlg.querySelector(".ldone__scroll").scrollTop = 0;
    restartAnim(dlg, "is-in");
    renderDoneRank();

    // os pontos contam de 0 até o total, e o troféu brilha no fim
    setTimeout(function () {
      countTo(num, r.points, 1100);
      setTimeout(function () {
        Fx.play("estrela");
        var m = el("done-medal").getBoundingClientRect();
        Fx.burst(m.left + m.width / 2, m.top + m.height / 2, "amber");
        restartAnim(el("done-medal"), "is-pop");
      }, Fx.reduce ? 0 : 1100);
    }, Fx.reduce ? 0 : 350);
  }

  function closeDone() {
    if (typeof dlg.close === "function") dlg.close();
    else dlg.removeAttribute("open");
  }

  el("done-again").addEventListener("click", function () {
    closeDone();
    Game.restart(current);
    openStage(current);
    renderIntro();
    scrollToEl(el("sec-game"));
  });

  el("done-next").addEventListener("click", function () {
    var next = this.getAttribute("data-next");
    closeDone();
    if (next) {
      openStage(next);
      scrollToEl(el("sec-game"));
    } else {
      scrollToEl(el("ranking"));
    }
  });

  // tocar fora do cartão (no fundo escuro) fecha
  dlg.addEventListener("click", function (e) {
    if (e.target === dlg) closeDone();
  });

  /* ============ os botões da etapa ============ */
  el("btn-restart").addEventListener("click", function () {
    var s = Game.get(current);
    var feito = Object.keys(s.done).length > 0 || s.errors > 0;
    if (feito && !s.finished && !window.confirm("Apagar as ligações desta etapa e começar de novo?")) return;
    Game.restart(current);
    openStage(current);
    renderIntro();
  });

  function renderSound() {
    var off = Fx.isMuted();
    var b = el("btn-sound");
    b.innerHTML = Icons.svg(off ? "mudo" : "som");
    b.setAttribute("aria-pressed", off ? "false" : "true");
    b.setAttribute("aria-label", off ? "Ligar o som" : "Desligar o som");
    b.title = off ? "Ligar o som" : "Desligar o som";
  }
  el("btn-sound").addEventListener("click", function () {
    Fx.setMuted(!Fx.isMuted());
    renderSound();
    if (!Fx.isMuted()) Fx.play("ok");
  });

  /* ============ começar ============ */
  renderSound();
  renderIntro();
  openStage(current);

  // a animação da abertura (como jogar) para quem pede menos movimento
  if (Fx.reduce) {
    Array.prototype.forEach.call(document.querySelectorAll(".lhow__demo animate, .lhow__demo animateMotion"), function (a) {
      a.parentNode.removeChild(a);
    });
  }
});

// Os créditos das fotos, no rodapé (backend/js/ligue-creditos.js), na
// ordem das etapas. Aparecem mesmo antes de entrar.
(function () {
  "use strict";
  var list = document.getElementById("credits-list");
  var credits = window.LigueCreditos;
  var Catalog = window.LigueEtapas;
  if (!list || !credits || !Catalog) return;
  var esc = window.Format.esc;

  function link(url, text) {
    return /^https?:\/\//.test(url || "")
      ? '<a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + text + "</a>"
      : text;
  }

  var rows = [];
  Catalog.list.forEach(function (st) {
    st.items.forEach(function (it) {
      var c = credits[st.key + "-" + it.key];
      if (!c) return;
      var titulo = c.titulo ? "“" + esc(c.titulo) + "”" : "Foto";
      rows.push("<li><strong>" + esc(it.name) + ":</strong> " + link(c.fonte, titulo) +
        (c.autor ? ", de " + link(c.autorUrl, esc(c.autor)) : "") +
        " (" + link(c.licencaUrl, esc(c.licenca)) + ")</li>");
    });
  });
  list.innerHTML = rows.join("");
  if (!rows.length) document.getElementById("credits").hidden = true;
})();
