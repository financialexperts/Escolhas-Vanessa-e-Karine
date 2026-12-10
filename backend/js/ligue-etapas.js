(function (global) {
  "use strict";

  // As etapas do jogo "Ligue os pontos": uma por aula. Em cada etapa, o aluno
  // liga cada item (com a foto) ao conceito certo. Vários itens podem ir para
  // o mesmo conceito.
  //
  // Cada etapa:
  //   key      o nome no código (e no que fica guardado no navegador)
  //   short    o nome curto, nas etapas do alto
  //   title    a pergunta da etapa
  //   lesson   a aula de onde vem o tema
  //   icon     o desenho do quadrinho (os nomes estão em frontend/js/icons.js)
  //   tone     a cor do quadrinho: green, violet, blue, pink ou amber
  //   lead     a frase embaixo do título
  //   concepts os conceitos (a coluna da direita): key, name, text (o que
  //            ele quer dizer), icon e tone (a cor do cartão e das linhas
  //            ligadas a ele)
  //   items    os itens (a coluna da esquerda, embaralhada a cada partida):
  //            key, name, img (em frontend/img/ligue/), concept (a key do
  //            conceito certo), why (aparece quando o aluno acerta e no
  //            resumo da etapa) e hint (aparece quando ele erra)
  //
  // Os créditos das fotos ficam em frontend/img/ligue/CREDITOS.md.

  var IMG = "frontend/img/ligue/";

  var LIST = [
    {
      key: "ativos",
      short: "Ativos",
      title: "Ativo ou passivo?",
      lesson: "Escolhas da Vanessa e da Karine",
      icon: "balanca",
      tone: "violet",
      lead: "Ligue cada coisa ao que ela faz com o seu dinheiro: põe no seu bolso ou tira dele?",
      concepts: [
        { key: "ativo", name: "Ativo", text: "Põe dinheiro no seu bolso.", icon: "grafico", tone: "green" },
        { key: "passivo", name: "Passivo", text: "Tira dinheiro do seu bolso.", icon: "queda", tone: "pink" }
      ],
      items: [
        {
          key: "carro-app", name: "Carro para trabalhar com aplicativo", concept: "ativo",
          why: "Cada corrida põe dinheiro no seu bolso: o carro trabalha junto com você.",
          hint: "Esse carro faz corridas e recebe por elas. Ele põe ou tira dinheiro do seu bolso?"
        },
        {
          key: "carro-passeio", name: "Carro só para passear", concept: "passivo",
          why: "IPVA, seguro, gasolina e manutenção todo mês, e ele ainda perde valor com o tempo.",
          hint: "Ele não traz dinheiro nenhum. Pense nos gastos que ele dá todo mês."
        },
        {
          key: "apto-alugado", name: "Apartamento alugado para outra pessoa", concept: "ativo",
          why: "O aluguel cai na sua conta todo mês, como fez a Karine.",
          hint: "Quem mora lá paga um aluguel para você todo mês."
        },
        {
          key: "celular-novo", name: "Celular novo a cada 2 anos", concept: "passivo",
          why: "A cada troca, ele perde boa parte do valor. Em 40 anos, a Vanessa perdeu R$ 36.000 assim.",
          hint: "Quanto vale um celular de 2 anos atrás? Ele ganha ou perde valor?"
        },
        {
          key: "costura", name: "Máquina de costura para fazer roupas sob encomenda", concept: "ativo",
          why: "Cada encomenda vira dinheiro: a máquina se paga e continua trazendo renda.",
          hint: "Com ela, você vende roupas. Isso põe ou tira dinheiro do seu bolso?"
        },
        {
          key: "tv", name: "TV de última geração", concept: "passivo",
          why: "Perde valor assim que sai da loja e não traz renda nenhuma. A Vanessa trocava de TV a cada 4 anos.",
          hint: "Ela traz algum dinheiro? E quanto vai valer daqui a 4 anos?"
        }
      ]
    },

    {
      key: "fluxo",
      short: "Fluxo de caixa",
      title: "Entra ou sai?",
      lesson: "Meu Fluxo de Caixa",
      icon: "fluxo",
      tone: "blue",
      lead: "No fluxo de caixa, o que entra é receita e o que sai é gasto. E tem gasto que vem igual todo mês e gasto que muda.",
      concepts: [
        { key: "receita", name: "Receita", text: "O dinheiro que entra.", icon: "entrada", tone: "green" },
        { key: "fixo", name: "Gasto fixo", text: "Todo mês, o mesmo valor.", icon: "calendario", tone: "blue" },
        { key: "variavel", name: "Gasto variável", text: "Muda de mês para mês.", icon: "onda", tone: "amber" }
      ],
      items: [
        {
          key: "jovem-aprendiz", name: "Salário do Jovem Aprendiz", concept: "receita",
          why: "É dinheiro que entra todo mês pelo seu trabalho.",
          hint: "Esse dinheiro entra ou sai da sua conta?"
        },
        {
          key: "brigadeiro", name: "Venda de brigadeiros na escola", concept: "receita",
          why: "Cada brigadeiro vendido é dinheiro entrando: é uma renda extra.",
          hint: "Quando você vende, o dinheiro entra ou sai?"
        },
        {
          key: "internet", name: "Internet de casa", concept: "fixo",
          why: "A conta chega todo mês com o mesmo valor: é um gasto fixo.",
          hint: "Ela muda de valor todo mês ou vem sempre igual?"
        },
        {
          key: "curso-ingles", name: "Mensalidade do curso de inglês", concept: "fixo",
          why: "A mensalidade é combinada: todo mês, o mesmo valor.",
          hint: "Uma mensalidade muda de um mês para o outro?"
        },
        {
          key: "lanche", name: "Lanche com os amigos", concept: "variavel",
          why: "Tem mês com mais saídas e mês com menos: o valor muda.",
          hint: "Você gasta sempre o mesmo com lanche, todo mês?"
        },
        {
          key: "roupa", name: "Roupa nova no shopping", concept: "variavel",
          why: "Não acontece todo mês, nem com o mesmo valor: é um gasto variável.",
          hint: "Esse gasto acontece todo mês, sempre igual?"
        }
      ]
    },

    {
      key: "caixas",
      short: "Caixas",
      title: "Qual é a caixa?",
      lesson: "Teoria das caixas",
      icon: "caixa",
      tone: "amber",
      lead: "Cada meta vai numa das 3 caixas, pelo tempo que falta até ela.",
      concepts: [
        { key: "curto", name: "Curto prazo", text: "Até 12 meses.", icon: "caixa", tone: "blue" },
        { key: "medio", name: "Médio prazo", text: "De 1 a 5 anos.", icon: "caixa", tone: "amber" },
        { key: "longo", name: "Longo prazo", text: "Mais de 5 anos.", icon: "caixa", tone: "green" }
      ],
      items: [
        {
          key: "fone", name: "Fone de ouvido novo, daqui a 4 meses", concept: "curto",
          why: "4 meses cabem dentro de 1 ano: caixa do curto prazo.",
          hint: "4 meses é menos ou mais que 12 meses?"
        },
        {
          key: "formatura", name: "Festa de formatura, no fim do ano", concept: "curto",
          why: "Acontece em menos de 12 meses: curto prazo.",
          hint: "Quantos meses faltam até o fim do ano?"
        },
        {
          key: "primeiro-carro", name: "Primeiro carro, daqui a 3 anos", concept: "medio",
          why: "3 anos ficam entre 1 e 5 anos: médio prazo.",
          hint: "3 anos é mais que 1 ano e menos que 5."
        },
        {
          key: "intercambio", name: "Intercâmbio, daqui a 2 anos", concept: "medio",
          why: "2 anos: caixa do médio prazo.",
          hint: "2 anos passam de 12 meses, mas não chegam a 5 anos."
        },
        {
          key: "casa", name: "Casa própria, daqui a 15 anos", concept: "longo",
          why: "Mais de 5 anos: longo prazo. Aqui os juros compostos ajudam muito.",
          hint: "15 anos é bem mais que 5 anos."
        },
        {
          key: "aposentadoria", name: "Aposentadoria tranquila, aos 65 anos", concept: "longo",
          why: "É a meta mais longa de todas: longo prazo.",
          hint: "Quantos anos faltam até os seus 65?"
        }
      ]
    },

    {
      key: "economia",
      short: "3 passos",
      title: "Onde dá para economizar?",
      lesson: "Milionário em 3 passos",
      icon: "moedas",
      tone: "green",
      lead: "Os 3 passos para economizar: trocar a marca, diminuir um hábito e cancelar um gasto. Qual passo serve para cada caso?",
      concepts: [
        { key: "marca", name: "Trocar a marca", text: "O mesmo produto, mais barato.", icon: "trocar", tone: "violet" },
        { key: "habito", name: "Diminuir o hábito", text: "Fazer menos vezes por mês.", icon: "diminuir", tone: "amber" },
        { key: "cancelar", name: "Cancelar o gasto", text: "Pagar por algo que nem usa.", icon: "cancelar", tone: "pink" }
      ],
      items: [
        {
          key: "refrigerante", name: "Refrigerante de marca famosa", concept: "marca",
          why: "Uma marca mais barata mata a sede do mesmo jeito, e a diferença vira investimento.",
          hint: "Dá para continuar tomando, só pagando menos?"
        },
        {
          key: "mercado", name: "Shampoo de marca cara", concept: "marca",
          why: "A marca do mercado limpa igual e custa bem menos.",
          hint: "Você não precisa parar de usar: só pagar menos por ele."
        },
        {
          key: "delivery", name: "Pedir delivery 5 vezes por semana", concept: "habito",
          why: "Não precisa parar: pedindo 1 vez por semana, a economia já é grande.",
          hint: "O problema aqui é quantas vezes isso acontece."
        },
        {
          key: "cafe", name: "Café na cafeteria todo dia", concept: "habito",
          why: "Fazer em casa na maioria dos dias e tomar fora só de vez em quando.",
          hint: "É um hábito de todo dia. Dá para fazer menos vezes?"
        },
        {
          key: "streaming", name: "Streaming que você nem assiste", concept: "cancelar",
          why: "Se ninguém assiste, é dinheiro saindo todo mês à toa: cancela!",
          hint: "Você nem usa. Precisa continuar pagando?"
        },
        {
          key: "academia", name: "Academia que você não vai há meses", concept: "cancelar",
          why: "Pagar e não ir é o gasto mais fácil de cortar: cancela e investe a mensalidade.",
          hint: "Faz meses que você não vai. Vale continuar pagando?"
        }
      ]
    },

    {
      key: "renda",
      short: "Renda",
      title: "De onde vem a renda?",
      lesson: "Simulador de Renda da Laura",
      icon: "maleta",
      tone: "blue",
      lead: "Como a Laura, você pode ganhar dinheiro trabalhando, investindo ou com um negócio seu.",
      concepts: [
        { key: "salario", name: "Salário", text: "Horas de trabalho por um valor fixo.", icon: "maleta", tone: "blue" },
        { key: "investimento", name: "Investimento", text: "O seu dinheiro trabalha por você.", icon: "grafico", tone: "green" },
        { key: "negocio", name: "Negócio próprio", text: "Você vende, cuida de tudo e corre o risco.", icon: "loja", tone: "amber" }
      ],
      items: [
        {
          key: "empresa", name: "Trabalhar 8 horas por dia numa empresa", concept: "salario",
          why: "Você troca o seu tempo por um salário fixo no fim do mês.",
          hint: "Aqui quem trabalha é você, para uma empresa que não é sua."
        },
        {
          key: "caixa-mercado", name: "Ser caixa de supermercado", concept: "salario",
          why: "É um emprego com carteira assinada: salário fixo todo mês.",
          hint: "O supermercado é seu? Quem paga você no fim do mês?"
        },
        {
          key: "rende-pouco", name: "Dinheiro rendendo 0,4% ao mês, com baixo risco", concept: "investimento",
          why: "O dinheiro rende sozinho, sem você trabalhar: é investimento.",
          hint: "Quem está trabalhando aqui é o seu dinheiro."
        },
        {
          key: "rende-mais", name: "Dinheiro rendendo 1,5% ao mês, com risco médio", concept: "investimento",
          why: "Rende mais e pode oscilar, mas continua sendo o dinheiro trabalhando por você.",
          hint: "Você não faz nada: é o dinheiro que rende."
        },
        {
          key: "bolos", name: "Abrir uma loja de bolos", concept: "negocio",
          why: "A loja é sua: você paga a reforma e os equipamentos, vende e corre o risco.",
          hint: "A loja é de quem?"
        },
        {
          key: "loja-online", name: "Vender roupas pelo Instagram", concept: "negocio",
          why: "Você compra, divulga, vende e entrega: é um negócio seu.",
          hint: "Você tem chefe aqui?"
        }
      ]
    },

    {
      key: "investimentos",
      short: "Investimentos",
      title: "Renda fixa, variável ou cilada?",
      lesson: "Carteira de Investimentos",
      icon: "zigue",
      tone: "violet",
      lead: "Na renda fixa, o jeito de render é combinado antes; na variável, o valor sobe e desce. E tem coisa que nem é investimento.",
      concepts: [
        { key: "fixa", name: "Renda fixa", text: "O rendimento é combinado antes.", icon: "cadeado", tone: "blue" },
        { key: "variavel", name: "Renda variável", text: "O valor sobe e desce todo dia.", icon: "zigue", tone: "violet" },
        { key: "cilada", name: "Cilada", text: "Promete muito e rápido: é aposta ou golpe.", icon: "alerta", tone: "pink" }
      ],
      items: [
        {
          key: "tesouro", name: "Tesouro Selic", concept: "fixa",
          why: "Você empresta para o governo com o rendimento combinado: renda fixa, e das mais seguras.",
          hint: "No Tesouro, o jeito de render é combinado na hora em que você investe."
        },
        {
          key: "cdb", name: "CDB do banco", concept: "fixa",
          why: "Você empresta para o banco e já sabe como vai render: renda fixa.",
          hint: "No CDB, você já sabe como o dinheiro vai render."
        },
        {
          key: "acoes", name: "Ações na bolsa de valores", concept: "variavel",
          why: "Você vira sócio da empresa, e o preço da ação sobe e desce todo dia.",
          hint: "O preço de uma ação fica parado ou muda todo dia?"
        },
        {
          key: "bitcoin", name: "Bitcoin e outras criptomoedas", concept: "variavel",
          why: "O preço pode subir ou cair muito em pouco tempo: renda variável, e de alto risco.",
          hint: "O preço do bitcoin é combinado antes?"
        },
        {
          key: "bet", name: "Site de apostas (bet)", concept: "cilada",
          why: "Aposta não é investimento: no fim das contas, quem ganha é a casa.",
          hint: "Isso é investir ou apostar?"
        },
        {
          key: "piramide", name: "Esquema que promete 20% ao mês", concept: "cilada",
          why: "Nenhum investimento sério rende 20% ao mês sem risco: é golpe, como as pirâmides.",
          hint: "Desconfie: 20% ao mês é muito mais do que qualquer investimento sério paga."
        }
      ]
    },

    {
      key: "juros",
      short: "Juros",
      title: "Juros a favor ou contra?",
      lesson: "Simulador de Aposentadoria",
      icon: "relogio",
      tone: "green",
      lead: "Juros compostos são juros sobre juros: fazem o dinheiro crescer quando você investe, e a dívida crescer quando você deve.",
      concepts: [
        { key: "favor", name: "A seu favor", text: "Os juros fazem o seu dinheiro crescer.", icon: "grafico", tone: "green" },
        { key: "contra", name: "Contra você", text: "Você paga juros sobre juros.", icon: "queda", tone: "pink" }
      ],
      items: [
        {
          key: "rotativo", name: "Pagar só o mínimo do cartão de crédito", concept: "contra",
          why: "O resto vai para o rotativo, um dos juros mais caros que existem: a dívida cresce rápido.",
          hint: "Quem paga os juros aqui: você ou o banco?"
        },
        {
          key: "cheque-especial", name: "Usar o cheque especial", concept: "contra",
          why: "É um empréstimo automático, com juros altíssimos todo mês.",
          hint: "Você está usando o dinheiro do banco. Quem paga os juros?"
        },
        {
          key: "crediario", name: "Comprar no crediário em 18 vezes", concept: "contra",
          why: "Com os juros, você paga bem mais do que o preço à vista.",
          hint: "Parcelar com juros faz você pagar mais ou menos?"
        },
        {
          key: "aposentadoria-invest", name: "Investir um pouco todo mês até os 65 anos", concept: "favor",
          why: "Com o tempo, os juros sobre juros trabalham por você: é assim que se chega à aposentadoria.",
          hint: "Aqui o dinheiro é seu e está rendendo."
        },
        {
          key: "reserva", name: "Reserva de emergência rendendo", concept: "favor",
          why: "Enquanto fica guardada, ela rende juros para você.",
          hint: "A reserva está guardada e rendendo. Quem ganha os juros?"
        },
        {
          key: "a-vista", name: "Juntar antes e comprar à vista", concept: "favor",
          why: "Enquanto você junta, o dinheiro rende; e, à vista, ainda dá para pedir desconto.",
          hint: "Juntando antes, você paga juros ou recebe juros?"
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
