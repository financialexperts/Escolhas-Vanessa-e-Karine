(function (global) {
  "use strict";

  // O jogo "Ligue os pontos", da aula das escolhas da Vanessa e da Karine:
  // a atividade de ligar cada item (com a foto) a ativo ou passivo. São 6
  // itens de cada lado, para ninguém acertar no chute.
  //
  // Hoje o jogo tem uma etapa só (e aí a faixa de etapas do alto nem
  // aparece). Para criar outra, é só acrescentar um objeto na LIST, no mesmo
  // formato. As
  // regras dos pontos ficam no PONTOS, mais embaixo. Cada etapa:
  //   key      o nome no código (e no que fica guardado no navegador)
  //   short    o nome curto, na faixa de etapas do alto
  //   title    a pergunta da etapa
  //   lesson   a aula de onde vem o tema
  //   icon     o desenho do quadrinho (os nomes estão em frontend/js/icons.js)
  //   tone     a cor do quadrinho: green, violet, blue ou amber (o vermelho
  //            fica só para o erro: nada de pink nos conceitos)
  //   lead     a frase embaixo do título
  //   concepts os conceitos (a coluna da direita): key, name, text (o que
  //            ele quer dizer), icon e tone (a cor do cartão e das linhas
  //            ligadas a ele). Com img, o cartão mostra a foto no lugar
  //            do ícone (como os retratos da Vanessa e da Karine)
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
        { key: "passivo", name: "Passivo", text: "Tira dinheiro do seu bolso.", icon: "queda", tone: "blue" }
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
        },
        {
          key: "moto-entregas", name: "Moto para fazer entregas", concept: "ativo",
          why: "Cada entrega feita com a moto é dinheiro que entra: ela é ferramenta de trabalho e gera renda.",
          hint: "Com essa moto, a pessoa faz entregas e recebe por cada uma. Põe ou tira dinheiro do bolso?"
        },
        {
          key: "maquina-costura", name: "Máquina de costura para vender roupas", concept: "ativo",
          why: "Com ela, a costureira faz roupas e consertos para vender: a máquina trabalha para trazer dinheiro.",
          hint: "As roupas feitas nessa máquina são vendidas. Isso põe ou tira dinheiro do bolso?"
        },
        {
          key: "carro-passeio", name: "Carro só para passear", concept: "passivo",
          why: "Sem trabalhar com ele, o carro só gasta: combustível, seguro, IPVA e manutenção. E perde valor todo ano: o carro dos sonhos da Vanessa perdia 45% em 6 anos.",
          hint: "Compare com o carro de trabalho: este aqui traz algum dinheiro? E a gasolina, o seguro e o IPVA?"
        },
        {
          key: "tv-sala", name: "TV grande para a sala", concept: "passivo",
          why: "Ela é ótima para ver séries, mas perde valor rápido e não traz renda. A TV de 60 polegadas da Vanessa perdia metade do valor em 4 anos.",
          hint: "Uma TV usada vale o mesmo que uma nova? E ela põe dinheiro no seu bolso?"
        },
        {
          key: "videogame", name: "Videogame para jogar em casa", concept: "passivo",
          why: "É diversão, e diversão também é importante, mas ele perde valor e os jogos custam dinheiro: não traz renda.",
          hint: "Jogar em casa é diversão. Isso põe ou tira dinheiro do seu bolso?"
        }
      ]
    }
  ];

  LIST.forEach(function (stage) {
    stage.items.forEach(function (item) {
      item.img = IMG + stage.key + "-" + item.key + ".jpg";
    });
  });

  // Os pontos (no ranking, vale o melhor resultado de cada aluno; com mais
  // de uma etapa, a soma do melhor de cada uma):
  //   acerto          cada ligação certa
  //   sequencia       a mais por acerto seguido, sem erro no meio: o 2º
  //                   acerto seguido vale +20, o 3º +40, o 4º +60...
  //   sequenciaMax    até onde vai esse bônus em cada acerto
  //   erro            o que cada ligação errada tira (o placar não fica
  //                   abaixo de zero)
  //   segundosPorItem o tempo de folga da etapa: 8 segundos por item
  //   porSegundo      cada segundo que sobra da folga, no fim, vale isso
  var PONTOS = {
    acerto: 100,
    sequencia: 20,
    sequenciaMax: 100,
    erro: 40,
    segundosPorItem: 8,
    porSegundo: 5
  };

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
    PONTOS: PONTOS
  };
})(window);
