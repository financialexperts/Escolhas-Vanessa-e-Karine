// O "Ligue os pontos" só começa quando alguém entra (session.js): cada conta
// tem a sua partida guardada no navegador.
window.Session.ready(function (user) {
  "use strict";

  var Catalog = window.LigueEtapas;
  var Game = window.Ligue;
  var Fx = window.LigueFx;
  var Icons = window.Icons;
  var esc = window.Format.esc;

  Game.open(user.id);

  function el(id) { return document.getElementById(id); }

  var current = Game.current();
  var totalItems = Catalog.list.reduce(function (t, st) { return t + st.items.length; }, 0);
  var maxStars = Catalog.list.length * Catalog.maxStars;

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

  // com uma etapa só (a de ativo ou passivo), o jogo não fala em etapas
  var single = Catalog.list.length === 1;

  // "ativo ou passivo", "a, b ou c"
  function orList(names) {
    names = names.map(function (n) { return n.toLowerCase(); });
    return names.length < 2 ? names.join("") : names.slice(0, -1).join(", ") + " ou " + names[names.length - 1];
  }

  /* ============ a abertura ============ */
  if (single) {
    var only = Catalog.list[0];
    el("l-lead").textContent = "Ligue cada um dos " + only.items.length + " itens ao conceito certo: " +
      orList(only.concepts.map(function (c) { return c.name; })) +
      "? Acerte todos de primeira para ganhar as " + Catalog.maxStars + " estrelas.";
    el("fact-stages-label").textContent = "Conceitos";
    el("fact-stages").textContent = only.concepts.length;
  } else {
    el("l-lead").textContent = "Ligue cada item ao conceito certo. São " + Catalog.list.length +
      " etapas, com " + totalItems + " ligações no total. Acerte de primeira para ganhar as " +
      Catalog.maxStars + " estrelas de cada etapa.";
    el("fact-stages-label").textContent = "Etapas";
    el("fact-stages").textContent = Catalog.list.length;
  }
  el("fact-links").textContent = totalItems;
  el("fact-stars").textContent = "até " + maxStars;

  function renderIntro() {
    var t = Game.totals();
    var started = Game.started();
    var s = Game.get(current);
    el("btn-play-text").textContent = !started ? "Começar a jogar"
      : single && s.finished ? "Jogar de novo" : "Continuar o jogo";
    var p = el("intro-progress");
    p.hidden = !started;
    if (!started) return;
    p.innerHTML = Icons.svg("estrela") + (single
      ? (s.best
          ? "<span>Seu recorde: <strong>" + s.best + " de " + Catalog.maxStars + "</strong> estrelas.</span>"
          : "<span>Você já começou: continue de onde parou.</span>")
      : "<span>Você já tem <strong>" + t.stars + " de " + t.maxStars +
        "</strong> estrelas e terminou <strong>" + t.finished + " de " + t.stages + "</strong> etapas.</span>");
  }

  el("btn-play").addEventListener("click", function () {
    if (single && Game.get(current).finished) {
      // com uma etapa só, a terminada começa de novo (o recorde fica)
      Game.restart(current);
      openStage(current);
      renderIntro();
    } else {
      var next = Game.get(current).finished ? Game.nextOpen(current) : current;
      if (next && next !== current) openStage(next);
    }
    scrollToStage();
  });

  function scrollToStage() {
    var bar = document.querySelector(".topbar");
    var top = el("sec-game").getBoundingClientRect().top + window.pageYOffset - (bar ? bar.offsetHeight : 0) - 12;
    window.scrollTo({ top: top, behavior: Fx.reduce ? "auto" : "smooth" });
  }

  /* ============ as etapas do alto ============ */
  function starsHTML(n, cls) {
    var out = "";
    for (var i = 0; i < Catalog.maxStars; i++) {
      out += '<span class="' + cls + (i < n ? " is-on" : "") + '">' + Icons.svg("estrela") + "</span>";
    }
    return out;
  }

  function renderChips() {
    el("stages-nav").hidden = single;
    if (single) return;
    el("stages").innerHTML = Catalog.list.map(function (st, i) {
      var s = Game.get(st.key);
      var on = st.key === current;
      var label = "Etapa " + (i + 1) + ": " + st.short +
        (s.finished ? ", concluída com " + s.best + (s.best === 1 ? " estrela" : " estrelas") : "");
      return '<li class="lchip-cell">' +
        '<button class="lchip fx' + (on ? " is-active" : "") + (s.finished ? " is-done" : "") + '" type="button" data-stage="' + st.key + '"' +
          (on ? ' aria-current="step"' : "") + ' aria-label="' + esc(label) + '">' +
          '<span class="lchip__num">' + (i + 1) + "</span>" +
          '<span class="lchip__body"><span class="lchip__name">' + esc(st.short) + "</span>" +
            '<span class="lchip__stars" aria-hidden="true">' + starsHTML(s.best || 0, "lchip__star") + "</span></span>" +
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
    hideCoach();
    renderHud(false);
    renderChips();
    restartAnim(el("stage"), "is-in");
    preload(Game.nextOpen(key));
  }

  // as fotos da próxima etapa já vão sendo baixadas
  function preload(key) {
    var st = key && Catalog.byKey(key);
    if (!st) return;
    setTimeout(function () {
      st.items.forEach(function (it) { var img = new Image(); img.src = it.img; });
    }, 1500);
  }

  /* ============ o placar da etapa ============ */
  function renderHud(animated, lostStar) {
    var st = Catalog.byKey(current);
    var s = Game.get(current);
    var doneN = Object.keys(s.done).length;
    var stars = Catalog.starsFor(s.errors);
    el("hud-done").textContent = doneN;
    el("hud-total").textContent = st.items.length;
    el("hud-errors").textContent = s.errors;
    el("hud-bar").style.width = (doneN / st.items.length * 100) + "%";
    var box = el("hud-stars");
    box.setAttribute("aria-label", stars + (stars === 1 ? " estrela" : " estrelas") + " nesta partida");
    var spans = box.querySelectorAll(".lhud__star");
    Array.prototype.forEach.call(spans, function (sp, i) {
      var on = i < stars;
      if (!on && animated && lostStar && i === stars) {
        sp.classList.remove("is-on");
        restartAnim(sp, "is-breaking");
      } else {
        sp.classList.toggle("is-on", on);
        if (on) sp.classList.remove("is-breaking");
      }
    });
    el("stage").classList.toggle("is-finished", s.finished && doneN === st.items.length);
    el("stage-tip").textContent = s.finished && doneN === st.items.length
      ? "Etapa concluída! Toque num item para ver de novo o porquê da ligação."
      : "Arraste a linha do item até o conceito, ou toque no item e depois no conceito.";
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
    renderHud(true);
    restartAnim(el("hud-done").parentNode, "is-bump");
    coach("ok", pick(["Isso!", "Boa!", "Mandou bem!", "Certinho!", "Exato!"]), pairHTML(res.item, c) + esc(res.item.why));
    if (res.finished) finishStage();
  }

  // "Carro para trabalhar com aplicativo → [Ativo]", com a cor do conceito
  function pairHTML(item, c) {
    return '<span class="lcoach__pair"><strong>' + esc(item.name) + "</strong>" +
      '<span class="lcoach__arrow" aria-hidden="true">→</span>' +
      '<span class="ltag tone-' + c.tone + '">' + esc(c.name) + "</span></span>";
  }

  function onMissed(itemKey, conceptKey, res) {
    renderHud(true, res.lostStar);
    restartAnim(el("hud-errors").parentNode, "is-shake");
    coach("erro", pick(["Ops!", "Quase!", "Não é bem isso."]),
      esc(res.item.hint) + (res.lostStar ? ' <span class="lcoach__lost">Lá se foi uma estrela.</span>' : ""), 7000);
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

  /* ============ o fim da etapa ============ */
  function finishStage() {
    renderChips();
    renderIntro();
    setTimeout(function () {
      board.celebrate();
      Fx.confetti();
      Fx.play("fim");
      Fx.buzz([20, 40, 20, 40, 60]);
    }, 520);
    setTimeout(showDone, Fx.reduce ? 600 : 1700);
  }

  var dlg = el("done");

  function showDone() {
    var st = Catalog.byKey(current);
    var s = Game.get(current);
    var idx = Catalog.list.indexOf(st);
    var stars = Catalog.starsFor(s.errors);
    var t = Game.totals();
    var all = t.finished === t.stages;
    var next = Game.nextOpen(current);

    el("done-kicker").textContent = single ? "Atividade concluída"
      : "Etapa " + (idx + 1) + " de " + Catalog.list.length + " concluída";
    el("done-title").textContent = stars === 3 ? "Perfeito!" : stars === 2 ? "Mandou bem!" : "Etapa concluída!";
    el("done-sub").textContent = s.errors === 0
      ? "Você ligou tudo de primeira, sem nenhum erro."
      : "Você terminou com " + s.errors + (s.errors === 1 ? " erro" : " erros") +
        (stars < 3 ? ". Sem erros, são 3 estrelas: dá para tentar de novo!" : ".");
    el("done-stars").innerHTML = starsHTML(0, "ldone__star");

    // o troféu de todas as etapas (com uma só, não faz sentido)
    var total = el("done-total");
    total.hidden = single || !all;
    if (!single && all) {
      total.innerHTML = Icons.tile("trofeu", "amber", "itile--lg") +
        "<div><p class=\"ldone__total-title\">Você terminou todas as etapas!</p>" +
        "<p>No total, você tem <strong>" + t.stars + " de " + t.maxStars + "</strong> estrelas.</p></div>";
    }

    el("done-list").innerHTML = st.items.map(function (it) {
      var c = conceptOf(st, it.concept);
      return '<li class="ldone__row">' +
        '<img class="ldone__img" src="' + esc(it.img) + '" alt="" loading="lazy">' +
        '<div class="ldone__body"><p class="ldone__pair"><span class="ldone__name">' + esc(it.name) + "</span>" +
          '<span class="ldone__tag tone-' + c.tone + '">' + esc(c.name) + "</span></p>" +
          '<p class="ldone__why">' + esc(it.why) + "</p></div></li>";
    }).join("");

    el("done-next-text").textContent = next ? "Próxima etapa" : "Fechar";
    el("done-next").setAttribute("data-next", next || "");

    if (typeof dlg.showModal === "function") dlg.showModal();
    else dlg.setAttribute("open", "");
    dlg.querySelector(".ldone__scroll").scrollTop = 0;
    restartAnim(dlg, "is-in");

    // as estrelas acendem uma por uma
    var spans = dlg.querySelectorAll(".ldone__star");
    for (var i = 0; i < stars; i++) {
      (function (i) {
        setTimeout(function () {
          spans[i].classList.add("is-on");
          Fx.play("estrela");
          var r = spans[i].getBoundingClientRect();
          Fx.burst(r.left + r.width / 2, r.top + r.height / 2, "amber");
        }, (Fx.reduce ? 0 : 380) + i * (Fx.reduce ? 0 : 320));
      })(i);
    }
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
    scrollToStage();
  });

  el("done-next").addEventListener("click", function () {
    var next = this.getAttribute("data-next");
    closeDone();
    if (next) {
      openStage(next);
      scrollToStage();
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
