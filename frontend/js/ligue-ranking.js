(function (global) {
  "use strict";

  var Format = global.Format;
  var Icons = global.Icons;

  // O ranking do "Ligue os pontos": quem foi melhor em cada categoria
  // (pontos, acertos de primeira e maior sequência), entre todo mundo que
  // já terminou alguma etapa. Os resultados ficam no Supabase do login, na
  // tabela game_scores, a mesma do "Qual é a caixa?" (Teoria das caixas):
  // uma linha por aluno e por jogo, com o nome que ele cadastrou no login e
  // o placar. A coluna game separa os jogos: aqui é "ligue-os-pontos".
  //
  // O placar (scores) é a soma do melhor resultado de cada etapa:
  // { pontos, acertos, sequencia, etapas }. Em picks fica o melhor de cada
  // etapa, pra o jogo trazer de volta quando o aluno entra em outro
  // aparelho. A cada etapa terminada, a linha é atualizada.
  //
  // A tabela já existe no banco. Sem ela, o jogo funciona igual e, no lugar
  // do ranking, aparece o aviso de que falta criá-la.

  var GAME = "ligue-os-pontos";
  var TABLE = "game_scores";
  var TOP = 10;         // quantos aparecem na categoria escolhida (3 no pódio)
  var POLL = 20000;     // de quanto em quanto tempo o ranking se atualiza sozinho

  var CATS = [
    { key: "pontos", name: "Pontos", where: "nos pontos", icon: "trofeu", tone: "violet" },
    { key: "acertos", name: "Acertos de primeira", short: "Acertos", where: "nos acertos de primeira", icon: "conferir", tone: "green" },
    { key: "sequencia", name: "Maior sequência", short: "Sequência", where: "na maior sequência", icon: "foguete", tone: "amber" }
  ];

  var box = null;       // o container do ranking
  var ctx = null;       // { userId, name(), result(), onRank(me) }
  var timer = null;
  var busy = false;
  var again = false;    // pediram outra atualização enquanto uma rodava
  var rows = null;      // os resultados da última leitura (a troca de aba não lê de novo)
  var active = CATS[0].key;

  function db() { return global.DB && global.DB.client; }
  function nw(s) { return '<span class="nw">' + Format.esc(s) + "</span>"; }
  function pts(v) { return Format.int(v); }

  /* ============ o banco ============ */
  // salva (ou atualiza) o resultado de quem jogou; devolve o erro ou null
  function save(r) {
    if (!db()) return Promise.resolve({ message: "sem banco" });
    return db().from(TABLE).upsert({
      user_id: ctx.userId,
      game: GAME,
      player_name: ctx.name(),
      nickname: null,
      scores: r.scores,
      picks: r.picks,
      updated_at: new Date().toISOString()
    }, { onConflict: "user_id,game" }).then(function (res) {
      return res.error || null;
    }, function (err) { return err || { message: "network" }; });
  }

  function load() {
    if (!db()) return Promise.resolve({ error: { message: "sem banco" } });
    return db().from(TABLE).select("user_id,player_name,nickname,scores")
      .eq("game", GAME).limit(1000)
      .then(function (res) {
        return res.error ? { error: res.error } : { rows: res.data || [] };
      }, function (err) { return { error: err || { message: "network" } }; });
  }

  // o melhor de cada etapa que ficou guardado no banco (ou null)
  function mine(userId) {
    if (!db()) return Promise.resolve(null);
    return db().from(TABLE).select("picks").eq("game", GAME).eq("user_id", userId).maybeSingle()
      .then(function (res) { return (res && res.data && res.data.picks) || null; }, function () { return null; });
  }

  // o aviso de cada erro, do jeito que o professor e o aluno entendem
  function errorText(err) {
    var msg = (err && (err.message || err.code)) || "";
    if (/column|ON CONFLICT/i.test(msg)) {
      return "O ranking precisa de uma atualização no banco: falta rodar no Supabase o SQL novo da tabela game_scores.";
    }
    if (/relation .* does not exist|42P01|could not find the table|schema cache/i.test(msg)) {
      return "O ranking ainda não está ligado: falta criar a tabela game_scores no Supabase.";
    }
    if (/permission denied|42501/i.test(msg + " " + (err && err.code))) {
      return "O ranking ainda não tem permissão no banco: falta liberar a tabela game_scores para quem está logado, no Supabase.";
    }
    if (/failed to fetch|network/i.test(msg)) return "Sem conexão com o servidor. Confira a internet e toque em Atualizar.";
    return "Não deu para carregar o ranking agora. Toque em Atualizar para tentar de novo." +
      (msg ? " (Detalhe: " + msg + ")" : "");
  }

  /* ============ as posições ============ */
  function shownName(row) { return row.nickname || row.player_name || "Sem nome"; }

  // As posições numa categoria, com empate dividindo a posição ("1º, 1º,
  // 3º"); no empate, a ordem é a do nome. Só entra quem tem ponto.
  function positions(all, key) {
    var sorted = all.filter(function (r) { return ((r.scores || {}).pontos || 0) > 0; }).sort(function (a, b) {
      return ((b.scores || {})[key] || 0) - ((a.scores || {})[key] || 0) ||
        shownName(a).localeCompare(shownName(b), "pt-BR");
    });
    var pos = 0;
    var prev = null;
    return sorted.map(function (row, i) {
      var v = (row.scores || {})[key] || 0;
      if (v !== prev) { pos = i + 1; prev = v; }
      return { pos: pos, row: row, v: v };
    });
  }

  function isMine(item) { return ctx && item.row.user_id === ctx.userId; }

  // as iniciais do nome, pro círculo de cada um ("Maria Clara Souza" vira
  // "MS", "Duda" vira "D")
  function initials(name) {
    var words = String(name).trim().split(/\s+/).filter(Boolean);
    if (!words.length) return "?";
    var first = Array.from(words[0])[0];
    var last = words.length > 1 ? Array.from(words[words.length - 1])[0] : "";
    return (first + last).toUpperCase();
  }

  function nameHTML(item) {
    return '<span class="rrank__name"><span class="rrank__line">' +
      '<span class="rrank__who">' + Format.esc(shownName(item.row)) + "</span>" +
      (isMine(item) ? '<span class="rrank__me">você</span>' : "") +
      "</span></span>";
  }

  // O pódio: os 3 primeiros, com o 1º no meio e mais alto. Na página eles
  // vêm em ordem (1º, 2º, 3º, pro leitor de tela); o CSS é que põe o 2º à
  // esquerda e o 3º à direita.
  function podiumHTML(list, c) {
    return '<ol class="rpodium" aria-label="Pódio ' + Format.esc(c.where) + '">' +
      list.slice(0, 3).map(function (item) {
        return '<li class="rpodium__spot rpodium__spot--' + Math.min(item.pos, 3) + (isMine(item) ? " is-me" : "") + '">' +
          '<span class="rpodium__avatar" aria-hidden="true">' + Format.esc(initials(shownName(item.row))) + "</span>" +
          nameHTML(item) +
          '<span class="rpodium__pts">' + pts(item.v) + "</span>" +
          '<span class="rpodium__step"><span class="rpodium__pos">' + item.pos + "º</span></span>" +
          "</li>";
      }).join("") +
      "</ol>";
  }

  // uma linha da lista, do 4º pra baixo (o --i escalona a entrada)
  function rowHTML(item, i) {
    var medal = item.pos <= 3 ? " rrank__pos--" + item.pos : "";
    return '<li class="rrank__row' + (isMine(item) ? " is-me" : "") + '" style="--i:' + i + '">' +
      '<span class="rrank__pos' + medal + '">' + item.pos + "º</span>" +
      '<span class="rrank__avatar" aria-hidden="true">' + Format.esc(initials(shownName(item.row))) + "</span>" +
      nameHTML(item) +
      '<span class="rrank__pts">' + pts(item.v) + "</span>" +
      "</li>";
  }

  // "Você está em 3º lugar nos pontos, entre 8 jogadores."
  function youHTML(list, c) {
    var me = list.filter(isMine)[0];
    if (!me) return '<p class="granking__you">Termine uma etapa para entrar no ranking.</p>';
    if (list.length < 2) return "";
    var tie = list.filter(function (x) { return x.pos === me.pos; }).length > 1;
    return '<p class="granking__you">Você está em <strong>' + me.pos + "º lugar</strong> " + Format.esc(c.where) +
      (tie ? ", com empate," : ",") + " entre " + nw(list.length + " jogadores") + ".</p>";
  }

  /* ============ a tela ============ */
  function headHTML(n) {
    return '<div class="granking__head">' +
      "<div>" +
        '<h2 class="granking__title">' + Icons.tile("trofeu", "amber", "itile--xs") + "Ranking da turma</h2>" +
        '<p class="granking__sub" data-rank-sub>' +
          (n == null ? "Carregando…" :
            n === 0 ? "Ninguém terminou uma etapa ainda. Seja o primeiro!" :
            n === 1 ? "Por enquanto, só uma pessoa terminou uma etapa. Quando a turma jogar, o pódio cresce."
            : "Entre " + nw(n + " jogadores") + ". Os pontos são a soma do melhor resultado de cada etapa.") +
        "</p>" +
      "</div>" +
      '<button class="btn btn--ghost glass btn--sm fx" type="button" title="Atualizar o ranking" data-rank-refresh><span data-icon="recomecar"></span><span class="granking__btntext">Atualizar</span></button>' +
      "</div>";
  }

  // as abas das categorias, cada uma com a posição de quem está jogando
  function tabsHTML(lists) {
    return '<div class="granking__tabs" role="tablist" aria-label="Categoria do ranking">' +
      CATS.map(function (c) {
        var on = c.key === active;
        var me = lists[c.key].filter(isMine)[0];
        return '<button class="granking__tab" type="button" role="tab" id="rk-tab-' + c.key + '" data-rank-tab="' + c.key + '"' +
          ' data-tone="' + c.tone + '" aria-selected="' + on + '" aria-controls="rk-panel" tabindex="' + (on ? "0" : "-1") + '">' +
          Icons.tile(c.icon, c.tone, "itile--xs") +
          '<span class="granking__tabname"><span class="granking__long">' + Format.esc(c.name) + "</span>" +
            '<span class="granking__short" aria-hidden="true">' + Format.esc(c.short || c.name) + "</span></span>" +
          (me ? '<span class="granking__tabpos"><span class="granking__tabvoce">você em </span>' + me.pos + "º</span>" : "") +
          "</button>";
      }).join("") +
      "</div>";
  }

  // a categoria escolhida: onde o aluno ficou, o pódio e, do 4º ao TOP, a
  // lista (com a linha dele no fim, se ele ficou mais pra baixo)
  function panelHTML(lists, animate) {
    var c = CATS.filter(function (k) { return k.key === active; })[0];
    var list = lists[c.key];
    var rest = list.slice(3, TOP);
    var me = list.filter(isMine)[0];
    var extra = me && list.indexOf(me) >= TOP;
    var more = rest.length || extra;
    return '<div class="granking__panel' + (animate ? " is-anim" : "") + '" id="rk-panel" role="tabpanel" tabindex="0"' +
      ' aria-labelledby="rk-tab-' + c.key + '" data-tone="' + c.tone + '">' +
      youHTML(list, c) +
      (list.length ? '<div class="granking__body' + (more ? "" : " is-solo") + '">' +
        podiumHTML(list, c) +
        (more ? '<ol class="rrank__list">' +
          rest.map(function (x, i) { return rowHTML(x, i); }).join("") +
          (extra ? '<li class="rrank__gap" aria-hidden="true">…</li>' + rowHTML(me, rest.length) : "") +
          "</ol>" : "") +
      "</div>" : "") +
      "</div>";
  }

  function listsOf(all) {
    var lists = {};
    CATS.forEach(function (c) { lists[c.key] = positions(all, c.key); });
    return lists;
  }

  // Desenha o ranking. animate: o pódio sobe e as linhas entram (na
  // primeira vez e na troca de aba; a atualização sozinha não mexe). O foco
  // que estava no ranking volta pro mesmo lugar.
  function render(state, animate) {
    var f = document.activeElement;
    var focusSel = null;
    if (f && box.contains(f)) {
      focusSel = f.hasAttribute("data-rank-tab") ? '[data-rank-tab="' + f.getAttribute("data-rank-tab") + '"]'
        : f.hasAttribute("data-rank-refresh") ? "[data-rank-refresh]"
        : f.id === "rk-panel" ? "#rk-panel" : null;
    }
    if (state.error) {
      box.innerHTML = headHTML(null) + '<p class="granking__msg">' + Format.esc(errorText(state.error)) + "</p>";
      box.querySelector("[data-rank-sub]").textContent = "";
    } else {
      rows = state.rows;
      var lists = listsOf(rows);
      box.innerHTML = headHTML(lists.pontos.length) + tabsHTML(lists) + panelHTML(lists, animate);
      if (ctx.onRank) {
        var me = lists.pontos.filter(isMine)[0];
        ctx.onRank(me ? { pos: me.pos, total: lists.pontos.length } : null);
      }
    }
    Icons.mount(box);
    var t = focusSel && box.querySelector(focusSel);
    if (t) t.focus({ preventScroll: true });
  }

  // troca a categoria escolhida, sem ler o banco de novo
  function choose(key, focusTab) {
    var panel = box.querySelector("#rk-panel");
    if (!rows || !panel || key === active) return;
    active = key;
    box.querySelectorAll("[data-rank-tab]").forEach(function (t) {
      var on = t.getAttribute("data-rank-tab") === key;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
    });
    panel.outerHTML = panelHTML(listsOf(rows), true);
    if (focusTab) box.querySelector('[data-rank-tab="' + key + '"]').focus();
  }

  // as setas, o Home e o End andam entre as abas
  function onKey(e) {
    var tab = e.target.closest("[data-rank-tab]");
    if (!tab) return;
    var keys = CATS.map(function (c) { return c.key; });
    var i = keys.indexOf(tab.getAttribute("data-rank-tab"));
    var next = e.key === "ArrowRight" ? (i + 1) % keys.length
      : e.key === "ArrowLeft" ? (i - 1 + keys.length) % keys.length
      : e.key === "Home" ? 0
      : e.key === "End" ? keys.length - 1 : -1;
    if (next < 0) return;
    e.preventDefault();
    choose(keys[next], true);
  }

  // Salva o resultado de quem está jogando (se ele já tem ponto) e carrega
  // o ranking. O resultado dele sempre aparece, mesmo que a leitura venha
  // antes da gravação terminar.
  function refresh(withSave) {
    if (!ctx) return;
    if (busy) { again = again || withSave || "load"; return; }
    busy = true;
    var r = ctx.result();
    var has = r && r.scores && r.scores.pontos > 0;
    var saving = withSave && has ? save(r) : Promise.resolve(null);
    saving.then(function (saveErr) {
      return load().then(function (state) {
        busy = false;
        if (box && ctx) {
          if (state.error || (saveErr && !state.rows.length)) {
            render({ error: state.error || saveErr });
          } else {
            var list = state.rows.filter(function (row) { return row.user_id !== ctx.userId; });
            if (has) list.push({ user_id: ctx.userId, player_name: ctx.name(), nickname: null, scores: r.scores });
            render({ rows: list }, rows === null);
          }
        }
        if (again) {
          var w = again === true;
          again = false;
          refresh(w);
        }
      });
    });
  }

  function poll() {
    clearInterval(timer);
    timer = setInterval(function () {
      if (document.hidden || !box || !box.offsetParent) return;
      refresh(false);
    }, POLL);
  }

  /* ============ API ============ */
  // Mostra o ranking no container. c: { userId, name() (o nome do login),
  // result() ({ scores, picks } de quem está jogando), onRank(me) (chamado
  // a cada leitura com { pos, total } ou null) }. withSave: grava o
  // resultado antes de ler.
  function show(container, c, withSave) {
    box = container;
    ctx = c;
    rows = null;
    box.innerHTML = headHTML(null);
    Icons.mount(box);
    if (!box.getAttribute("data-bound")) {
      box.setAttribute("data-bound", "1");
      box.addEventListener("click", function (e) {
        if (e.target.closest("[data-rank-refresh]")) { refresh(false); return; }
        var tab = e.target.closest("[data-rank-tab]");
        if (tab) choose(tab.getAttribute("data-rank-tab"), false);
      });
      box.addEventListener("keydown", onKey);
    }
    refresh(!!withSave);
    poll();
  }

  global.LigueRanking = {
    show: show,
    update: function () { refresh(true); },
    mine: mine
  };
})(window);
