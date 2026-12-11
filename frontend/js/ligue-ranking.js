(function (global) {
  "use strict";

  var Format = global.Format;
  var Icons = global.Icons;

  // O ranking dos jogos ("Ligue os pontos" e a Cruzadinha): quem fez mais
  // pontos, entre todo mundo que já terminou o jogo. Os resultados ficam no Supabase do login, na
  // tabela game_scores, a mesma do "Qual é a caixa?" (Teoria das caixas):
  // uma linha por aluno e por jogo, com o nome que ele cadastrou no login e
  // o placar. A coluna game separa os jogos: aqui é "ligue-os-pontos".
  //
  // O placar (scores) é a soma do melhor resultado de cada etapa:
  // { pontos, acertos, sequencia, etapas }. O ranking usa só os pontos. Em picks fica o melhor de cada
  // etapa, pra o jogo trazer de volta quando o aluno entra em outro
  // aparelho. A cada etapa terminada, a linha é atualizada.
  //
  // A tabela já existe no banco. Sem ela, o jogo funciona igual e, no lugar
  // do ranking, aparece o aviso de que falta criá-la.
  //
  // A Cruzadinha usa este mesmo ranking, com game = "cruzadinha" (o show()
  // recebe o game, os textos, o tempo embaixo do nome e o desempate).

  var GAME_PADRAO = "ligue-os-pontos";
  var GAME = GAME_PADRAO;
  var TABLE = "game_scores";
  var TOP = 10;         // quantos aparecem (3 no pódio)
  var POLL = 20000;     // de quanto em quanto tempo o ranking se atualiza sozinho

  var box = null;       // o container do ranking
  var ctx = null;       // { userId, name(), result(), onRank(me) }
  var timer = null;
  var busy = false;
  var again = false;    // pediram outra atualização enquanto uma rodava
  var first = true;     // o pódio sobe só na primeira vez que o ranking aparece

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

  // o melhor de cada etapa que ficou guardado no banco (ou null); game: o
  // jogo (sem ele, o "Ligue os pontos")
  function mine(userId, game) {
    if (!db()) return Promise.resolve(null);
    return db().from(TABLE).select("picks").eq("game", game || GAME_PADRAO).eq("user_id", userId).maybeSingle()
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

  function pontosOf(row) { return (row.scores || {}).pontos || 0; }

  // o desempate (o menor ganha), se o jogo tem um: na Cruzadinha, o tempo
  function tieOf(row) {
    var v = ctx && ctx.tiebreak ? Number(ctx.tiebreak(row)) : 0;
    return isFinite(v) ? v : 0;
  }

  // As posições, com empate dividindo a posição ("1º, 1º, 3º"); no empate,
  // a ordem é a do nome. Só entra quem tem ponto.
  function positions(all) {
    var sorted = all.filter(function (r) { return pontosOf(r) > 0; }).sort(function (a, b) {
      return pontosOf(b) - pontosOf(a) || tieOf(a) - tieOf(b) ||
        shownName(a).localeCompare(shownName(b), "pt-BR");
    });
    var pos = 0;
    var prev = null;
    return sorted.map(function (row, i) {
      var v = pontosOf(row);
      var id = v + "|" + tieOf(row);
      if (id !== prev) { pos = i + 1; prev = id; }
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

  // o nome (com o "você") e, se o jogo tem, o detalhe embaixo (o tempo)
  function nameHTML(item) {
    var detail = ctx && ctx.detail ? ctx.detail(item.row) : "";
    return '<span class="rrank__name"><span class="rrank__line">' +
      '<span class="rrank__who">' + Format.esc(shownName(item.row)) + "</span>" +
      (isMine(item) ? '<span class="rrank__me">você</span>' : "") +
      "</span>" + (detail ? '<span class="rrank__detail">' + Format.esc(detail) + "</span>" : "") + "</span>";
  }

  // O pódio: os 3 primeiros, com o 1º no meio e mais alto. Na página eles
  // vêm em ordem (1º, 2º, 3º, pro leitor de tela); o CSS é que põe o 2º à
  // esquerda e o 3º à direita.
  function podiumHTML(list) {
    return '<ol class="rpodium" aria-label="Pódio">' +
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

  // com uma etapa só, o texto fala do jogo; com mais, de "uma etapa"
  function oneStage() { return !global.LigueEtapas || global.LigueEtapas.list.length < 2; }

  // os textos que mudam de um jogo para outro (o show() pode trocar)
  function text(name) {
    var t = ctx && ctx.texts;
    if (t && t[name]) return t[name];
    if (name === "join") return (oneStage() ? "Termine o jogo" : "Termine uma etapa") + " para entrar no ranking.";
    if (name === "nobody") return (oneStage() ? "Ninguém terminou o jogo ainda." : "Ninguém terminou uma etapa ainda.") + " Seja o primeiro!";
    if (name === "rule") return oneStage() ? "Vale o melhor resultado de cada um." : "Os pontos são a soma do melhor resultado de cada etapa.";
    return "";
  }

  // "Você está em 3º lugar, entre 8 jogadores."
  function youHTML(list) {
    var me = list.filter(isMine)[0];
    if (!me) return '<p class="granking__you">' + Format.esc(text("join")) + "</p>";
    if (list.length < 2) return "";
    var tie = list.filter(function (x) { return x.pos === me.pos; }).length > 1;
    return '<p class="granking__you">Você está em <strong>' + me.pos + "º lugar</strong>" +
      (tie ? ", com empate," : ",") + " entre " + nw(list.length + " jogadores") + ".</p>";
  }

  /* ============ a tela ============ */
  function headHTML(n) {
    return '<div class="granking__head">' +
      "<div>" +
        '<h2 class="granking__title">' + Icons.tile("trofeu", "amber", "itile--xs") + "Ranking da turma</h2>" +
        '<p class="granking__sub" data-rank-sub>' +
          (n == null ? "Carregando…" :
            n === 0 ? Format.esc(text("nobody")) :
            n === 1 ? "Por enquanto, só uma pessoa jogou até o fim. Quando a turma jogar, o pódio cresce."
            : "Entre " + nw(n + " jogadores") + ". " + Format.esc(text("rule"))) +
        "</p>" +
      "</div>" +
      '<button class="btn btn--ghost glass btn--sm fx" type="button" title="Atualizar o ranking" data-rank-refresh><span data-icon="recomecar"></span><span class="granking__btntext">Atualizar</span></button>' +
      "</div>";
  }

  // onde o aluno ficou, o pódio e, do 4º ao TOP, a lista (com a linha dele
  // no fim, se ele ficou mais pra baixo)
  function panelHTML(list, animate) {
    var rest = list.slice(3, TOP);
    var me = list.filter(isMine)[0];
    var extra = me && list.indexOf(me) >= TOP;
    var more = rest.length || extra;
    return '<div class="granking__panel' + (animate ? " is-anim" : "") + '" data-tone="violet">' +
      youHTML(list) +
      (list.length ? '<div class="granking__body' + (more ? "" : " is-solo") + '">' +
        podiumHTML(list) +
        (more ? '<ol class="rrank__list">' +
          rest.map(function (x, i) { return rowHTML(x, i); }).join("") +
          (extra ? '<li class="rrank__gap" aria-hidden="true">…</li>' + rowHTML(me, rest.length) : "") +
          "</ol>" : "") +
      "</div>" : "") +
      "</div>";
  }

  // Desenha o ranking. animate: o pódio sobe e as linhas entram (só na
  // primeira vez; a atualização sozinha não mexe). Se o foco estava no
  // botão Atualizar, ele volta pra lá.
  function render(state, animate) {
    var f = document.activeElement;
    var refocus = !!(f && box.contains(f) && f.hasAttribute("data-rank-refresh"));
    if (state.error) {
      box.innerHTML = headHTML(null) + '<p class="granking__msg">' + Format.esc(errorText(state.error)) + "</p>";
      box.querySelector("[data-rank-sub]").textContent = "";
    } else {
      var list = positions(state.rows);
      box.innerHTML = headHTML(list.length) + panelHTML(list, animate);
      if (ctx.onRank) {
        var me = list.filter(isMine)[0];
        ctx.onRank(me ? { pos: me.pos, total: list.length } : null);
      }
    }
    Icons.mount(box);
    var t = refocus && box.querySelector("[data-rank-refresh]");
    if (t) t.focus({ preventScroll: true });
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
            render({ rows: list }, first);
            first = false;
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
  // a cada leitura com { pos, total } ou null) } e, se o jogo não é o
  // "Ligue os pontos": game (a coluna game da tabela), texts ({ join, nobody,
  // rule }: os textos do ranking), detail(row) (o texto embaixo do nome) e
  // tiebreak(row) (o desempate entre pontos iguais: o menor ganha).
  // withSave: grava o resultado antes de ler.
  function show(container, c, withSave) {
    box = container;
    ctx = c;
    GAME = c.game || GAME_PADRAO;
    first = true;
    box.innerHTML = headHTML(null);
    Icons.mount(box);
    if (!box.getAttribute("data-bound")) {
      box.setAttribute("data-bound", "1");
      box.addEventListener("click", function (e) {
        if (e.target.closest("[data-rank-refresh]")) refresh(false);
      });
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
