(function (global) {
  "use strict";

  // As etapas do jogo "Ligue os pontos", todas da aula das escolhas da
  // Vanessa e da Karine. A primeira é a atividade de ligar ativo e passivo;
  // as outras trazem os outros conceitos da história (o valor das coisas no
  // tempo, quem escolheu o quê e os tipos de renda). Em cada etapa, o aluno
  // liga cada item (com a foto) ao conceito certo. Vários itens podem ir
  // para o mesmo conceito.
  //
  // Para criar outra etapa, é só acrescentar um objeto na LIST, no mesmo
  // formato (com uma etapa só, a faixa de etapas do alto nem aparece). As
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
        }
      ]
    },

    {
      key: "valor",
      short: "Valor no tempo",
      title: "Valoriza ou desvaloriza?",
      lesson: "Escolhas da Vanessa e da Karine",
      icon: "relogio",
      tone: "amber",
      lead: "Com o passar dos anos, o que acontece com o valor de cada coisa que a Vanessa e a Karine compraram?",
      concepts: [
        { key: "desvaloriza", name: "Desvaloriza", text: "Vale menos a cada ano.", icon: "queda", tone: "amber" },
        { key: "mantem", name: "Mantém o valor", text: "Anos depois, vale o mesmo.", icon: "cadeado", tone: "blue" },
        { key: "valoriza", name: "Valoriza", text: "Passa a valer mais.", icon: "grafico", tone: "green" }
      ],
      items: [
        {
          key: "celular-novo", name: "Celular de última geração", concept: "desvaloriza",
          why: "Em 2 anos, o celular de R$ 4.500 da Vanessa perdia 40% do valor: R$ 1.800 a cada troca.",
          hint: "Quanto vale um celular de 2 anos atrás, comparado a um novo?"
        },
        {
          key: "tv-60", name: "TV de 60 polegadas", concept: "desvaloriza",
          why: "A TV de R$ 3.800 da Vanessa perdia metade do valor em 4 anos: R$ 1.900 a cada troca.",
          hint: "Uma TV usada vale o mesmo que uma nova?"
        },
        {
          key: "carro-sonhos", name: "O carro dos sonhos", concept: "desvaloriza",
          why: "O carro de R$ 120.000 da Vanessa perdia 45% do valor em 6 anos: R$ 54.000 a cada troca.",
          hint: "O carro zero vira usado assim que sai da loja. E o preço dele?"
        },
        {
          key: "apto-alugado", name: "Apartamento alugado da Karine", concept: "mantem",
          why: "Anos depois, o apartamento de R$ 120.000 da Karine continuava valendo R$ 120.000. E ainda rendeu aluguel todo mês.",
          hint: "Na história, o apartamento perdeu valor como o carro?"
        },
        {
          key: "apto-reformado", name: "Apartamento reformado da Vanessa", concept: "mantem",
          why: "A Vanessa gastou R$ 300.000 com o apartamento e a reforma, e no fim ele valia os mesmos R$ 300.000. Não perdeu valor, mas também não rendeu nada.",
          hint: "Compare o quanto ela gastou com o quanto o apartamento valia no fim da história."
        },
        {
          key: "startup", name: "A parte da Karine na startup", concept: "valoriza",
          why: "A Karine pôs R$ 150.000 na startup, e a parte dela passou a valer R$ 300.000: dobrou de valor.",
          hint: "A startup cresceu. O que acontece com a parte da Karine nela?"
        }
      ]
    },

    {
      key: "quem",
      short: "Quem escolheu?",
      title: "Vanessa ou Karine?",
      lesson: "Escolhas da Vanessa e da Karine",
      icon: "trocar",
      tone: "blue",
      lead: "Cada escolha da história é de uma delas: quem pensou só no agora e quem pensou no futuro?",
      concepts: [
        { key: "vanessa", name: "Vanessa", text: "Quer aproveitar o agora.", icon: "celular", tone: "violet", img: "frontend/img/vanessa.png" },
        { key: "karine", name: "Karine", text: "Pensa no futuro.", icon: "cofrinho", tone: "blue", img: "frontend/img/karine.png" }
      ],
      items: [
        {
          key: "celular-novo", name: "Sempre o celular mais novo", concept: "vanessa",
          why: "A Vanessa quer estar sempre com a última versão de tudo: trocava de celular a cada 2 anos.",
          hint: "Quem vive com o celular na mão, postando tudo no Instagram?"
        },
        {
          key: "celular-simples", name: "Um celular simples, só o básico", concept: "karine",
          why: "A Karine usa só as funções básicas e fica 5 anos com cada aparelho.",
          hint: "Quem não liga de ter o celular mais moderno?"
        },
        {
          key: "tv-60", name: "A TV maior e mais moderna", concept: "vanessa",
          why: "A Vanessa adora séries e faz questão de uma TV de 60 polegadas, com a melhor tecnologia.",
          hint: "Quem passa horas vendo séries?"
        },
        {
          key: "tv-32", name: "Uma TV de 32 polegadas, que usa pouco", concept: "karine",
          why: "A Karine quase não vê TV: uma de 32 polegadas basta, e ela só troca a cada 8 anos.",
          hint: "Quem não se importa em ter uma TV grande?"
        },
        {
          key: "carro-sonhos", name: "O carro dos sonhos", concept: "vanessa",
          why: "Quando juntou R$ 120.000, a Vanessa usou tudo para comprar o carro que sempre quis.",
          hint: "Quem usou os R$ 120.000 para realizar um sonho de consumo?"
        },
        {
          key: "apto-alugar", name: "Um apartamento para alugar", concept: "karine",
          why: "Com os mesmos R$ 120.000, a Karine comprou um apartamento e passou a receber R$ 850 de aluguel por mês.",
          hint: "Quem usou os R$ 120.000 para ter uma renda todo mês?"
        },
        {
          key: "apto-reformar", name: "Comprar e reformar um apartamento", concept: "vanessa",
          why: "Com a herança de R$ 300.000, a Vanessa comprou um apartamento e gastou R$ 50.000 com móveis e reforma.",
          hint: "Quem usou a herança num apartamento para morar?"
        },
        {
          key: "startup-banco", name: "Investir numa startup e no banco", concept: "karine",
          why: "A Karine dividiu a herança: metade numa startup, que paga dividendos, e metade numa aplicação no banco.",
          hint: "Quem fez a herança render todo mês?"
        }
      ]
    },

    {
      key: "renda",
      short: "Tipos de renda",
      title: "De onde vem a renda?",
      lesson: "Escolhas da Vanessa e da Karine",
      icon: "moedas",
      tone: "green",
      lead: "A Karine fez o dinheiro trabalhar por ela. Ligue cada investimento ao tipo de renda que ele paga.",
      concepts: [
        { key: "aluguel", name: "Aluguel", text: "Alguém paga para usar o seu imóvel.", icon: "predio", tone: "blue" },
        { key: "dividendos", name: "Dividendos", text: "Uma parte do lucro da empresa.", icon: "grafico", tone: "green" },
        { key: "juros", name: "Juros", text: "O banco paga para usar o seu dinheiro.", icon: "cofrinho", tone: "amber" }
      ],
      items: [
        {
          key: "apto-alugado", name: "Apartamento alugado", concept: "aluguel",
          why: "O apartamento da Karine rendia R$ 850 de aluguel todo mês.",
          hint: "Quem mora no apartamento paga o quê, todo mês, para a dona?"
        },
        {
          key: "sala-comercial", name: "Sala comercial alugada para uma loja", concept: "aluguel",
          why: "A loja paga todo mês para usar a sala: é o aluguel de quem é o dono.",
          hint: "A loja não é dona da sala. Como ela paga para usar o espaço?"
        },
        {
          key: "startup", name: "Ações de uma startup", concept: "dividendos",
          why: "A startup da Karine pagava 2% ao mês em dividendos: R$ 3.000 por mês sobre os R$ 150.000.",
          hint: "Quando a empresa tem lucro, quem tem ações recebe uma parte dele. Como se chama?"
        },
        {
          key: "acoes-bolsa", name: "Ações de uma empresa na bolsa", concept: "dividendos",
          why: "Quem tem ações é sócio da empresa e recebe uma parte do lucro: os dividendos.",
          hint: "Ações são pedacinhos de uma empresa. O que a empresa divide com os donos?"
        },
        {
          key: "aplicacao-banco", name: "Aplicação no banco", concept: "juros",
          why: "A aplicação de risco médio da Karine rendia 0,7% de juros ao mês: R$ 1.050 sobre os R$ 150.000.",
          hint: "O banco usa o seu dinheiro e paga por isso. Como se chama esse pagamento?"
        },
        {
          key: "poupanca", name: "Dinheiro na poupança", concept: "juros",
          why: "Na poupança, o banco usa o seu dinheiro e paga juros todo mês por isso.",
          hint: "A poupança é dinheiro guardado no banco. O que o banco paga por ele?"
        }
      ]
    }
  ];

  LIST.forEach(function (stage) {
    stage.items.forEach(function (item) {
      item.img = IMG + stage.key + "-" + item.key + ".jpg";
    });
  });

  // Os pontos de cada etapa (o ranking soma o melhor resultado do aluno em
  // cada etapa):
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
