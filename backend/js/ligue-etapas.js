(function (global) {
  "use strict";

  // A atividade do jogo "Ligue os pontos": ativo ou passivo. O aluno liga
  // cada item (com a foto) ao conceito certo. Vários itens podem ir para o
  // mesmo conceito.
  //
  // O jogo aceita mais de uma etapa: para criar outra, é só acrescentar um
  // objeto na LIST, no mesmo formato (com uma etapa só, a faixa de etapas do
  // alto nem aparece). Cada etapa:
  //   key      o nome no código (e no que fica guardado no navegador)
  //   short    o nome curto, na faixa de etapas do alto
  //   title    a pergunta da etapa
  //   lesson   a aula de onde vem o tema
  //   icon     o desenho do quadrinho (os nomes estão em frontend/js/icons.js)
  //   tone     a cor do quadrinho: green, violet, blue, pink ou amber
  //   lead     a frase embaixo do título
  //   concepts os conceitos (a coluna da direita): key, name, text (o que
  //            ele quer dizer), icon e tone (a cor do cartão e das linhas
  //            ligadas a ele)
  //   items    os itens (a coluna da esquerda, embaralhada a cada partida):
  //            key, name, concept (a key do conceito certo), why (aparece
  //            quando o aluno acerta e no resumo da etapa) e hint (aparece
  //            quando ele erra). A foto é frontend/img/ligue/<etapa>-<item>.jpg
  //
  // Os créditos das fotos ficam em backend/js/ligue-creditos.js (e em
  // frontend/img/ligue/CREDITOS.md).

  var IMG = "frontend/img/ligue/";

  var LIST = [
    {
      key: "ativos",
      short: "Ativo ou passivo",
      title: "Ativo ou passivo?",
      lesson: "Escolhas da Vanessa e da Karine",
      icon: "balanca",
      tone: "violet",
      lead: "Ligue cada item ao que ele faz com o seu dinheiro: põe no seu bolso (ativo) ou tira dele (passivo)?",
      concepts: [
        { key: "ativo", name: "Ativo", text: "Põe dinheiro no seu bolso.", icon: "grafico", tone: "green" },
        { key: "passivo", name: "Passivo", text: "Tira dinheiro do seu bolso.", icon: "queda", tone: "pink" }
      ],
      items: [
        {
          key: "imovel-alugar", name: "Imóvel para alugar", concept: "ativo",
          why: "O aluguel cai na sua conta todo mês. A Karine comprou um apartamento para alugar e recebia R$ 850 por mês.",
          hint: "Alguém mora lá e paga um aluguel para você todo mês. Isso põe ou tira dinheiro do seu bolso?"
        },
        {
          key: "acoes", name: "Ações", concept: "ativo",
          why: "Quem tem ações é sócio da empresa: recebe uma parte do lucro (os dividendos) e as ações podem valorizar.",
          hint: "Com ações, você é dono de um pedacinho de uma empresa. E quando a empresa tem lucro?"
        },
        {
          key: "carro-trabalho", name: "Carro para trabalhar", concept: "ativo",
          why: "Usado no trabalho, como nas corridas de aplicativo, o carro gera renda: ele põe dinheiro no seu bolso.",
          hint: "Esse carro é usado para ganhar dinheiro. Ele põe ou tira dinheiro do seu bolso?"
        },
        {
          key: "computador-empresa", name: "Computador para a empresa", concept: "ativo",
          why: "Na empresa, o computador é ferramenta de trabalho: com ele se vende, se atende cliente e se ganha dinheiro.",
          hint: "Ele é usado para a empresa trabalhar e vender. Isso põe ou tira dinheiro do bolso?"
        },
        {
          key: "imovel-morar", name: "Imóvel para morar", concept: "passivo",
          why: "Ninguém paga aluguel para você, e ainda tem IPTU, condomínio e manutenção. O apartamento da Vanessa não rendeu nada.",
          hint: "Quem mora nele é você: ninguém te paga aluguel. E as contas da casa, quem paga?"
        },
        {
          key: "celular-pessoal", name: "Celular para uso pessoal", concept: "passivo",
          why: "Ele perde valor a cada ano e não traz renda. A Vanessa sempre trocava pelo mais novo e perdia 40% do valor em cada troca.",
          hint: "Quanto vale um celular de 2 anos atrás? E ele traz algum dinheiro para você?"
        },
        {
          key: "eletrodomesticos", name: "Eletrodomésticos da casa", concept: "passivo",
          why: "Geladeira, fogão e máquina de lavar são úteis, mas perdem valor, gastam energia e não trazem renda nenhuma.",
          hint: "Eles são importantes em casa, mas trazem dinheiro para você? Pense na conta de luz."
        }
      ]
    }
  ];

  LIST.forEach(function (stage) {
    stage.items.forEach(function (item) {
      item.img = IMG + stage.key + "-" + item.key + ".jpg";
    });
  });

  // Estrelas da etapa pelos erros: sem erro, 3; até 2 erros, 2; mais, 1.
  var STARS = [
    { stars: 3, maxErrors: 0 },
    { stars: 2, maxErrors: 2 },
    { stars: 1, maxErrors: Infinity }
  ];

  function starsFor(errors) {
    for (var i = 0; i < STARS.length; i++) {
      if (errors <= STARS[i].maxErrors) return STARS[i].stars;
    }
    return 1;
  }

  // confere os dados: todo item aponta para um conceito da etapa
  LIST.forEach(function (stage) {
    var keys = stage.concepts.map(function (c) { return c.key; });
    stage.items.forEach(function (item) {
      if (keys.indexOf(item.concept) === -1 && global.console) {
        global.console.warn("Ligue os pontos: o item " + item.key + " aponta para um conceito que não existe (" + item.concept + ").");
      }
    });
  });

  global.LigueEtapas = {
    list: LIST,
    byKey: function (key) {
      for (var i = 0; i < LIST.length; i++) if (LIST[i].key === key) return LIST[i];
      return null;
    },
    maxStars: 3,
    starsFor: starsFor,
    STARS: STARS
  };
})(window);
