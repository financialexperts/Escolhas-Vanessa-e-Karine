(function (global) {
  "use strict";

  // A grade da cruzadinha, a partir da lista de palavras
  // (backend/js/cruzadinha-palavras.js). Normalmente ela já vem pronta, na
  // GRADE de lá (onde cada palavra começa e se vai deitada ou em pé): aqui só
  // se numeram as casas. Todo mundo recebe a mesma grade, e o ranking é justo.
  //
  // Se a GRADE não bater com as palavras (alguém trocou uma), o jogo monta
  // outra aqui: o cruzamento é sorteado, mas com a SEMENTE fixa, então todo
  // mundo ainda recebe a mesma. De várias tentativas (TENTATIVAS), fica a que
  // cabe melhor na tela de um celular em pé (as casas maiores) e que tem mais
  // cruzamentos. A palavra mais comprida entra em pé, pra grade não passar da
  // largura (MAX_COLS). Isso leva cerca de um segundo: para deixar a grade
  // nova fixa, cole CruzaGrade.toGrade(Cruza.grade()) na GRADE.

  var MAX_COLS = 12;
  var MAX_ROWS = 18;
  var TENTATIVAS = 260;
  // se não couber no tamanho máximo, tenta de novo num tamanho maior
  var FOLGAS = [[0, 0], [2, 2], [4, 6], [40, 40]];
  // a área de um celular em pé onde a grade tem que caber (pra comparar)
  var TELA_W = 330;
  var TELA_H = 470;

  // "Valorização" vira "VALORIZACAO": na grade, sem acento e sem espaço
  function letters(word) {
    return String(word).normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/[^A-Z]/g, "");
  }

  // um sorteio que sempre dá a mesma sequência para a mesma semente
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function k(r, c) { return r + "," + c; }

  // Uma tentativa: as palavras entram da mais comprida para a mais curta
  // (com um pouco de sorteio na ordem), cada uma cruzando alguma que já está
  // na grade. Devolve null se alguma não coube.
  function attempt(list, rand, maxCols, maxRows) {
    var cells = {};      // "r,c" -> { ch, a (tem palavra deitada), d (em pé) }
    var placed = [];
    var box = { r0: 0, r1: -1, c0: 0, c1: -1 };

    function fits(ans, r, c, dir) {
      var dr = dir ? 1 : 0, dc = dir ? 0 : 1, n = ans.length;
      if (cells[k(r - dr, c - dc)] || cells[k(r + dr * n, c + dc * n)]) return -1;
      var cross = 0;
      for (var i = 0; i < n; i++) {
        var rr = r + dr * i, cc = c + dc * i, cell = cells[k(rr, cc)];
        if (cell) {
          if (cell.ch !== ans[i] || (dir ? cell.d : cell.a)) return -1;
          cross++;
        } else if (cells[k(rr + dc, cc + dr)] || cells[k(rr - dc, cc - dr)]) {
          // encostar do lado de outra palavra formaria letras soltas
          return -1;
        }
      }
      if (cross === n) return -1;
      // a grade não pode passar do tamanho máximo
      var r0 = Math.min(box.r0, r), r1 = Math.max(box.r1, r + dr * (n - 1));
      var c0 = Math.min(box.c0, c), c1 = Math.max(box.c1, c + dc * (n - 1));
      if (c1 - c0 + 1 > maxCols || r1 - r0 + 1 > maxRows) return -1;
      return cross;
    }

    function put(w, r, c, dir) {
      var dr = dir ? 1 : 0, dc = dir ? 0 : 1;
      for (var i = 0; i < w.ans.length; i++) {
        var key = k(r + dr * i, c + dc * i);
        var cell = cells[key] || (cells[key] = { ch: w.ans[i], a: false, d: false });
        if (dir) cell.d = true; else cell.a = true;
      }
      placed.push({ w: w, r: r, c: c, dir: dir });
      box.r0 = Math.min(box.r0, r); box.r1 = Math.max(box.r1, r + dr * (w.ans.length - 1));
      box.c0 = Math.min(box.c0, c); box.c1 = Math.max(box.c1, c + dc * (w.ans.length - 1));
    }

    function fitOf(r0, r1, c0, c1) {
      return Math.min(TELA_W / (c1 - c0 + 1), TELA_H / (r1 - r0 + 1));
    }

    // os lugares onde a palavra w pode entrar, cruzando alguma da grade
    function spots(w) {
      var out = [];
      var seen = {};
      for (var key in cells) {
        var cell = cells[key];
        if (cell.a && cell.d) continue;
        var dir = cell.a ? 1 : 0;
        var p = key.split(",");
        var pr = +p[0], pc = +p[1];
        for (var i = 0; i < w.ans.length; i++) {
          if (w.ans[i] !== cell.ch) continue;
          var r = dir ? pr - i : pr, c = dir ? pc : pc - i;
          var id = r + "," + c + dir;
          if (seen[id]) continue;
          seen[id] = true;
          var cross = fits(w.ans, r, c, dir);
          if (cross < 1) continue;
          var dr = dir ? 1 : 0, dc = dir ? 0 : 1, n = w.ans.length;
          var fit = fitOf(Math.min(box.r0, r), Math.max(box.r1, r + dr * (n - 1)),
            Math.min(box.c0, c), Math.max(box.c1, c + dc * (n - 1)));
          out.push({ r: r, c: c, dir: dir, score: fit * 2 + cross * 6 + rand() * 5 });
        }
      }
      return out;
    }

    // as compridas primeiro (são a espinha da grade), com um pouco de
    // sorteio na ordem; a primeira de todas é a mais comprida, em pé (a tela
    // do celular é mais alta que larga)
    var rest = list.slice().sort(function (a, b) {
      return (b.ans.length + rand() * 2.5) - (a.ans.length + rand() * 2.5);
    });
    var longest = 0;
    rest.forEach(function (w, i) { if (w.ans.length > rest[longest].ans.length) longest = i; });
    var first = rest.splice(longest, 1)[0];
    put(first, 0, 0, first.ans.length > maxRows ? 0 : 1);

    // cada uma num dos melhores lugares dela; a que não coube tenta de novo
    // no fim (até 3 voltas)
    for (var pass = 0; pass < 3 && rest.length; pass++) {
      var later = [];
      for (var x = 0; x < rest.length; x++) {
        var s = spots(rest[x]);
        if (!s.length) { later.push(rest[x]); continue; }
        s.sort(function (a, b) { return b.score - a.score; });
        var spot = s[Math.floor(rand() * Math.min(3, s.length))];
        put(rest[x], spot.r, spot.c, spot.dir);
      }
      rest = later;
    }
    if (rest.length) return null;

    var crossings = 0;
    Object.keys(cells).forEach(function (key) { if (cells[key].a && cells[key].d) crossings++; });
    return {
      placed: placed, box: box, crossings: crossings,
      score: fitOf(box.r0, box.r1, box.c0, box.c1) * 10 + crossings * 3
    };
  }

  function listOf(words) {
    return words.map(function (w, i) { return { key: w.key, word: w.word, clue: w.clue, ans: letters(w.word), i: i }; });
  }

  // Sorteia a grade (TENTATIVAS vezes) e fica com a melhor. Demora um
  // pouco (meio segundo num computador): o jogo só faz isso quando a GRADE
  // guardada não bate com as palavras.
  function build(words, seed) {
    var list = listOf(words);
    if (!list.length) return null;
    var longest = Math.max.apply(null, list.map(function (w) { return w.ans.length; }));
    var rand = rng(seed || 1);
    var best = null;
    for (var f = 0; f < FOLGAS.length && !best; f++) {
      var maxCols = MAX_COLS + FOLGAS[f][0];
      var maxRows = Math.max(MAX_ROWS, longest) + FOLGAS[f][1];
      for (var t = 0; t < TENTATIVAS; t++) {
        var res = attempt(list, rand, maxCols, maxRows);
        if (res && (!best || res.score > best.score)) best = res;
      }
    }
    if (!best) return null;
    return assemble(best.placed.map(function (p) {
      return { w: p.w, r: p.r - best.box.r0, c: p.c - best.box.c0, dir: p.dir ? "d" : "a" };
    }));
  }

  // A grade guardada (GRADE de cruzadinha-palavras.js): { key: [linha,
  // coluna, "a" ou "d"] }. Devolve null se ela não bate com as palavras
  // (faltou uma, sobrou uma, ou duas palavras pedem letras diferentes na
  // mesma casa).
  function fromGrade(words, grade) {
    if (!grade || typeof grade !== "object") return null;
    var list = listOf(words);
    if (Object.keys(grade).length !== list.length) return null;
    var placed = [];
    for (var i = 0; i < list.length; i++) {
      var g = grade[list[i].key];
      if (!Array.isArray(g) || (g[2] !== "a" && g[2] !== "d")) return null;
      placed.push({ w: list[i], r: +g[0], c: +g[1], dir: g[2] });
    }
    return assemble(placed);
  }

  // A grade pronta: { rows, cols, words, cells, sig }.
  //   words: [{ key, word, clue, ans, num, dir ("a" deitada, "d" em pé), r, c, cells: ["r,c"…] }]
  //   cells: { "r,c": { r, c, ch, num, words: { a: key, d: key } } }
  //   sig: a "assinatura" da grade (muda se a grade mudar)
  function assemble(placed) {
    var rows = 0, cols = 0;
    var cells = {};
    var bad = false;
    var out = placed.map(function (p) {
      var dr = p.dir === "d" ? 1 : 0, dc = p.dir === "d" ? 0 : 1;
      var w = { key: p.w.key, word: p.w.word, clue: p.w.clue, ans: p.w.ans, dir: p.dir, r: p.r, c: p.c, cells: [], i: p.w.i };
      if (w.r < 0 || w.c < 0) bad = true;
      for (var i = 0; i < w.ans.length; i++) {
        var r = w.r + dr * i, c = w.c + dc * i, key = k(r, c);
        var cell = cells[key] || (cells[key] = { r: r, c: c, ch: w.ans[i], num: 0, words: {} });
        if (cell.ch !== w.ans[i] || cell.words[w.dir]) bad = true;
        cell.words[w.dir] = w.key;
        w.cells.push(key);
        rows = Math.max(rows, r + 1);
        cols = Math.max(cols, c + 1);
      }
      return w;
    });
    if (bad) return null;

    // os números, na ordem de leitura (de cima pra baixo, da esquerda pra
    // direita): a casa onde começa uma palavra ganha um número
    var starts = {};
    out.forEach(function (w) { starts[k(w.r, w.c)] = true; });
    var n = 0;
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        if (starts[k(r, c)]) cells[k(r, c)].num = ++n;
      }
    }
    out.forEach(function (w) { w.num = cells[k(w.r, w.c)].num; });
    // deitadas primeiro, cada lista na ordem dos números
    out.sort(function (a, b) { return (a.dir === b.dir ? 0 : a.dir === "a" ? -1 : 1) || a.num - b.num; });

    var crossings = 0;
    Object.keys(cells).forEach(function (key) { if (cells[key].words.a && cells[key].words.d) crossings++; });
    var sig = rows + "x" + cols + ":" + out.map(function (w) { return w.key + "=" + w.ans + "@" + w.r + "," + w.c + w.dir; }).join("|");
    return { rows: rows, cols: cols, words: out, cells: cells, sig: sig, crossings: crossings };
  }

  // A grade para o jogo: a guardada, se ela bate com as palavras; se não,
  // uma sorteada a partir da semente.
  function make(words, grade, seed) {
    var g = fromGrade(words, grade);
    if (!g && grade && global.console) {
      global.console.warn("Cruzadinha: a GRADE guardada não bate com as palavras; montando outra.");
    }
    return g || build(words, seed);
  }

  // a grade no formato da GRADE de cruzadinha-palavras.js (pra colar lá)
  function toGrade(g) {
    var out = {};
    g.words.slice().sort(function (a, b) { return a.i - b.i; }).forEach(function (w) { out[w.key] = [w.r, w.c, w.dir]; });
    return out;
  }

  global.CruzaGrade = { make: make, build: build, fromGrade: fromGrade, toGrade: toGrade, letters: letters };
})(typeof window !== "undefined" ? window : globalThis);
