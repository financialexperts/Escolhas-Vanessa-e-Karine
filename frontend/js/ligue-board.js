(function (global) {
  "use strict";

  // O tabuleiro do "Ligue os pontos": os itens (com a foto) à esquerda, os
  // conceitos à direita e as linhas entre eles, num SVG por cima de tudo.
  //
  // Dois jeitos de ligar, que funcionam no mouse, no toque e no teclado:
  //   - arrastar: encosta no item e leva a linha até o conceito;
  //   - tocar: toca no item (ele fica marcado) e depois no conceito.
  //
  // A linha que está sendo puxada é um elástico: as duas curvas do meio
  // seguem a ponta com uma mola, então ela balança quando o dedo corre.
  // Perto de um conceito, a ponta gruda no ponto dele (ímã). Ao soltar:
  //   - certo: a linha trava no ponto, ganha a cor do conceito e um brilho
  //     corre por ela do item até o conceito; saem faíscas do ponto;
  //   - errado: a linha fica vermelha, vibra como uma corda e volta para o
  //     item; o item e o conceito tremem;
  //   - fora de qualquer conceito: a linha volta, sem contar erro.
  //
  // Quem decide se a ligação está certa é o app (handlers.onTry), que usa o
  // ligue.js. Aqui só se desenha e se cuida do toque.

  var NS = "http://www.w3.org/2000/svg";
  var Fx = global.LigueFx;
  var Icons = global.Icons;
  var reduce = Fx.reduce;

  // a mola das curvas da linha: quanto ela puxa e quanto freia a cada quadro
  var MOLA = 0.2, FREIO = 0.68;
  var IMA = 22;           // quantos px em volta do cartão do conceito já grudam
  var ARRASTO = 6;        // quantos px o dedo anda para virar arrasto

  function esc(s) { return global.Format.esc(s); }

  function svgEl(name, attrs, parent) {
    var n = document.createElementNS(NS, name);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(n);
    return n;
  }

  function ease(t) { return 1 - Math.pow(1 - t, 3); }       // sai rápido, chega devagar
  function easeIn(t) { return t * t * t; }

  // a curva de um ponto a outro: sai do item para a direita e chega no
  // conceito pela esquerda
  function controls(a, b) {
    var dx = Math.max(28, Math.abs(b.x - a.x) * 0.5);
    return [{ x: a.x + dx, y: a.y }, { x: b.x - dx, y: b.y }];
  }
  function pathD(a, c1, c2, b) {
    return "M" + a.x.toFixed(1) + "," + a.y.toFixed(1) +
      " C" + c1.x.toFixed(1) + "," + c1.y.toFixed(1) + " " +
      c2.x.toFixed(1) + "," + c2.y.toFixed(1) + " " + b.x.toFixed(1) + "," + b.y.toFixed(1);
  }

  function create(root, handlers) {
    handlers = handlers || {};
    var stage = null;
    var done = {};               // itemKey -> conceptKey
    var conceptByKey = {};
    var itemByKey = {};
    var geo = { items: {}, concepts: {}, w: 0, h: 0 };
    var svg, gDone, live = {};
    var drag = null;             // a linha que está sendo puxada (ou animada)
    var selected = null;         // o item marcado com um toque
    var hover = null;            // a ponta que segue o mouse com um item marcado
    var suppressClick = false;
    var raf = 0;
    var settleUntil = 0;
    var lines = {};              // itemKey -> { g, glow, core, shine, capA, capB }

    /* ============ montar ============ */
    function render(st, order, doneMap) {
      stage = st;
      done = Object.assign({}, doneMap || {});
      conceptByKey = {};
      itemByKey = {};
      st.concepts.forEach(function (c) { conceptByKey[c.key] = c; });
      st.items.forEach(function (i) { itemByKey[i.key] = i; });
      selected = null; hover = null; drag = null; lines = {};
      root.classList.remove("has-selection", "is-dragging", "is-finished");

      var items = order.map(function (key, i) {
        var it = itemByKey[key];
        return '<li class="lcell lcell--item" style="--i:' + i + '">' +
          '<button class="litem" type="button" data-item="' + esc(key) + '" aria-pressed="false">' +
            '<span class="litem__img"><img src="' + esc(it.img) + '" alt="" decoding="async" draggable="false">' +
              '<span class="litem__badge" aria-hidden="true"></span></span>' +
            '<span class="litem__name">' + esc(it.name) + "</span>" +
            '<span class="sr-only litem__state"></span>' +
            '<span class="ldot" aria-hidden="true"></span>' +
          "</button></li>";
      }).join("");

      var concepts = st.concepts.map(function (c, i) {
        return '<li class="lcell lcell--concept" style="--i:' + i + '">' +
          '<button class="lconcept tone-' + c.tone + '" type="button" data-concept="' + esc(c.key) + '">' +
            '<span class="ldot" aria-hidden="true"></span>' +
            // com img (os retratos da Vanessa e da Karine), a foto no lugar do ícone
            (c.img
              ? '<span class="lconcept__face" aria-hidden="true"><img src="' + esc(c.img) + '" alt="" decoding="async" draggable="false"></span>'
              : Icons.tile(c.icon, c.tone, "lconcept__ico")) +
            '<span class="lconcept__body"><span class="lconcept__name">' + esc(c.name) + "</span>" +
              '<span class="lconcept__text">' + esc(c.text) + "</span></span>" +
            '<span class="lconcept__count" aria-hidden="true">0</span>' +
          "</button></li>";
      }).join("");

      root.innerHTML =
        '<svg class="lboard__svg" aria-hidden="true" focusable="false">' +
          "<defs>" +
            '<linearGradient id="ligue-grad" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1" y2="0">' +
              '<stop offset="0" class="lgrad-a"/><stop offset="1" class="lgrad-b"/>' +
            "</linearGradient>" +
          "</defs>" +
          '<g class="lboard__done"></g>' +
          '<g class="llive" visibility="hidden">' +
            '<path class="llive__glow"/><path class="llive__core"/><path class="llive__dash"/>' +
            '<circle class="llive__ring" r="11"/><circle class="llive__tip" r="6.5"/>' +
          "</g>" +
        "</svg>" +
        '<div class="lboard__cols">' +
          '<ul class="lcol lcol--items" aria-label="Itens">' + items + "</ul>" +
          '<div class="lboard__gap" aria-hidden="true"></div>' +
          '<ul class="lcol lcol--concepts" aria-label="Conceitos">' + concepts + "</ul>" +
        "</div>";

      svg = root.querySelector(".lboard__svg");
      gDone = root.querySelector(".lboard__done");
      var g = root.querySelector(".llive");
      live = {
        g: g, glow: g.querySelector(".llive__glow"), core: g.querySelector(".llive__core"),
        dash: g.querySelector(".llive__dash"), tip: g.querySelector(".llive__tip"),
        ring: g.querySelector(".llive__ring"), grad: root.querySelector("#ligue-grad")
      };

      // os itens já ligados (partida guardada): o cartão já vem certo
      Object.keys(done).forEach(function (k) { markDone(k, done[k], false); });
      updateCounts(false);

      // as fotos carregam depois: quando chegam, a medida pode mudar
      Array.prototype.forEach.call(root.querySelectorAll("img"), function (img) {
        if (!img.complete) img.addEventListener("load", queueLayout, { once: true });
        img.addEventListener("error", function () {
          var box = img.closest(".litem__img");
          if (box) box.classList.add("is-broken");
        }, { once: true });
      });

      if (ro) {
        ro.disconnect();
        ro.observe(root);
        Array.prototype.forEach.call(root.querySelectorAll(".lcol"), function (c) { ro.observe(c); });
      }
      // os cartões entram com animação: as linhas acompanham até eles pararem
      settle(reduce ? 50 : 1100);
      if (Object.keys(done).length === st.items.length) root.classList.add("is-finished");
    }

    /* ============ medir ============ */
    function center(el, r) {
      var b = el.getBoundingClientRect();
      return { x: b.left + b.width / 2 - r.left, y: b.top + b.height / 2 - r.top };
    }

    function layout() {
      if (!stage || !svg) return;
      var r = root.getBoundingClientRect();
      geo.w = r.width; geo.h = r.height; geo.left = r.left; geo.top = r.top;
      svg.setAttribute("viewBox", "0 0 " + r.width.toFixed(1) + " " + r.height.toFixed(1));
      svg.setAttribute("width", r.width.toFixed(1));
      svg.setAttribute("height", r.height.toFixed(1));
      Array.prototype.forEach.call(root.querySelectorAll(".litem"), function (b) {
        geo.items[b.getAttribute("data-item")] = center(b.querySelector(".ldot"), r);
      });
      Array.prototype.forEach.call(root.querySelectorAll(".lconcept"), function (b) {
        geo.concepts[b.getAttribute("data-concept")] = center(b.querySelector(".ldot"), r);
      });
      Object.keys(done).forEach(function (k) { drawLine(k, done[k], false); });
    }

    var queued = false;
    function queueLayout() {
      if (queued) return;
      queued = true;
      global.requestAnimationFrame(function () { queued = false; layout(); });
    }

    // mede a cada quadro por um tempo (enquanto os cartões se mexem)
    function settle(ms) {
      settleUntil = Math.max(settleUntil, performance.now() + ms);
      startTick();
    }

    var ro = global.ResizeObserver ? new global.ResizeObserver(queueLayout) : null;
    if (!ro) global.addEventListener("resize", queueLayout);

    /* ============ as linhas ligadas ============ */
    function drawLine(itemKey, conceptKey, fresh) {
      var a = geo.items[itemKey], b = geo.concepts[conceptKey];
      if (!a || !b) return null;
      var c = conceptByKey[conceptKey];
      var L = lines[itemKey];
      if (!L) {
        var g = svgEl("g", { "class": "lline tone-" + c.tone, "data-item": itemKey }, gDone);
        L = lines[itemKey] = {
          g: g,
          glow: svgEl("path", { "class": "lline__glow" }, g),
          core: svgEl("path", { "class": "lline__core" }, g),
          shine: svgEl("path", { "class": "lline__shine" }, g),
          capA: svgEl("circle", { "class": "lline__cap", r: 5.5 }, g),
          capB: svgEl("circle", { "class": "lline__cap", r: 5.5 }, g)
        };
        if (fresh) g.classList.add("is-fresh");
      }
      var cs = controls(a, b);
      var d = pathD(a, cs[0], cs[1], b);
      L.glow.setAttribute("d", d);
      L.core.setAttribute("d", d);
      L.shine.setAttribute("d", d);
      L.capA.setAttribute("cx", a.x.toFixed(1)); L.capA.setAttribute("cy", a.y.toFixed(1));
      L.capB.setAttribute("cx", b.x.toFixed(1)); L.capB.setAttribute("cy", b.y.toFixed(1));
      return L;
    }

    // um brilho que corre pela linha, do item até o conceito
    function shine(L, delay) {
      if (reduce || !L || !L.shine.animate) return;
      var len = L.shine.getTotalLength ? L.shine.getTotalLength() : 300;
      var seg = Math.max(36, len * 0.22);
      L.shine.style.strokeDasharray = seg + " " + (len + seg);
      L.shine.animate(
        [{ strokeDashoffset: seg, opacity: 1 }, { strokeDashoffset: -len, opacity: 1 }],
        { duration: Math.min(900, 380 + len * 0.9), delay: delay || 0, easing: "cubic-bezier(.4,0,.2,1)", fill: "both" }
      );
    }

    function popCaps(L, delay) {
      if (reduce || !L) return;
      [L.capA, L.capB].forEach(function (cap, i) {
        if (!cap.animate) return;
        cap.animate(
          [{ transform: "scale(1)" }, { transform: "scale(1.9)" }, { transform: "scale(1)" }],
          { duration: 460, delay: (delay || 0) + i * 140, easing: "cubic-bezier(.34,1.56,.64,1)" }
        );
      });
    }

    /* ============ os cartões ============ */
    function itemBtn(key) { return root.querySelector('.litem[data-item="' + key + '"]'); }
    function conceptBtn(key) { return root.querySelector('.lconcept[data-concept="' + key + '"]'); }

    function markDone(itemKey, conceptKey, animated) {
      var b = itemBtn(itemKey);
      var c = conceptByKey[conceptKey];
      if (!b || !c) return;
      b.classList.add("is-done", "tone-" + c.tone);
      if (animated) b.classList.add("is-just-done");
      b.classList.remove("is-selected");
      b.setAttribute("aria-pressed", "false");
      b.setAttribute("aria-disabled", "true");
      b.querySelector(".litem__state").textContent = ". Ligado a " + c.name + ".";
    }

    function updateCounts(animated) {
      var count = {};
      Object.keys(done).forEach(function (k) { count[done[k]] = (count[done[k]] || 0) + 1; });
      Array.prototype.forEach.call(root.querySelectorAll(".lconcept"), function (b) {
        var n = count[b.getAttribute("data-concept")] || 0;
        var el = b.querySelector(".lconcept__count");
        if (el.textContent !== String(n) && animated) restartAnim(el, "is-bump");
        el.textContent = n;
        b.classList.toggle("has-links", n > 0);
      });
    }

    // ms: tira a classe depois desse tempo (o vermelho do erro não pode
    // ficar no item depois que ele treme, nem depois que ele é ligado certo)
    function restartAnim(el, cls, ms) {
      if (!el) return;
      clearTimeout(el["_t_" + cls]);
      el.classList.remove(cls);
      void el.offsetWidth;
      el.classList.add(cls);
      if (ms) el["_t_" + cls] = setTimeout(function () { el.classList.remove(cls); }, ms);
    }

    /* ============ marcar com um toque ============ */
    function select(key) {
      if (selected === key) key = null;
      selected = key;
      Array.prototype.forEach.call(root.querySelectorAll(".litem"), function (b) {
        var on = b.getAttribute("data-item") === key;
        b.classList.toggle("is-selected", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
      root.classList.toggle("has-selection", !!key);
      if (!key) hideHover();
      if (handlers.onSelect) handlers.onSelect(key);
    }

    function hideHover() {
      hover = null;
      if (!drag) live.g.setAttribute("visibility", "hidden");
    }

    /* ============ a linha viva ============ */
    function client2board(x, y) {
      var r = root.getBoundingClientRect();
      return { x: x - r.left, y: y - r.top };
    }

    function newLive(itemKey) {
      var a = geo.items[itemKey];
      var cs = controls(a, a);
      return {
        item: itemKey, from: a, tip: { x: a.x, y: a.y },
        c1: { x: cs[0].x, y: cs[0].y, vx: 0, vy: 0 }, c2: { x: cs[1].x, y: cs[1].y, vx: 0, vy: 0 },
        mode: "drag", target: null, alpha: 1, t0: 0
      };
    }

    function spring(c, tx, ty) {
      if (reduce) { c.x = tx; c.y = ty; c.vx = c.vy = 0; return; }
      c.vx = (c.vx + (tx - c.x) * MOLA) * FREIO;
      c.vy = (c.vy + (ty - c.y) * MOLA) * FREIO;
      c.x += c.vx; c.y += c.vy;
    }

    function paintLive(d) {
      var c1 = d.c1, c2 = d.c2;
      // a corda vibrando (erro): as curvas se afastam e voltam, cada vez menos
      if (d.wiggle) {
        var dx = d.tip.x - d.from.x, dy = d.tip.y - d.from.y;
        var len = Math.max(1, Math.sqrt(dx * dx + dy * dy));
        var nx = -dy / len, ny = dx / len;
        var w = d.wiggle;
        c1 = { x: c1.x + nx * w, y: c1.y + ny * w };
        c2 = { x: c2.x - nx * w, y: c2.y - ny * w };
      }
      var dd = pathD(d.from, c1, c2, d.tip);
      live.glow.setAttribute("d", dd);
      live.core.setAttribute("d", dd);
      live.dash.setAttribute("d", dd);
      live.tip.setAttribute("cx", d.tip.x.toFixed(1)); live.tip.setAttribute("cy", d.tip.y.toFixed(1));
      live.ring.setAttribute("cx", d.tip.x.toFixed(1)); live.ring.setAttribute("cy", d.tip.y.toFixed(1));
      live.grad.setAttribute("x1", d.from.x.toFixed(1)); live.grad.setAttribute("y1", d.from.y.toFixed(1));
      live.grad.setAttribute("x2", d.tip.x.toFixed(1)); live.grad.setAttribute("y2", d.tip.y.toFixed(1));
      live.g.style.opacity = d.alpha;
      live.g.setAttribute("visibility", "visible");
    }

    function startTick() {
      if (!raf) raf = global.requestAnimationFrame(tick);
    }

    function tick(now) {
      raf = 0;
      var more = false;
      if (now < settleUntil) { layout(); more = true; }

      var d = drag || hover;
      if (d) {
        more = step(d, now) || more;
      }
      if (drag && drag.mode === "drag") autoScroll();
      if (more || (drag && drag.mode === "drag") || hover) startTick();
    }

    // um quadro da linha viva; devolve se ainda tem o que animar
    function step(d, now) {
      if (d.mode === "drag" || d.mode === "hover") {
        var p = client2board(d.cx, d.cy);
        var tgt = d.target ? geo.concepts[d.target] : null;
        if (tgt) {
          // o ímã: a ponta corre para o ponto do conceito
          d.tip.x += (tgt.x - d.tip.x) * (reduce ? 1 : 0.42);
          d.tip.y += (tgt.y - d.tip.y) * (reduce ? 1 : 0.42);
        } else {
          d.tip.x = p.x; d.tip.y = p.y;
        }
      } else if (d.mode === "shoot" || d.mode === "snap") {
        // a ponta vai até o conceito (toque) ou termina de grudar (arrasto)
        var t = Math.min(1, (now - d.t0) / d.dur);
        var k = ease(t);
        d.tip.x = d.sx + (d.tx - d.sx) * k;
        d.tip.y = d.sy + (d.ty - d.sy) * k;
        if (t >= 1) { d.mode = "wait"; d.onArrive(); }
      } else if (d.mode === "wrong") {
        var tw = Math.min(1, (now - d.t0) / 460);
        d.wiggle = reduce ? 0 : 24 * Math.sin(tw * Math.PI * 7) * Math.pow(1 - tw, 2);
        if (tw >= 1) { d.wiggle = 0; retract(d, 300); }
      } else if (d.mode === "back") {
        var tb = Math.min(1, (now - d.t0) / d.dur);
        var kb = easeIn(tb);
        d.tip.x = d.sx + (d.from.x - d.sx) * kb;
        d.tip.y = d.sy + (d.from.y - d.sy) * kb;
        d.alpha = 1 - tb * tb;
        if (tb >= 1) { endLive(); return false; }
      }
      if (d.mode === "wait") return true;
      var cs = controls(d.from, d.tip);
      spring(d.c1, cs[0].x, cs[0].y);
      spring(d.c2, cs[1].x, cs[1].y);
      paintLive(d);
      return true;
    }

    function endLive() {
      if (drag) {
        var b = itemBtn(drag.item);
        if (b) b.classList.remove("is-dragging");
      }
      drag = null;
      root.classList.remove("is-dragging");
      Array.prototype.forEach.call(root.querySelectorAll(".lconcept.is-target"), function (c) { c.classList.remove("is-target"); });
      live.g.setAttribute("visibility", "hidden");
      live.g.classList.remove("is-wrong", "is-ok");
      if (hover) startTick();
    }

    function retract(d, dur) {
      d.mode = "back";
      d.t0 = performance.now();
      d.dur = reduce ? 1 : dur || 260;
      d.sx = d.tip.x; d.sy = d.tip.y;
      setTarget(d, null);
      startTick();
    }

    function setTarget(d, key) {
      if (d.target === key) return;
      if (d.target) { var old = conceptBtn(d.target); if (old) old.classList.remove("is-target"); }
      d.target = key;
      if (key) {
        var nb = conceptBtn(key);
        if (nb) nb.classList.add("is-target");
        if (d.mode === "drag") Fx.buzz(8);
      }
    }

    // o conceito debaixo do dedo (ou perto dele, pelo ímã)
    function conceptAt(x, y) {
      var best = null, bestD = Infinity;
      Array.prototype.forEach.call(root.querySelectorAll(".lconcept"), function (b) {
        var r = b.getBoundingClientRect();
        if (x < r.left - IMA || x > r.right + IMA || y < r.top - IMA || y > r.bottom + IMA) return;
        var cx = Math.max(r.left, Math.min(x, r.right)), cy = Math.max(r.top, Math.min(y, r.bottom));
        var dist = (x - cx) * (x - cx) + (y - cy) * (y - cy);
        if (dist < bestD) { bestD = dist; best = b.getAttribute("data-concept"); }
      });
      return best;
    }

    // perto da borda de cima ou de baixo, a página rola sozinha
    function autoScroll() {
      if (!drag) return;
      var bar = document.querySelector(".topbar");
      var top = bar ? bar.getBoundingClientRect().bottom : 0;
      var H = global.innerHeight;
      var y = drag.cy, v = 0;
      if (y < top + 56) v = -Math.ceil((top + 56 - y) / 5);
      else if (y > H - 64) v = Math.ceil((y - (H - 64)) / 5);
      if (v) {
        v = Math.max(-14, Math.min(14, v));
        global.scrollBy(0, v);
        setTarget(drag, conceptAt(drag.cx, drag.cy));
      }
    }

    /* ============ o resultado ============ */
    function attempt(d, conceptKey) {
      var res = handlers.onTry ? handlers.onTry(d.item, conceptKey) : null;
      if (!res || res.ignored) { retract(d); return; }
      var tgt = geo.concepts[conceptKey];
      d.mode = "snap";
      d.t0 = performance.now();
      d.dur = reduce ? 1 : 120;
      d.sx = d.tip.x; d.sy = d.tip.y; d.tx = tgt.x; d.ty = tgt.y;
      d.onArrive = function () { res.ok ? lock(d, conceptKey, res) : wrong(d, conceptKey, res); };
      startTick();
    }

    function lock(d, conceptKey, res) {
      var itemKey = d.item;
      done[itemKey] = conceptKey;
      markDone(itemKey, conceptKey, true);
      var L = drawLine(itemKey, conceptKey, true);
      shine(L, 0);
      popCaps(L, 60);
      updateCounts(true);
      var cb = conceptBtn(conceptKey);
      restartAnim(cb, "is-hit");
      var r = root.getBoundingClientRect();
      var p = geo.concepts[conceptKey];
      Fx.burst(r.left + p.x, r.top + p.y, conceptByKey[conceptKey].tone);
      endLive();
      if (selected === itemKey) select(null);
      if (handlers.onLocked) handlers.onLocked(itemKey, conceptKey, res);
    }

    function wrong(d, conceptKey, res) {
      live.g.classList.add("is-wrong");
      restartAnim(itemBtn(d.item), "is-shake", 900);
      restartAnim(conceptBtn(conceptKey), "is-nope", 900);
      d.mode = "wrong";
      d.t0 = performance.now();
      startTick();
      if (handlers.onMissed) handlers.onMissed(d.item, conceptKey, res);
    }

    /* ============ o dedo e o mouse ============ */
    function onDown(e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      var b = e.target.closest(".litem");
      if (!b || !root.contains(b) || b.classList.contains("is-done")) return;
      if (drag) return;                       // uma linha de cada vez
      if (e.pointerType === "mouse") e.preventDefault();
      // o item fica com o ponteiro até soltar, mesmo se o mouse sair da janela
      try { b.setPointerCapture(e.pointerId); } catch (err) {}
      drag = {
        item: b.getAttribute("data-item"), mode: "pending",
        pid: e.pointerId, sx0: e.clientX, sy0: e.clientY, cx: e.clientX, cy: e.clientY
      };
      global.addEventListener("pointermove", onMove, { passive: false });
      global.addEventListener("pointerup", onUp);
      global.addEventListener("pointercancel", onCancel);
    }

    function stopListening() {
      global.removeEventListener("pointermove", onMove);
      global.removeEventListener("pointerup", onUp);
      global.removeEventListener("pointercancel", onCancel);
    }

    function onMove(e) {
      if (!drag || e.pointerId !== drag.pid) return;
      drag.cx = e.clientX; drag.cy = e.clientY;
      if (drag.mode === "pending") {
        var dx = e.clientX - drag.sx0, dy = e.clientY - drag.sy0;
        if (dx * dx + dy * dy < ARRASTO * ARRASTO) return;
        // virou arrasto: começa a linha
        layout();
        var d = newLive(drag.item);
        d.pid = drag.pid; d.cx = drag.cx; d.cy = drag.cy;
        drag = d;
        if (selected) select(null);
        hover = null;
        live.g.classList.remove("is-wrong", "is-ok");
        itemBtn(drag.item).classList.add("is-dragging");
        root.classList.add("is-dragging");
        Fx.play("pega");
        if (handlers.onGrab) handlers.onGrab(drag.item);
        startTick();
      }
      if (drag.mode === "drag") {
        e.preventDefault();
        setTarget(drag, conceptAt(e.clientX, e.clientY));
      }
    }

    function onUp(e) {
      if (!drag || e.pointerId !== drag.pid) return;
      stopListening();
      if (drag.mode === "pending") { drag = null; return; }   // foi um toque: o click cuida
      suppressClick = true;
      setTimeout(function () { suppressClick = false; }, 60);
      if (drag.mode !== "drag") return;
      var key = drag.target || conceptAt(e.clientX, e.clientY);
      if (key) attempt(drag, key);
      else { Fx.play("solta"); retract(drag); }
    }

    function onCancel(e) {
      if (!drag || e.pointerId !== drag.pid) return;
      stopListening();
      if (drag.mode === "pending") { drag = null; return; }
      if (drag.mode === "drag") retract(drag);
    }

    // com um item marcado, a linha segue o mouse (só no mouse)
    function onHoverMove(e) {
      if (e.pointerType !== "mouse" || !selected || drag) return;
      if (!hover) {
        layout();
        hover = newLive(selected);
        hover.mode = "hover";
        live.g.classList.remove("is-wrong", "is-ok");
      }
      hover.cx = e.clientX; hover.cy = e.clientY;
      var t = conceptAt(e.clientX, e.clientY);
      if (hover.target !== t) {
        Array.prototype.forEach.call(root.querySelectorAll(".lconcept.is-target"), function (c) { c.classList.remove("is-target"); });
        hover.target = t;
        if (t) conceptBtn(t).classList.add("is-target");
      }
      startTick();
    }
    function onHoverLeave() {
      if (!hover) return;
      Array.prototype.forEach.call(root.querySelectorAll(".lconcept.is-target"), function (c) { c.classList.remove("is-target"); });
      hideHover();
    }

    // o toque (e o Enter / espaço do teclado)
    function onClick(e) {
      if (suppressClick) { suppressClick = false; return; }
      var b = e.target.closest(".litem");
      if (b && root.contains(b)) {
        var key = b.getAttribute("data-item");
        if (b.classList.contains("is-done")) {
          if (handlers.onReview) handlers.onReview(key, done[key]);
          return;
        }
        if (drag) return;
        select(key);
        if (selected) Fx.play("pega");
        return;
      }
      var c = e.target.closest(".lconcept");
      if (c && root.contains(c)) {
        if (drag) return;
        var ck = c.getAttribute("data-concept");
        if (!selected) {
          restartAnim(root.querySelector(".lcol--items"), "is-nudge");
          if (handlers.onNeedItem) handlers.onNeedItem(ck);
          return;
        }
        shoot(selected, ck);
        return;
      }
      if (selected && !drag) select(null);
    }

    // a linha sai do item marcado e vai sozinha até o conceito tocado
    function shoot(itemKey, conceptKey) {
      layout();
      var d = hover && hover.item === itemKey ? hover : newLive(itemKey);
      hover = null;
      Array.prototype.forEach.call(root.querySelectorAll(".lconcept.is-target"), function (c) { c.classList.remove("is-target"); });
      d.mode = "shoot";
      live.g.classList.remove("is-wrong", "is-ok");
      drag = d;
      var res = handlers.onTry ? handlers.onTry(itemKey, conceptKey) : null;
      if (!res || res.ignored) { endLive(); return; }
      var tgt = geo.concepts[conceptKey];
      d.t0 = performance.now();
      d.dur = reduce ? 1 : 300;
      d.sx = d.tip.x; d.sy = d.tip.y; d.tx = tgt.x; d.ty = tgt.y;
      d.onArrive = function () { res.ok ? lock(d, conceptKey, res) : wrong(d, conceptKey, res); };
      if (!res.ok) select(null);
      startTick();
    }

    function onKey(e) {
      if (e.key === "Escape") {
        if (drag && drag.mode === "drag") { stopListening(); retract(drag); }
        else if (selected) select(null);
      }
    }

    root.addEventListener("pointerdown", onDown);
    root.addEventListener("pointermove", onHoverMove);
    root.addEventListener("pointerleave", onHoverLeave);
    root.addEventListener("click", onClick);
    root.addEventListener("keydown", onKey);
    // o arrasto no mouse não seleciona texto nem arrasta a foto
    root.addEventListener("dragstart", function (e) { e.preventDefault(); });

    /* ============ o fim da etapa ============ */
    // todas as linhas brilham uma depois da outra e os conceitos pulam
    function celebrate() {
      root.classList.add("is-finished");
      var order = Array.prototype.map.call(root.querySelectorAll(".litem"), function (b) { return b.getAttribute("data-item"); });
      order.forEach(function (k, i) {
        var L = lines[k];
        if (!L) return;
        shine(L, 120 + i * 110);
        popCaps(L, 120 + i * 110);
      });
      Array.prototype.forEach.call(root.querySelectorAll(".lconcept"), function (b, i) {
        setTimeout(function () { restartAnim(b, "is-hit"); }, 300 + i * 140);
      });
    }

    function busy() { return !!drag; }

    return {
      render: render,
      layout: layout,
      settle: settle,
      celebrate: celebrate,
      select: select,
      busy: busy
    };
  }

  global.LigueBoard = { create: create };
})(window);
