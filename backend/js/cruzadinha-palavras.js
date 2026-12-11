(function (global) {
  "use strict";

  // A cruzadinha da aula das escolhas da Vanessa e da Karine: as 16
  // palavras que o professor passou, cada uma com a sua dica. Uma etapa só,
  // contra o relógio: quanto mais rápido, mais pontos (PONTOS, mais embaixo).
  //
  // Cada palavra:
  //   key   o nome no código (e no que fica guardado no navegador)
  //   word  a palavra, com acento (na grade ela entra sem acento e em
  //         maiúsculas: "Valorização" vira VALORIZACAO)
  //   clue  a dica que o aluno lê
  //
  // A GRADE diz onde cada palavra fica: [linha, coluna, "a" (deitada) ou "d"
  // (em pé)], contando do canto de cima, à esquerda, a partir de 0. Ela foi
  // montada pelo frontend/js/cruzadinha-grade.js, procurando a grade que
  // cabe melhor num celular em pé. Se você trocar uma palavra e a grade não
  // bater mais com a lista, o jogo monta outra sozinho (a partir da SEMENTE;
  // trocar a semente dá outra grade). Mudar só a dica não mexe na grade.

  var PALAVRAS = [
    { key: "patrimonio", word: "Patrimônio", clue: "Tudo o que é seu (bens, dinheiro e investimentos) menos o que você deve." },
    { key: "receita", word: "Receita", clue: "Todo o dinheiro que entra: salário, aluguel recebido, vendas, dividendos." },
    { key: "juros", word: "Juros", clue: "O “aluguel” do dinheiro: quem empresta recebe, quem pega emprestado paga." },
    { key: "dividendo", word: "Dividendo", clue: "A parte do lucro que a empresa divide com os sócios. A startup da Karine pagava 2% ao mês." },
    { key: "ativo", word: "Ativo", clue: "Aquilo que põe dinheiro no seu bolso, como um imóvel para alugar." },
    { key: "passivo", word: "Passivo", clue: "Aquilo que tira dinheiro do seu bolso, como o carro de passeio." },
    { key: "valorizacao", word: "Valorização", clue: "Quando um bem passa a valer mais: a startup da Karine foi de R$ 150 mil para R$ 300 mil." },
    { key: "desvalorizacao", word: "Desvalorização", clue: "Quando um bem perde valor com o tempo, como os celulares e o carro da Vanessa." },
    { key: "aluguel", word: "Aluguel", clue: "O valor que o inquilino paga todo mês ao dono do imóvel: R$ 850 no apartamento da Karine." },
    { key: "saldo", word: "Saldo", clue: "O que sobra na conta: tudo o que entrou menos tudo o que saiu." },
    { key: "gasto", word: "Gasto", clue: "Dinheiro que sai do bolso para pagar uma compra ou uma conta." },
    { key: "investimento", word: "Investimento", clue: "Pôr o dinheiro para trabalhar hoje, para ele render e crescer no futuro." },
    { key: "planejamento", word: "Planejamento", clue: "Decidir antes como usar o dinheiro: metas, prazos e prioridades." },
    { key: "empregado", word: "Empregado", clue: "Quem trabalha para uma empresa e recebe um salário todo mês." },
    { key: "dono", word: "Dono", clue: "Quem tem o próprio negócio, com pessoas e sistemas trabalhando para ele." },
    { key: "autonomo", word: "Autônomo", clue: "Quem trabalha por conta própria: se parar de trabalhar, o dinheiro para de entrar." }
  ];

  // 12 colunas × 18 linhas, 8 palavras deitadas e 8 em pé, 19 cruzamentos
  var GRADE = {
    patrimonio: [0, 0, "a"],
    receita: [15, 4, "a"],
    juros: [4, 0, "a"],
    dividendo: [3, 8, "d"],
    ativo: [2, 1, "a"],
    passivo: [8, 0, "d"],
    valorizacao: [13, 0, "a"],
    desvalorizacao: [4, 6, "d"],
    aluguel: [2, 1, "d"],
    saldo: [11, 2, "d"],
    gasto: [12, 9, "d"],
    investimento: [0, 4, "d"],
    planejamento: [8, 0, "a"],
    empregado: [0, 11, "d"],
    dono: [10, 8, "a"],
    autonomo: [17, 1, "a"]
  };
  var SEMENTE = 15;

  // Os pontos: quem termina ganha os pontos de terminar e mais porSegundo
  // para cada segundo que sobrou do limite. O tempo que conta é o do
  // relógio mais os segundos de castigo: cada palavra errada soma
  // erroSegundos e cada letra revelada (a dica) soma dicaSegundos. Quem
  // passa do limite fica só com os pontos de terminar (e o ranking desempata
  // pelo tempo).
  var PONTOS = {
    terminar: 1000,
    limite: 20 * 60,
    porSegundo: 5,
    erroSegundos: 10,
    dicaSegundos: 20
  };

  global.CruzaPalavras = {
    title: "Cruzadinha da aula",
    lesson: "Escolhas da Vanessa e da Karine",
    list: PALAVRAS,
    grade: GRADE,
    semente: SEMENTE,
    PONTOS: PONTOS
  };
})(window);
