(function (global) {
  "use strict";

  // Os efeitos dos jogos ("Ligue os pontos" e a Cruzadinha): as faíscas de
  // um acerto e o confete do fim (num canvas por cima da tela, que não pega
  // toque nenhum), os sons (feitos na hora pelo navegador, sem arquivo) e a
  // vibração do celular. Quem pede menos movimento no sistema não vê faísca
  // nem confete.

  var reduce = global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ============ o canvas ============ */
  var canvas = null, ctx = null, dpr = 1, parts = [], running = false;

  function setup() {
    if (canvas) return;
    canvas = document.getElementById("fx-canvas");
    if (!canvas) return;
    ctx = canvas.getContext("2d");
    // onde o navegador sabe, o canvas vira um popover: fica na camada de
    // cima, a mesma da janela da etapa concluída (<dialog>), e assim as
    // faíscas das estrelas aparecem por cima dela
    if (typeof canvas.showPopover === "function") canvas.setAttribute("popover", "manual");
    resize();
    global.addEventListener("resize", resize);
  }

  // passa o canvas pra frente de tudo o que abriu na camada de cima depois
  // dele (o último a abrir fica por cima)
  function raise() {
    if (!canvas || !canvas.hasAttribute("popover")) return;
    try {
      if (canvas.matches(":popover-open")) canvas.hidePopover();
      canvas.showPopover();
    } catch (e) { /* sem popover: fica o z-index do CSS */ }
  }

  function resize() {
    if (!canvas) return;
    dpr = Math.min(global.devicePixelRatio || 1, 2);
    canvas.width = Math.round(global.innerWidth * dpr);
    canvas.height = Math.round(global.innerHeight * dpr);
    canvas.style.width = global.innerWidth + "px";
    canvas.style.height = global.innerHeight + "px";
  }

  function color(name, fallback) {
    var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fallback;
  }

  function loop() {
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, global.innerWidth, global.innerHeight);
    var now = performance.now();
    parts = parts.filter(function (p) { return now - p.born < p.life; });
    parts.forEach(function (p) {
      var t = (now - p.born) / p.life;
      p.vx *= p.drag; p.vy = p.vy * p.drag + p.g;
      p.x += p.vx; p.y += p.vy;
      p.rot += p.vr;
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.kind === "confetti" ? Math.min(1, (1 - t) * 3) : 1 - t * t);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.kind === "confetti") {
        // o papelzinho vira no ar: a largura encolhe e cresce
        var w = p.size * Math.abs(Math.cos(p.rot * 2 + p.phase));
        ctx.fillRect(-w / 2, -p.size * 0.32, w, p.size * 0.64);
      } else if (p.kind === "star") {
        star(p.size * (1 - t * 0.5));
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * (1 - t * 0.6), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });
    if (parts.length) global.requestAnimationFrame(loop);
    else { running = false; ctx.clearRect(0, 0, global.innerWidth, global.innerHeight); }
  }

  function star(r) {
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 5;
      var rr = i % 2 ? r * 0.45 : r;
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
  }

  function start() {
    raise();
    if (running) return;
    running = true;
    global.requestAnimationFrame(loop);
  }

  // as faíscas em volta de um ponto da tela (x, y na janela)
  function burst(x, y, tone) {
    if (reduce) return;
    setup();
    if (!ctx) return;
    var main = color("--" + tone, color("--accent", "#2FE39A"));
    var cols = [main, main, color("--accent", "#2FE39A"), "#FFFFFF"];
    var now = performance.now();
    for (var i = 0; i < 18; i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = 2.2 + Math.random() * 3.6;
      parts.push({
        kind: i % 4 === 0 ? "star" : "dot",
        x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.6,
        g: 0.08, drag: 0.93, rot: Math.random() * 3, vr: (Math.random() - 0.5) * 0.3,
        size: i % 4 === 0 ? 5.5 : 2 + Math.random() * 2.2,
        color: cols[i % cols.length], born: now, life: 520 + Math.random() * 380
      });
    }
    start();
  }

  // o confete do fim da etapa: sai dos dois cantos de baixo, para o alto
  function confetti(amount) {
    if (reduce) return;
    setup();
    if (!ctx) return;
    var cols = [color("--accent", "#2FE39A"), color("--violet", "#6C5CE7"), color("--blue", "#2B74E0"),
      color("--pink", "#DE3F68"), color("--amber", "#B87B00"), "#FFD84D"];
    var W = global.innerWidth, H = global.innerHeight;
    var n = amount || (W < 600 ? 90 : 150);
    var now = performance.now();
    for (var i = 0; i < n; i++) {
      var left = i % 2 === 0;
      var a = (left ? -Math.PI / 2 + 0.25 : -Math.PI / 2 - 0.25) + (Math.random() - 0.5) * 0.7;
      var sp = (H < 700 ? 13 : 16) + Math.random() * 9;
      parts.push({
        kind: "confetti",
        x: left ? -10 : W + 10, y: H * 0.95,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        g: 0.32, drag: 0.985, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.35, phase: Math.random() * 3,
        size: 7 + Math.random() * 6, color: cols[i % cols.length],
        born: now + Math.random() * 120, life: 2200 + Math.random() * 900
      });
    }
    start();
  }

  /* ============ os sons ============ */
  // Notas curtas feitas com o Web Audio. O som pode ser desligado no botão
  // do alto da etapa; a escolha fica guardada.
  var SOM_KEY = "ligue-som";
  var muted = false;
  try { muted = localStorage.getItem(SOM_KEY) === "off"; } catch (err) {}
  var audio = null;

  function ac() {
    if (audio) return audio;
    var AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return null;
    try { audio = new AC(); } catch (err) { audio = null; }
    return audio;
  }

  function tone(freq, at, dur, type, vol, glideTo) {
    var a = ac();
    if (!a) return;
    var o = a.createOscillator();
    var g = a.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(freq, a.currentTime + at);
    if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, a.currentTime + at + dur);
    g.gain.setValueAtTime(0.0001, a.currentTime + at);
    g.gain.exponentialRampToValueAtTime(vol || 0.12, a.currentTime + at + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + at + dur);
    o.connect(g); g.connect(a.destination);
    o.start(a.currentTime + at);
    o.stop(a.currentTime + at + dur + 0.05);
  }

  function play(kind) {
    if (muted) return;
    var a = ac();
    if (!a) return;
    if (a.state === "suspended") a.resume();
    if (kind === "ok") {
      tone(784, 0, 0.16, "triangle", 0.11);
      tone(1175, 0.07, 0.22, "triangle", 0.09);
    } else if (kind === "erro") {
      tone(220, 0, 0.22, "sawtooth", 0.05, 140);
      tone(196, 0.09, 0.24, "square", 0.035, 110);
    } else if (kind === "pega") {
      tone(520, 0, 0.06, "sine", 0.04, 640);
    } else if (kind === "solta") {
      tone(420, 0, 0.09, "sine", 0.035, 300);
    } else if (kind === "fim") {
      [523, 659, 784, 1047].forEach(function (f, i) { tone(f, i * 0.09, 0.28, "triangle", 0.09); });
      tone(1319, 0.38, 0.5, "triangle", 0.07);
    } else if (kind === "estrela") {
      tone(1047, 0, 0.18, "sine", 0.07, 1568);
    } else if (kind === "tecla") {
      // a cruzadinha: cada letra, um toque curtinho
      tone(880 + Math.random() * 120, 0, 0.05, "sine", 0.025);
    } else if (kind === "palavra") {
      // a cruzadinha: a palavra certa sobe em três notas
      [659, 880, 1175].forEach(function (f, i) { tone(f, i * 0.06, 0.2, "triangle", 0.085); });
    } else if (kind === "dica") {
      tone(1319, 0, 0.12, "sine", 0.06, 1760);
      tone(1760, 0.08, 0.2, "sine", 0.045);
    }
  }

  function setMuted(v) {
    muted = !!v;
    try { localStorage.setItem(SOM_KEY, muted ? "off" : "on"); } catch (err) {}
  }

  /* ============ a vibração ============ */
  function buzz(pattern) {
    if (navigator.vibrate) {
      try { navigator.vibrate(pattern); } catch (err) {}
    }
  }

  global.LigueFx = {
    burst: burst,
    confetti: confetti,
    play: play,
    buzz: buzz,
    isMuted: function () { return muted; },
    setMuted: setMuted,
    reduce: reduce
  };
})(window);
