// A Cruzadinha só começa quando alguém entra (session.js): cada conta tem a
// sua partida guardada no navegador, e o melhor resultado vai pro ranking
// da turma (ligue-ranking.js, o mesmo do "Ligue os pontos", com
// game = "cruzadinha").
//
// O jogo: a grade (cruzadinha-grade.js), as dicas, o relógio e, no celular,
// o teclado da cruzadinha no pé da tela (o teclado do celular não abre). O
// estado (letras, palavras certas, erros, dicas, tempo) fica no cruzadinha.js.
window.Session.ready(function (user) {
  "use strict";

  var D = window.CruzaPalavras;
  var P = D.PONTOS;
  var Game = window.Cruza;
  var Fx = window.LigueFx;
  var Ranking = window.LigueRanking;
  var Icons = window.Icons;
  var esc = window.Format.esc;
  var fmt = window.Format.int;
  var GAME = "cruzadinha";

  function el(id) { return document.getElementById(id); }

  var grade = window.CruzaGrade.make(D.list, D.grade, D.semente);
  if (!grade) {
    el("x-lead").textContent = "Não deu para montar a cruzadinha com as palavras de backend/js/cruzadinha-palavras.js.";
    return;
  }
  Game.open(user.id, grade);

  var byKey = {};
  grade.words.forEach(function (w) { byKey[w.key] = w; });
  var total = grade.words.length;

  // no celular e no tablet, a dica e o teclado ficam no pé da tela
  var dockMQ = window.matchMedia("(max-width: 900px), (pointer: coarse)");
  function docked() { return dockMQ.matches; }

  function restartAnim(node, cls, ms) {
    if (!node) return;
    clearTimeout(node["_t_" + cls]);
    node.classList.remove(cls);
    void node.offsetWidth;
    node.classList.add(cls);
    if (ms) node["_t_" + cls] = setTimeout(function () { node.classList.remove(cls); }, ms);
  }

  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }
  function ptsText(n) { return fmt(n) + (Math.abs(n) === 1 ? " ponto" : " pontos"); }

  // 252 vira "4:12"
  function clockText(secs) {
    secs = Math.max(0, Math.floor(secs));
    var m = Math.floor(secs / 60), s = secs % 60;
    return m + ":" + (s < 10 ? "0" : "") + s;
  }
  // 252 vira "4min 12s"; 45 vira "45s"
  function timeText(secs) {
    secs = Math.max(0, Math.round(secs));
    var m = Math.floor(secs / 60), s = secs % 60;
    return m ? m + "min" + (s ? " " + s + "s" : "") : s + "s";
  }

  var ARROW = {
    a: '<svg class="xarrow" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 8h11M9.5 4l4 4-4 4"/></svg>',
    d: '<svg class="xarrow" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.5v11M4 9.5l4 4 4-4"/></svg>'
  };
  var DIR_NAME = { a: "Horizontal", d: "Vertical" };

  /* ============ a abertura ============ */
  (function () {
    el("x-lead").textContent = "Leia as dicas e complete as " + total + " palavras da aula. O relógio começa quando você " +
      "toca em Começar: quanto mais rápido você terminar, mais pontos. Quem faz mais pontos sobe no ranking da turma.";
    el("fact-words").textContent = total;
    el("fact-finish").textContent = "+" + fmt(P.terminar);
    el("fact-second").textContent = "+" + fmt(P.porSegundo);
    el("how-err").textContent = P.erroSegundos + " s";
    el("how-points").innerHTML = "O relógio começa quando você toca em <strong>Começar</strong>. Terminando, você ganha " +
      fmt(P.terminar) + " pontos e mais " + P.porSegundo + " por segundo que sobrar de " + Math.round(P.limite / 60) + " minutos.";
    el("x-demo").innerHTML = demoSVG();
  })();

  // A demonstração: ATIVO entra letra por letra e fica verde; depois DONO,
  // em pé, cruzando no O. Tudo em SVG animado, que se repete.
  function demoSVG() {
    var S = 30, G = 4, X0 = 57, Y0 = 18, DUR = "6.4s";
    function x(c) { return X0 + c * (S + G); }
    function y(r) { return Y0 + r * (S + G); }
    // [t, valor]: t de 0 a 1 no ciclo
    function anim(attr, pairs, mode) {
      if (Fx.reduce) return "";
      if (pairs[0][0] !== 0) pairs.unshift([0, pairs[0][1]]);
      if (pairs[pairs.length - 1][0] !== 1) pairs.push([1, pairs[pairs.length - 1][1]]);
      return '<animate attributeName="' + attr + '" dur="' + DUR + '" repeatCount="indefinite" calcMode="' + (mode || "discrete") + '" keyTimes="' +
        pairs.map(function (p) { return p[0]; }).join(";") + '" values="' + pairs.map(function (p) { return p[1]; }).join(";") + '"/>';
    }
    var cells = [
      // [linha, coluna, letra, quando entra, quando fica verde, número]
      [1, 0, "A", 0.08, 0.38, 2], [1, 1, "T", 0.14, 0.40], [1, 2, "I", 0.20, 0.42], [1, 3, "V", 0.26, 0.44],
      [1, 4, "O", 0.32, 0.46], [0, 4, "D", 0.55, 0.72, 1], [2, 4, "N", 0.61, 0.76], [3, 4, "O", 0.67, 0.78]
    ];
    var words = { ativo: [0.04, 0.38], dono: [0.5, 0.72] };
    var out = "";
    cells.forEach(function (c) {
      var r = c[0], col = c[1], cx = x(col), cy = y(r);
      var inDono = col === 4, inAtivo = r === 1;
      var wordOn = [[0, 0]];
      if (inAtivo) wordOn.push([words.ativo[0], 1], [words.ativo[1], 0]);
      if (inDono && !inAtivo) wordOn.push([words.dono[0], 1], [words.dono[1], 0]);
      out += '<rect class="xd-cell" x="' + cx + '" y="' + cy + '" width="' + S + '" height="' + S + '" rx="6"/>';
      out += '<rect class="xd-word" x="' + cx + '" y="' + cy + '" width="' + S + '" height="' + S + '" rx="6" opacity="' + (Fx.reduce ? 0 : 0) + '">' +
        anim("opacity", wordOn) + "</rect>";
      out += '<rect class="xd-ok" x="' + cx + '" y="' + cy + '" width="' + S + '" height="' + S + '" rx="6" opacity="' + (Fx.reduce ? 1 : 0) + '">' +
        anim("opacity", [[0, 0], [c[4], 1], [0.93, 1], [0.97, 0]]) + "</rect>";
      if (c[5]) out += '<text class="xd-num" x="' + (cx + 3.5) + '" y="' + (cy + 9) + '">' + c[5] + "</text>";
      out += '<text class="xd-l" x="' + (cx + S / 2) + '" y="' + (cy + S / 2 + 6) + '" opacity="' + (Fx.reduce ? 1 : 0) + '">' + c[2] +
        anim("opacity", [[0, 0], [c[3], 1], [0.93, 1], [0.97, 0]]) + "</text>";
    });
    // o cursor: anda pelas casas, na hora em que cada letra entra
    if (!Fx.reduce) {
      var path = [[0, 1, 0], [0.08, 1, 1], [0.14, 1, 2], [0.20, 1, 3], [0.26, 1, 4], [0.32, 1, 4], [0.5, 0, 4], [0.55, 2, 4], [0.61, 3, 4]];
      out += '<rect class="xd-cur" width="' + S + '" height="' + S + '" rx="6" x="' + x(0) + '" y="' + y(1) + '">' +
        anim("x", path.map(function (p) { return [p[0], x(p[2])]; })) +
        anim("y", path.map(function (p) { return [p[0], y(p[1])]; })) +
        anim("opacity", [[0, 1], [0.36, 0], [0.5, 1], [0.69, 0]]) + "</rect>";
    }
    return '<svg viewBox="0 0 284 172" focusable="false">' + out + "</svg>";
  }

  function renderIntro() {
    var s = Game.get();
    el("btn-play-text").textContent = s.finished ? "Jogar de novo" : s.started ? "Continuar a cruzadinha" : "Começar a cruzadinha";
    var p = el("intro-progress");
    var b = s.best;
    var msg = "";
    if (s.started && !s.finished) {
      msg = "Você já começou: o relógio está parado em <strong>" + clockText(Game.clock()) + "</strong>.";
    } else if (b) {
      msg = "Seu recorde: <strong>" + ptsText(b.points) + "</strong>, em " + timeText(b.secs) + ".";
    }
    p.hidden = !msg;
    if (msg) p.innerHTML = Icons.svg("trofeu") + "<span>" + msg + "</span>";
  }

  /* ============ o cartão do jogo ============ */
  el("stage-ico").innerHTML = Icons.tile("grade", "violet", "itile--lg");
  el("stage-kicker").textContent = "Aula: " + D.lesson;
  el("stage-title").textContent = D.title;
  el("stage-lead").textContent = "Leia a dica e escreva a palavra, sem acento: patrimônio entra como PATRIMONIO.";
  el("hud-total").textContent = total;
  el("btn-hint-text").innerHTML = "Dica <small>+" + P.dicaSegundos + " s</small>";

  /* ============ a grade ============ */
  var cellEls = {};
  var gridEl = el("grid");

  function buildGrid() {
    gridEl.style.setProperty("--cols", grade.cols);
    gridEl.style.setProperty("--rows", grade.rows);
    var html = "";
    Object.keys(grade.cells).forEach(function (k) {
      var c = grade.cells[k];
      html += '<div class="xcell" data-cell="' + k + '" style="grid-row:' + (c.r + 1) + ";grid-column:" + (c.c + 1) +
        ";--o:" + (c.r + c.c) + '">' + (c.num ? '<span class="xcell__n">' + c.num + "</span>" : "") +
        '<span class="xcell__l"></span></div>';
    });
    gridEl.innerHTML = html;
    cellEls = {};
    Array.prototype.forEach.call(gridEl.querySelectorAll(".xcell"), function (n) {
      cellEls[n.getAttribute("data-cell")] = n;
    });
  }

  // as dicas: deitadas e em pé
  function buildClues() {
    function group(dir, title, tone) {
      var list = grade.words.filter(function (w) { return w.dir === dir; });
      return '<section class="xclues__group">' +
        '<h3 class="xclues__title"><span class="itile itile--' + tone + '" aria-hidden="true">' + ARROW[dir] + "</span>" + title +
          '<small data-count="' + dir + '"></small></h3>' +
        '<ol class="xclues__list">' + list.map(function (w) {
          return '<li><button class="xcl" type="button" data-word="' + w.key + '">' +
            '<span class="xcl__n">' + w.num + "</span>" +
            '<span class="xcl__body"><span class="xcl__text">' + esc(w.clue) + '</span><span class="xcl__ans"></span></span>' +
            "</button></li>";
        }).join("") + "</ol></section>";
    }
    el("clues").innerHTML = group("a", "Horizontais", "violet") + group("d", "Verticais", "blue");
  }

  // as dicas do alto da grade (computador) e do pé da tela (celular)
  function buildClueBars() {
    var prev = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3.5 5.5 8l4.5 4.5"/></svg>';
    var next = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5"/></svg>';
    ["clue-inline", "clue-dock"].forEach(function (id) {
      el(id).innerHTML =
        '<button class="xclue__nav" type="button" data-nav="-1" aria-label="Dica anterior">' + prev + "</button>" +
        '<div class="xclue__main" data-flip role="button" tabindex="-1" title="Tocar troca entre deitada e em pé">' +
          '<span class="xclue__top"><span class="xclue__tag"></span>' +
          '<button class="xclue__clock" type="button" data-pause aria-label="Pausar o relógio" title="Pausar o relógio">' + Icons.svg("cronometro") + '<span data-clock>0:00</span></button>' +
          "</span>" +
          '<span class="xclue__text"></span>' +
        "</div>" +
        '<button class="xclue__nav" type="button" data-nav="1" aria-label="Próxima dica">' + next + "</button>";
    });
  }

  /* ============ a casa marcada ============ */
  var sel = { cell: null, dir: "a" };
  var ghosts = {};       // casa -> letra errada que ainda está caindo (animação)
  var flipping = {};     // casa -> true enquanto ela gira (fica verde no meio)
  var newly = {};        // palavra recém-acertada (a lista anima)

  function other(dir) { return dir === "a" ? "d" : "a"; }
  function wordAt(cell, dir) {
    var c = grade.cells[cell];
    return c && c.words[dir] ? byKey[c.words[dir]] : null;
  }
  function curWord() {
    if (!sel.cell) return null;
    return wordAt(sel.cell, sel.dir) || wordAt(sel.cell, other(sel.dir));
  }
  function okCell(k) {
    var s = Game.get(), c = grade.cells[k];
    return !!((c.words.a && s.solved[c.words.a]) || (c.words.d && s.solved[c.words.d]));
  }
  function solvedCount() { return grade.words.filter(function (w) { return Game.get().solved[w.key]; }).length; }

  // a primeira casa vazia da palavra (ou a primeira que ainda pode mudar)
  function firstOpen(w) {
    var s = Game.get();
    for (var i = 0; i < w.cells.length; i++) if (!s.locked[w.cells[i]] && !s.letters[w.cells[i]]) return w.cells[i];
    for (var j = 0; j < w.cells.length; j++) if (!s.locked[w.cells[j]]) return w.cells[j];
    return null;
  }
  // a próxima casa vazia depois de cell; se não tem, a primeira vazia
  // antes dela (dando a volta na palavra)
  function nextOpen(w, cell) {
    var s = Game.get(), at = w.cells.indexOf(cell);
    function open(k) { return !s.locked[k] && !s.letters[k]; }
    for (var i = at + 1; i < w.cells.length; i++) if (open(w.cells[i])) return w.cells[i];
    for (var j = 0; j < at; j++) if (open(w.cells[j])) return w.cells[j];
    return null;
  }
  // a próxima casa que pode mudar, depois de cell (sem dar a volta)
  function nextEditable(w, cell) {
    var s = Game.get();
    for (var i = w.cells.indexOf(cell) + 1; i < w.cells.length; i++) if (!s.locked[w.cells[i]]) return w.cells[i];
    return null;
  }

  // a próxima palavra ainda não acertada (step 1) ou a anterior (-1)
  function stepWord(from, step) {
    var list = grade.words, s = Game.get();
    var at = from ? list.indexOf(from) : -1;
    for (var i = 1; i <= list.length; i++) {
      var w = list[((at + step * i) % list.length + list.length) % list.length];
      if (!s.solved[w.key]) return w;
    }
    return null;
  }

  function select(cell, dir, quiet) {
    if (!grade.cells[cell]) return;
    var before = curWord();
    sel.cell = cell;
    if (dir) sel.dir = dir;
    if (!wordAt(cell, sel.dir)) sel.dir = other(sel.dir);
    paint();
    if (curWord() !== before) paintClueBar(true);
    if (!quiet) ensureVisible();
  }

  function selectWord(w) {
    if (!w) return;
    select(firstOpen(w) || w.cells[0], w.dir);
  }

  /* ============ desenhar ============ */
  function paint() {
    var s = Game.get();
    var w = curWord();
    var inWord = {};
    if (w && playing()) w.cells.forEach(function (k) { inWord[k] = true; });
    Object.keys(cellEls).forEach(function (k) {
      var n = cellEls[k];
      var ch = ghosts[k] || s.letters[k] || "";
      var l = n.lastChild;
      if (l.textContent !== ch) l.textContent = ch;
      n.classList.toggle("has-letter", !!ch);
      n.classList.toggle("is-ok", okCell(k) && !flipping[k]);
      n.classList.toggle("is-revealed", !!s.revealed[k]);
      n.classList.toggle("is-word", !!inWord[k]);
      n.classList.toggle("is-active", playing() && k === sel.cell);
    });
    paintClues();
  }

  function paintClues() {
    var s = Game.get();
    var w = curWord();
    var cross = sel.cell && w ? wordAt(sel.cell, other(w.dir)) : null;
    Array.prototype.forEach.call(el("clues").querySelectorAll(".xcl"), function (b) {
      var key = b.getAttribute("data-word");
      var ok = !!s.solved[key];
      b.classList.toggle("is-active", playing() && !!w && w.key === key);
      b.classList.toggle("is-cross", playing() && !!cross && cross.key === key);
      b.classList.toggle("is-ok", ok);
      b.classList.toggle("is-new", !!newly[key]);
      var ans = b.querySelector(".xcl__ans");
      var want = ok ? byKey[key].word.toUpperCase() : "";
      if (ans.textContent !== want) ans.textContent = want;
      b.setAttribute("aria-label", byKey[key].num + " " + DIR_NAME[byKey[key].dir].toLowerCase() + ": " + byKey[key].clue +
        (ok ? " Certa: " + byKey[key].word + "." : ""));
    });
    ["a", "d"].forEach(function (dir) {
      var list = grade.words.filter(function (x) { return x.dir === dir; });
      var done = list.filter(function (x) { return s.solved[x.key]; }).length;
      var c = el("clues").querySelector('[data-count="' + dir + '"]');
      if (c) c.textContent = done + "/" + list.length;
    });
  }

  var flash = null;      // { kind: "ok" | "bad", text, until }
  var flashTimer = null;

  // A dica da palavra marcada. animate: o texto entra deslizando (troca de
  // palavra). Durante um recado curto (acertou / errou), a barra mostra o
  // recado no lugar da dica.
  function paintClueBar(animate) {
    var w = curWord();
    var s = Game.get();
    ["clue-inline", "clue-dock"].forEach(function (id) {
      var bar = el(id);
      var tag = bar.querySelector(".xclue__tag");
      var text = bar.querySelector(".xclue__text");
      bar.classList.toggle("is-ok", !!flash && flash.kind === "ok");
      bar.classList.toggle("is-bad", !!flash && flash.kind === "bad");
      if (flash) {
        tag.innerHTML = flash.kind === "ok" ? ARROW[flash.dir] + "Certa!" : ARROW[flash.dir] + "Não é essa";
        text.textContent = flash.text;
        return;
      }
      if (!w) {
        tag.textContent = s.finished ? "Completa!" : "Cruzadinha";
        text.textContent = s.finished ? "Você completou as " + total + " palavras." : "Toque em Começar para ver as dicas.";
        return;
      }
      tag.innerHTML = ARROW[w.dir] + w.num + " · " + DIR_NAME[w.dir] + (s.solved[w.key] ? " · certa" : "");
      text.textContent = w.clue;
      if (animate) restartAnim(text, "is-in", 400);
    });
  }

  function flashBar(kind, w, text, ms) {
    clearTimeout(flashTimer);
    flash = { kind: kind, dir: w.dir, text: text };
    ["clue-inline", "clue-dock"].forEach(function (id) {
      var bar = el(id);
      bar.classList.remove("is-ok", "is-bad");
      void bar.offsetWidth;
    });
    paintClueBar();
    flashTimer = setTimeout(function () { flash = null; paintClueBar(true); }, ms);
  }

  // A palavra marcada (ou, se não cabe, a casa) fica à vista: abaixo da
  // barra do topo e acima do teclado do pé da tela.
  function ensureVisible() {
    var w = curWord();
    if (!w || !sel.cell || !playing()) return;
    var first = cellEls[w.cells[0]].getBoundingClientRect();
    var last = cellEls[w.cells[w.cells.length - 1]].getBoundingClientRect();
    var cur = cellEls[sel.cell].getBoundingClientRect();
    var bar = document.querySelector(".topbar");
    var topLimit = 10;
    if (bar && getComputedStyle(bar).position === "sticky") topLimit += bar.getBoundingClientRect().bottom;
    var dock = el("dock");
    var bottomLimit = window.innerHeight - 10 - (dock.hidden || dock.classList.contains("is-away") ? 0 : dock.offsetHeight);
    var top = Math.min(first.top, last.top), bottom = Math.max(first.bottom, last.bottom);
    if (bottom - top > bottomLimit - topLimit) { top = cur.top - 40; bottom = cur.bottom + 40; }
    var dy = 0;
    if (bottom > bottomLimit) dy = bottom - bottomLimit;
    if (top - dy < topLimit) dy = top - topLimit;
    if (Math.abs(dy) > 2) window.scrollBy({ top: dy, behavior: Fx.reduce ? "auto" : "smooth" });
  }

  /* ============ o placar ============ */
  function renderClock() {
    var s = Game.get();
    var t = Game.clock();
    var txt = clockText(t);
    el("hud-clock").textContent = txt;
    Array.prototype.forEach.call(document.querySelectorAll("[data-clock]"), function (n) { n.textContent = txt; });
    var running = s.started && !s.finished;
    el("hud-worth").textContent = running ? "valendo " + fmt(Game.pointsFor(t)) : "";
    el("hud-clock-box").classList.toggle("is-paused", running && !playing());
  }

  var hudKey = "";
  function renderHud() {
    renderClock();
    var s = Game.get();
    var running = s.started && !s.finished;
    var done = solvedCount();
    var key = [done, s.errors, running, playing(), s.finished, docked()].join("|");
    if (key === hudKey) return;
    hudKey = key;
    el("hud-done").textContent = done;
    el("hud-errors").textContent = s.errors;
    el("hud-bar").style.width = (done / total * 100) + "%";
    var pause = el("btn-pause");
    pause.disabled = !running;
    pause.innerHTML = Icons.svg(playing() || !running ? "pausa" : "continuar");
    var label = playing() || !running ? "Pausar o relógio" : "Continuar";
    pause.setAttribute("aria-label", label);
    pause.title = label;
    el("btn-hint").disabled = !playing();
    el("stage").classList.toggle("is-finished", s.finished);
    el("stage-tip").textContent = s.finished
      ? "Completa! As palavras aparecem nas dicas. Recomece para tentar fazer mais rápido."
      : docked()
        ? "Toque numa casa ou numa dica e escreva no teclado do pé da tela. Tocar de novo na casa troca entre deitada e em pé."
        : "Clique numa casa ou numa dica e escreva. As setas mudam de casa, o espaço troca entre deitada e em pé, e o Tab pula para a próxima palavra.";
  }

  // "+10 s" que sobe do relógio
  function penaltyPop(secs) {
    var box = el("hud-clock-box");
    restartAnim(box, "is-pen", 600);
    Array.prototype.forEach.call(document.querySelectorAll(".xclue__clock"), function (n) { restartAnim(n, "is-pen", 600); });
    // o "+10 s" sai do relógio que está à vista: o do pé da tela (celular),
    // o da dica (computador) ou o do placar
    var anchor = [el("clue-dock").querySelector(".xclue__clock"), el("clue-inline").querySelector(".xclue__clock"), el("hud-clock")]
      .filter(function (n) {
        var b = n.getBoundingClientRect();
        return b.width && b.bottom > 0 && b.top < window.innerHeight;
      })[0];
    if (!anchor) return;
    var r = anchor.getBoundingClientRect();
    var pop = document.createElement("span");
    pop.className = "lpop lpop--erro";
    pop.setAttribute("aria-hidden", "true");
    pop.textContent = "+" + secs + " s";
    pop.style.left = (r.left + r.width / 2) + "px";
    pop.style.top = (r.top + r.height / 2) + "px";
    document.body.appendChild(pop);
    setTimeout(function () { if (pop.parentNode) pop.parentNode.removeChild(pop); }, 1300);
  }

  /* ============ o recado ============ */
  var coachTimer = null;
  function coach(kind, title, html, ms) {
    var c = el("coach");
    c.hidden = true;
    void c.offsetWidth;
    c.className = "lcoach lcoach--" + kind;
    el("coach-ico").innerHTML = Icons.svg(kind === "ok" ? "conferir" : kind === "erro" ? "alerta" : "lampada");
    el("coach-title").textContent = title;
    el("coach-text").innerHTML = html;
    c.hidden = false;
    clearTimeout(coachTimer);
    coachTimer = setTimeout(hideCoach, ms || 4000);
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
  var paused = false;
  function playing() { var s = Game.get(); return s.started && !s.finished && !paused; }

  function input(ch) {
    if (!playing()) return;
    var s = Game.get();
    var w = curWord();
    if (!w) return;
    if (s.solved[w.key]) {
      w = stepWord(w, 1);
      if (!w) return;
      selectWord(w);
    }
    if (s.locked[sel.cell]) {
      var open = nextOpen(w, sel.cell) || firstOpen(w);
      if (!open) return;
      sel.cell = open;
    }
    var cell = sel.cell;
    var res = Game.type(cell, ch);
    if (!res) return;
    hideCoach();
    Fx.play("tecla");
    // a casa seguinte: a próxima vazia da palavra (ou a seguinte, se a
    // palavra está cheia)
    sel.cell = nextOpen(w, cell) || nextEditable(w, cell) || cell;
    restartAnim(cellEls[cell], "is-pop", 400);
    after(res, w);
  }

  // o que acontece depois de uma letra (ou de uma dica): as palavras que
  // ficaram completas, certas ou erradas
  function after(res, w) {
    var okWords = [], badWords = [];
    res.results.forEach(function (r) { (r.ok ? okWords : badWords).push(r); });
    badWords.forEach(function (r) {
      Object.keys(r.was || {}).forEach(function (k) { ghosts[k] = r.was[k]; });
    });
    var okKeys = okWords.map(function (r) { return r.word.key; });
    okWords.forEach(function (r) {
      r.word.cells.forEach(function (k) {
        // a casa que já era verde (da palavra que cruza ali) gira sem piscar
        var cross = grade.cells[k].words[other(r.word.dir)];
        if (!(cross && Game.get().solved[cross] && okKeys.indexOf(cross) === -1)) flipping[k] = true;
      });
    });
    if (badWords.length && badWords.some(function (r) { return r.word === w; })) {
      // volta pra primeira casa que ficou vazia
      sel.cell = firstOpen(w) || sel.cell;
    }
    paint();
    okWords.forEach(function (r, i) { wordOk(r.word, i * 160); });
    if (badWords.length) wordBad(badWords);
    renderHud();
    if (res.finished) { finishGame(res.finished); return; }
    if (okWords.some(function (r) { return r.word === w; })) {
      // a palavra marcada ficou certa: depois do giro, vai pra próxima
      var from = w;
      setTimeout(function () {
        if (!playing() || curWord() !== from) return;
        selectWord(stepWord(from, 1));
      }, Fx.reduce ? 200 : 650);
    } else {
      ensureVisible();
    }
  }

  // acertou: as casas giram uma depois da outra e ficam verdes, um brilho
  // passa, faíscas saem do meio da palavra e a dica mostra a palavra
  function wordOk(w, delay) {
    var step = Fx.reduce ? 0 : 70;
    newly[w.key] = true;
    w.cells.forEach(function (k, i) {
      var n = cellEls[k];
      var d = delay + i * step;
      if (Fx.reduce) { delete flipping[k]; n.classList.add("is-ok"); return; }
      setTimeout(function () { restartAnim(n, "is-flip", 600); }, d);
      setTimeout(function () {
        delete flipping[k];
        n.classList.add("is-ok");
        restartAnim(n, "is-shine", 900);
      }, d + 250);
    });
    setTimeout(function () {
      var mid = cellEls[w.cells[Math.floor(w.cells.length / 2)]].getBoundingClientRect();
      Fx.burst(mid.left + mid.width / 2, mid.top + mid.height / 2, "accent");
    }, Fx.reduce ? 0 : delay + w.cells.length * step + 150);
    setTimeout(function () { delete newly[w.key]; }, 900);
    Fx.play("palavra");
    Fx.buzz(18);
    flashBar("ok", w, w.word.toUpperCase(), 1100);
    restartAnim(el("hud-done").parentNode, "is-bump", 600);
  }

  // errou: a palavra treme, vermelha, as letras erradas caem e o relógio
  // ganha os segundos do erro
  function wordBad(list) {
    list.forEach(function (r) {
      r.word.cells.forEach(function (k) { restartAnim(cellEls[k], "is-bad", 700); });
      Object.keys(r.was || {}).forEach(function (k) { cellEls[k].classList.add("is-drop"); });
    });
    setTimeout(function () {
      list.forEach(function (r) {
        Object.keys(r.was || {}).forEach(function (k) {
          delete ghosts[k];
          cellEls[k].classList.remove("is-drop");
        });
      });
      paint();
    }, Fx.reduce ? 300 : 760);
    Fx.play("erro");
    Fx.buzz([40, 60, 40]);
    penaltyPop(P.erroSegundos);
    restartAnim(el("hud-errors").parentNode, "is-shake", 600);
    flashBar("bad", list[0].word, "As letras erradas saíram. +" + P.erroSegundos + " s no relógio.", 1500);
  }

  function back() {
    if (!playing()) return;
    var w = curWord();
    if (!w) return;
    var s = Game.get();
    if (!s.locked[sel.cell] && s.letters[sel.cell]) {
      Game.erase(sel.cell);
    } else {
      for (var i = w.cells.indexOf(sel.cell) - 1; i >= 0; i--) {
        var k = w.cells[i];
        if (!s.locked[k]) { sel.cell = k; Game.erase(k); break; }
      }
    }
    paint();
    ensureVisible();
  }

  function useHint() {
    if (!playing()) return;
    var w = curWord();
    if (!w) return;
    if (Game.get().solved[w.key]) { w = stepWord(w, 1); if (!w) return; selectWord(w); }
    var res = Game.hint(sel.cell, w.key);
    if (!res) return;
    Fx.play("dica");
    Fx.buzz(12);
    var n = cellEls[res.cell];
    if (sel.cell === res.cell) sel.cell = nextOpen(w, res.cell) || nextEditable(w, res.cell) || res.cell;
    restartAnim(n, "is-hint", 800);
    penaltyPop(P.dicaSegundos);
    after(res, w);
    if (!res.finished && !Game.get().solved[w.key]) {
      coach("info", "Uma letra a mais", "A letra certa apareceu na palavra. +" + P.dicaSegundos + " s no relógio.", 2600);
    }
  }

  // anda pela grade com as setas: a próxima casa naquela direção
  function move(dr, dc) {
    if (!playing() || !sel.cell) return;
    var c = grade.cells[sel.cell];
    var dir = dc ? "a" : "d";
    var r = c.r + dr, col = c.c + dc;
    while (r >= 0 && col >= 0 && r < grade.rows && col < grade.cols) {
      var k = r + "," + col;
      if (grade.cells[k]) { select(k, wordAt(k, dir) ? dir : sel.dir); return; }
      r += dr; col += dc;
    }
    if (wordAt(sel.cell, dir) && sel.dir !== dir) select(sel.cell, dir);
  }

  function toggleDir() {
    if (!playing() || !sel.cell) return;
    if (wordAt(sel.cell, other(sel.dir))) { select(sel.cell, other(sel.dir)); }
  }

  /* ============ tocar e escrever ============ */
  gridEl.addEventListener("click", function (e) {
    var n = e.target.closest(".xcell");
    if (!n || !playing()) return;
    var k = n.getAttribute("data-cell");
    hideCoach();
    if (k === sel.cell) toggleDir();
    else select(k, sel.dir);
  });

  el("clues").addEventListener("click", function (e) {
    var b = e.target.closest(".xcl");
    if (!b || !playing()) return;
    var w = byKey[b.getAttribute("data-word")];
    if (Game.get().solved[w.key]) { select(w.cells[0], w.dir); return; }
    selectWord(w);
  });

  function onBar(e) {
    if (e.target.closest("[data-pause]")) { pauseGame(); return; }
    var nav = e.target.closest("[data-nav]");
    if (nav) {
      if (!playing()) return;
      selectWord(stepWord(curWord(), +nav.getAttribute("data-nav")));
      return;
    }
    if (e.target.closest("[data-flip]")) toggleDir();
  }
  el("clue-inline").addEventListener("click", onBar);
  el("clue-dock").addEventListener("click", onBar);

  // o teclado da cruzadinha (celular)
  (function () {
    var rows = ["QWERTYUIOP", "ASDFGHJKL", "*ZXCVBNM<"];
    el("keys").innerHTML = rows.map(function (row) {
      return '<div class="xkeys__row">' + row.split("").map(function (k) {
        if (k === "*") return '<button class="xkey xkey--wide xkey--hint" type="button" data-k="*" aria-label="Dica: mostrar uma letra (+' + P.dicaSegundos + ' s)">' + Icons.svg("lampada") + "</button>";
        if (k === "<") return '<button class="xkey xkey--wide" type="button" data-k="<" aria-label="Apagar">' + Icons.svg("apagar") + "</button>";
        return '<button class="xkey" type="button" data-k="' + k + '">' + k + "</button>";
      }).join("") + "</div>";
    }).join("");
    var keys = el("keys");
    var down = null;
    function up() { if (down) { down.classList.remove("is-down"); down = null; } }
    keys.addEventListener("pointerdown", function (e) {
      var b = e.target.closest(".xkey");
      if (!b) return;
      up();
      down = b;
      b.classList.add("is-down");
    });
    keys.addEventListener("pointerup", up);
    keys.addEventListener("pointercancel", up);
    keys.addEventListener("pointerleave", up);
    keys.addEventListener("click", function (e) {
      var b = e.target.closest(".xkey");
      if (!b) return;
      var k = b.getAttribute("data-k");
      if (k === "<") back();
      else if (k === "*") useHint();
      else input(k);
    });
  })();

  // o teclado do computador
  var dlg = el("done");
  document.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || dlg.open || !playing()) return;
    var t = e.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
    var onButton = t && t.closest && t.closest("button, a, summary");
    var key = e.key;
    if (key.length === 1 && /\p{L}/u.test(key)) {
      var ch = window.CruzaGrade.letters(key);
      if (ch.length === 1) { e.preventDefault(); input(ch); }
      return;
    }
    if (key === "Backspace" || key === "Delete") { e.preventDefault(); back(); return; }
    if (key === "ArrowLeft") { e.preventDefault(); move(0, -1); return; }
    if (key === "ArrowRight") { e.preventDefault(); move(0, 1); return; }
    if (key === "ArrowUp") { e.preventDefault(); move(-1, 0); return; }
    if (key === "ArrowDown") { e.preventDefault(); move(1, 0); return; }
    if (onButton) return;
    if (key === " ") { e.preventDefault(); toggleDir(); return; }
    if (key === "Tab" || key === "Enter") {
      e.preventDefault();
      selectWord(stepWord(curWord(), e.shiftKey ? -1 : 1));
    }
  });

  /* ============ o relógio, a capa e a pausa ============ */
  var ticker = null;
  function startTicker() {
    clearInterval(ticker);
    ticker = setInterval(function () {
      if (!playing()) return;
      Game.tick();
      renderClock();
    }, 500);
  }

  function cover() {
    var s = Game.get();
    var c = el("cover");
    var show = !s.finished && (!s.started || paused);
    el("play").classList.toggle("is-covered", show);
    if (!show) { c.hidden = true; return; }
    if (!s.started) {
      el("cover-ico").innerHTML = Icons.tile("cronometro", "violet");
      el("cover-title").textContent = "Pronto?";
      el("cover-text").innerHTML = "O relógio começa quando você tocar em <strong>Começar</strong>. São " + total +
        " palavras: quanto mais rápido, mais pontos. Cada palavra errada soma " + P.erroSegundos + " s, e cada dica, " + P.dicaSegundos + " s.";
      el("cover-go-text").textContent = "Começar";
      el("cover-go").firstElementChild.innerHTML = Icons.svg("foguete");
    } else {
      el("cover-ico").innerHTML = Icons.tile("pausa", "amber");
      el("cover-title").textContent = "Pausado em " + clockText(Game.clock());
      el("cover-text").innerHTML = "O relógio está parado. A grade fica escondida até você voltar.";
      el("cover-go-text").textContent = "Continuar";
      el("cover-go").firstElementChild.innerHTML = Icons.svg("continuar");
    }
    c.hidden = false;
  }

  // o pé da tela (celular): aparece enquanto o aluno joga e o cartão do
  // jogo está na tela
  var stageVisible = true;
  function dockState() {
    var dock = el("dock");
    var on = playing();
    var was = !dock.hidden;
    dock.hidden = !on;
    document.body.classList.toggle("has-dock", on && docked());
    dock.classList.toggle("is-away", on && !stageVisible);
    if (on && !was) measureDock();
  }
  function measureDock() {
    var dock = el("dock");
    if (dock.hidden || !docked()) return;
    document.documentElement.style.setProperty("--dock-h", dock.offsetHeight + "px");
  }
  window.addEventListener("resize", function () { measureDock(); dockState(); renderHud(); });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      stageVisible = entries[0].isIntersecting;
      dockState();
    }, { rootMargin: "-80px 0px -80px 0px" }).observe(el("play"));
  }

  function startGame() {
    var s = Game.get();
    if (s.finished) {
      Game.restart();
      resetView();
      return;
    }
    var first = !s.started;
    hideCoach();
    Game.start();
    paused = false;
    cover();
    dockState();
    if (first) {
      sel = { cell: null, dir: "a" };
      restartAnim(gridEl, "is-intro", 1400);
      Fx.play("pega");
    } else {
      Game.resume();
    }
    var w = curWord();
    if (!w || Game.get().solved[w.key]) w = stepWord(w, 1);
    selectWord(w);
    paintClueBar(true);
    renderHud();
    renderIntro();
    gridEl.focus({ preventScroll: true });
    // a tela vai pro jogo: no celular, o placar (com o relógio) no alto,
    // pra sobrar espaço pra grade acima do teclado; no computador, a dica
    // (que também tem o relógio) logo abaixo da barra do topo, com a grade
    // inteira embaixo dela
    var anchorTop = docked()
      ? document.querySelector(".xstage .lhud").getBoundingClientRect().top - 10
      : el("clue-inline").getBoundingClientRect().top - document.querySelector(".topbar").offsetHeight - 12;
    window.scrollTo({ top: Math.max(0, anchorTop + window.pageYOffset), behavior: Fx.reduce ? "auto" : "smooth" });
    setTimeout(ensureVisible, 450);
  }

  function pauseGame() {
    if (!playing()) return;
    Game.pause();
    paused = true;
    hideCoach();
    cover();
    dockState();
    paint();
    renderHud();
    renderIntro();
  }

  el("cover-go").addEventListener("click", startGame);
  el("btn-pause").addEventListener("click", function () {
    if (playing()) pauseGame();
    else startGame();
  });

  // a aba escondida (outro app, tela apagada) pausa o relógio
  document.addEventListener("visibilitychange", function () {
    if (document.hidden && playing()) pauseGame();
  });
  window.addEventListener("pagehide", function () { if (playing()) Game.pause(); });

  el("btn-play").addEventListener("click", function () {
    var s = Game.get();
    scrollToEl(el("sec-game"));
    if (s.finished) { Game.restart(); resetView(); }
    setTimeout(startGame, Fx.reduce ? 0 : 380);
  });

  function scrollToEl(node) {
    var bar = document.querySelector(".topbar");
    var top = node.getBoundingClientRect().top + window.pageYOffset - (bar ? bar.offsetHeight : 0) - 12;
    window.scrollTo({ top: top, behavior: Fx.reduce ? "auto" : "smooth" });
  }

  el("btn-hint").addEventListener("click", useHint);

  el("btn-restart").addEventListener("click", function () {
    var s = Game.get();
    var feito = s.started && !s.finished && (Object.keys(s.letters).length > 0 || s.errors > 0);
    if (feito && !window.confirm("Apagar a cruzadinha e começar de novo, com o relógio zerado?")) return;
    Game.restart();
    resetView();
  });

  // a grade limpa, com a capa do "Pronto?"
  function resetView() {
    paused = false;
    sel = { cell: null, dir: "a" };
    ghosts = {};
    flipping = {};
    gridEl.classList.remove("is-done");
    Object.keys(cellEls).forEach(function (k) { cellEls[k].className = "xcell"; });
    cover();
    dockState();
    paint();
    paintClueBar(true);
    renderHud();
    renderIntro();
  }

  /* ============ o ranking ============ */
  var rankMe = null;
  var rankFresh = false;

  function rankName() {
    return (window.Session.fullName && window.Session.fullName()) || String(user.email || "").split("@")[0];
  }
  function rowTime(row) { return Number((row.scores || {}).tempo) || 0; }

  function onRank(me) {
    rankMe = me;
    rankFresh = true;
    renderDoneRank();
  }

  Ranking.mine(user.id, GAME).then(function (picks) {
    if (Game.mergeBest(picks)) renderIntro();
    Ranking.show(el("ranking"), {
      game: GAME,
      userId: user.id,
      name: rankName,
      result: Game.rankResult,
      onRank: onRank,
      texts: {
        join: "Termine a cruzadinha para entrar no ranking.",
        nobody: "Ninguém terminou a cruzadinha ainda. Seja o primeiro!",
        rule: "Vale o melhor resultado de cada um: quanto mais rápido, mais pontos."
      },
      detail: function (row) { var t = rowTime(row); return t ? "em " + clockText(t) : ""; },
      tiebreak: function (row) { return rowTime(row) || 1e9; }
    }, !!Game.get().best);
  });

  /* ============ o fim ============ */
  function finishGame(r) {
    paused = false;
    clearTimeout(flashTimer);
    flash = null;
    dockState();
    hideCoach();
    renderHud();
    renderIntro();
    rankFresh = false;
    Ranking.update();
    var wait = Fx.reduce ? 0 : 700;
    setTimeout(function () {
      sel = { cell: null, dir: "a" };
      paint();
      paintClueBar(true);
      restartAnim(gridEl, "is-done", 2000);
      Fx.confetti();
      Fx.play("fim");
      Fx.buzz([20, 40, 20, 40, 60]);
    }, wait);
    setTimeout(function () { showDone(r); }, Fx.reduce ? 600 : 2100);
  }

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
      p.innerHTML = Icons.svg("trofeu") + "<span>Salvando o seu tempo no ranking…</span>";
      return;
    }
    if (!rankMe) { p.hidden = true; return; }
    p.hidden = false;
    p.innerHTML = Icons.svg("trofeu") + "<span>" + (rankMe.total < 2
      ? "Você está no ranking da turma. Quando mais gente jogar, dá para ver a sua posição."
      : "Você está em <strong>" + rankMe.pos + "º lugar</strong> no ranking da turma, entre " + rankMe.total + " jogadores.") +
      "</span>";
  }

  function showDone(r) {
    var bonus = r.points - P.terminar;
    var sobra = Math.max(0, Math.round(P.limite - r.secs));
    el("done-medal").innerHTML = Icons.tile("trofeu", "amber", "itile--lg");
    el("done-kicker").textContent = "Cruzadinha completa";
    el("done-title").textContent = !r.errors && !r.hints ? "Perfeito!" : r.errors + r.hints <= 2 ? "Mandou bem!" : "Você terminou!";
    el("done-sub").textContent = "Você completou as " + total + " palavras em " + timeText(r.secs) +
      (!r.errors && !r.hints ? ", sem nenhum erro e sem dica." : " (já com os segundos dos erros e das dicas).");

    var rec = el("done-record");
    rec.hidden = r.prev == null;
    rec.className = "ldone__record" + (r.record ? " is-new" : "");
    if (r.prev != null) {
      rec.textContent = r.record ? "Novo recorde! O anterior era " + ptsText(r.prev) + "." : "O seu recorde continua " + ptsText(r.prev) + ".";
    }

    el("done-tally").innerHTML =
      tallyRow("Tempo no relógio", "", clockText(r.play), "is-time") +
      (r.errors ? tallyRow("Erros", r.errors + " × " + P.erroSegundos + " s", "+" + clockText(r.errors * P.erroSegundos), "is-minus") : "") +
      (r.hints ? tallyRow("Dicas", r.hints + " × " + P.dicaSegundos + " s", "+" + clockText(r.hints * P.dicaSegundos), "is-minus") : "") +
      tallyRow("Tempo final", "", clockText(r.secs), "is-total is-time") +
      tallyRow("Por terminar", "", "+" + fmt(P.terminar), "is-gap") +
      tallyRow("Rapidez", sobra ? fmt(sobra) + " s antes de " + Math.round(P.limite / 60) + " min × " + P.porSegundo : "passou de " + Math.round(P.limite / 60) + " min", "+" + fmt(bonus)) +
      tallyRow("Total", "", fmt(r.points), "is-total");

    el("done-list").innerHTML = grade.words.map(function (w) {
      return '<li class="ldone__row xdone__row">' +
        '<span class="xdone__num tone-' + (w.dir === "a" ? "violet" : "blue") + '">' + w.num + ARROW[w.dir] + "</span>" +
        '<div class="ldone__body"><p class="ldone__pair"><span class="ldone__name">' + esc(w.word) + "</span></p>" +
          '<p class="ldone__why">' + esc(w.clue) + "</p></div></li>";
    }).join("");

    var num = el("done-points");
    num.setAttribute("data-value", 0);
    num.textContent = "0";

    if (typeof dlg.showModal === "function") dlg.showModal();
    else dlg.setAttribute("open", "");
    dlg.querySelector(".ldone__scroll").scrollTop = 0;
    restartAnim(dlg, "is-in");
    renderDoneRank();

    setTimeout(function () {
      countTo(num, r.points, 1200);
      setTimeout(function () {
        Fx.play("estrela");
        var m = el("done-medal").getBoundingClientRect();
        Fx.burst(m.left + m.width / 2, m.top + m.height / 2, "amber");
        restartAnim(el("done-medal"), "is-pop");
      }, Fx.reduce ? 0 : 1200);
    }, Fx.reduce ? 0 : 350);
  }

  var counting = {};
  function countTo(node, to, ms) {
    var id = node.id;
    cancelAnimationFrame(counting[id]);
    var from = parseInt(String(node.getAttribute("data-value") || "0"), 10) || 0;
    node.setAttribute("data-value", to);
    if (Fx.reduce || from === to) { node.textContent = fmt(to); return; }
    var t0 = null;
    function step(now) {
      if (t0 === null) t0 = now;
      var p = Math.min((now - t0) / ms, 1);
      var e = 1 - Math.pow(1 - p, 3);
      node.textContent = fmt(Math.round(from + (to - from) * e));
      if (p < 1) counting[id] = requestAnimationFrame(step);
    }
    counting[id] = requestAnimationFrame(step);
  }

  function closeDone() {
    if (typeof dlg.close === "function") dlg.close();
    else dlg.removeAttribute("open");
  }

  el("done-again").addEventListener("click", function () {
    closeDone();
    Game.restart();
    resetView();
    scrollToEl(el("sec-game"));
  });
  el("done-next").addEventListener("click", function () {
    closeDone();
    scrollToEl(el("ranking"));
  });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) closeDone(); });

  /* ============ o som ============ */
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
  buildGrid();
  buildClues();
  buildClueBars();
  // quem volta no meio de uma partida encontra o relógio parado (a capa do
  // "Continuar")
  paused = Game.get().started && !Game.get().finished;
  renderSound();
  cover();
  paint();
  paintClueBar();
  renderHud();
  renderIntro();
  startTicker();
  Icons.mount(document.getElementById("view-app"));
});
