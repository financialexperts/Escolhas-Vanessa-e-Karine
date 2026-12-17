# Equilibrista de Escolhas – Vanessa e Karine

Uma atividade e dois jogos, com um login na frente:

- **Vanessa e Karine** (`index.html`): o exercício em que o próprio aluno faz os cálculos da planilha "Escolhas Karine e Vanessa - PROFESSOR". São as 4 decisões que a Vanessa e a Karine tomaram ao longo de 40 anos. Em cada uma, ele usa os dados da história para preencher as contas, confere as respostas e, no fim, calcula a diferença total entre as duas (R$ 2.054.300,00). As 4 decisões e a diferença total são 5 etapas, feitas uma de cada vez: a próxima só abre quando todos os cálculos da etapa estão certos.
- **Ligue os pontos** (`ligue-os-pontos.html`): um jogo de ligar, da mesma aula. O aluno puxa uma linha de cada item (com a foto) até o conceito certo, **ativo** ou **passivo**. São 12 itens, 6 de cada lado. Cada acerto vale pontos, e o melhor resultado de cada aluno entra no ranking da turma. Veja [O jogo Ligue os pontos](#o-jogo-ligue-os-pontos).
- **Cruzadinha** (`cruzadinha.html`): as 16 palavras da aula (patrimônio, receita, juros, dividendo, ativo, passivo, valorização, desvalorização, aluguel, saldo, gasto, investimento, planejamento, empregado, dono e autônomo) numa cruzadinha só, contra o relógio. Quanto mais rápido o aluno termina, mais pontos, e o melhor resultado entra no ranking da turma. Veja [A Cruzadinha](#a-cruzadinha).
- **O login** é o mesmo do Fluxo de Caixa, com o mesmo banco (Supabase): quem já tem conta lá entra aqui com o mesmo e-mail e a mesma senha. Veja [O login](#o-login).

Não tem build nem instalação: é uma página `.html` + alguns arquivos `.js` e `.css` estáticos, na mesma identidade visual do Simulador de Renda da Laura. As contas ficam no Supabase do Fluxo de Caixa. Para rodar, basta publicar a pasta no GitHub Pages (ou abrir o `index.html` no navegador, com internet, por causa do login).


## O caminho do aluno

1. **O ponto de partida.** A Vanessa e a Karine abrem a tela num cartão com um balão de fala: tocando numa delas, ela dá um pulinho e diz a próxima frase dela. O mesmo cartão mostra o período (40 anos), quantos cálculos são (24, em 4 decisões) e o objetivo.

2. **Como fazer.** Uma legenda com as cores da planilha: laranja são os dados da história, em branco os cálculos que o aluno faz e verde a diferença entre as duas. Ela também diz o que dá pra digitar numa célula.

3. **A linha do tempo.** As 4 decisões numa escala de 0 a 40 anos, como no slide: Celular e Televisão desde o ano 0, Poupança no ano 8 e Herança no ano 15. Tocar numa linha abre a etapa daquela decisão (se ela já abriu), e as decisões concluídas ganham um selo verde.

4. **As etapas.** Logo abaixo dos medidores ficam as 5 etapas: as 4 decisões e a diferença total. Só o cartão da etapa aberta aparece. A etapa toda certa ganha o selo verde, a que está na tela fica roxa e as que ainda não abriram ficam com o círculo tracejado. Tocar numa etapa já feita volta até ela; tocar numa que ainda não abriu mostra um aviso com o que falta. Recarregar a página volta na etapa em que o aluno parou.

5. **Fazer os cálculos.** Cada decisão é um cartão com a pergunta do slide e as duas lado a lado, como as colunas da planilha: o retrato, o que cada uma escolheu, o texto do slide e as linhas da planilha. As linhas laranja já vêm preenchidas; nas brancas, o aluno digita o resultado. Embaixo, em verde, vem "Calcule a diferença entre as duas".

   Logo abaixo da pergunta, em roxo, vem o **período do cálculo**: quantos anos entram nas contas daquela decisão, de que ano a que ano, e uma barrinha dos 40 anos com o pedaço que conta. Celular e Televisão são os 40 anos inteiros; a Poupança acontece no ano 8 e conta 32 anos, e a Herança acontece no ano 15 e conta 25 anos, como na planilha. As linhas que dependem do período dizem os anos ("Quantidade de trocas em 40 anos", "Receita total em 25 anos"), e a desvalorização de cada aparelho é "até a troca", pra não confundir com o período.

   Numa célula vale o número do jeito brasileiro (`1800`, `1.800,00`) ou a conta, como numa célula da planilha (`=4500*40%`, `0,4 x 4500`, `(3000+1050)*300`). O "R$" e a unidade ("trocas", "meses") já estão desenhados em volta da célula.

   Cada célula tem uma **máscara**: enquanto o aluno digita um número, os pontos de milhar entram sozinhos (`1800` vira `1.800`), a vírgula separa os centavos e ficam no máximo 2 casas depois dela. Ao sair da célula, o número se completa do jeito que ela pede: `1.800,00` na de dinheiro, `20` na de trocas. Numa conta, a máscara não mexe: a célula mostra embaixo quanto ela dá e, no Enter, o resultado entra no lugar da conta (`3800*50/100` vira `1.900,00`). Saindo da célula sem o Enter, a conta fica como foi escrita. O Enter também leva à próxima célula em aberto e, na última, confere.

6. **Conferir.** O botão **Conferir os cálculos** confere a decisão toda:

   - **certo:** a célula fica verde, com ✓, e trava mostrando o valor do jeito da planilha;
   - **errado:** fica vermelha e ganha uma dica com a conta que tem que ser feita ("Dica: Perda por troca de telefone × Quantidade de trocas em 40 anos");
   - **não deu pra entender** o que foi digitado: fica vermelha, com um exemplo do que dá pra digitar;
   - **em branco:** ganha a borda tracejada e o aviso "Falta calcular".

   O sinal não conta (uma perda de R$ 36.000,00 pode ser escrita `36000` ou `-36000`), e uma diferença de até 1 centavo também não.

   Se a conferência achou algum erro, aparece **Refazer a etapa**. O aluno pode corrigir só as células vermelhas e conferir de novo, ou refazer: aí todas as células da etapa voltam em branco (até as que estavam certas) e o cursor vai pra primeira. Não existe botão que mostra as respostas: quem erra tem a dica da conta.

   Quando todas as células da decisão estão certas (100%), a etapa fica concluída. Aí aparece a pergunta do slide ("Por que a escolha do iPhone x Samsung deu uma diferença de R$ 26.800,00?"), com uma resposta possível escondida em **Ver uma resposta**, pra turma discutir antes, e o botão **Avançar para a Decisão 2**, que abre a próxima etapa.

   Enquanto o aluno trabalha, dois medidores ficam grudados no alto da tela: quantos dos 24 cálculos ele acertou e quantas decisões já concluiu.

7. **A diferença total.** A última etapa é a última célula da planilha. Ela mostra a diferença de cada decisão e pede a soma, e só abre com as 4 decisões certas. Com a diferença total certa, aparece a diferença final. Ela traz o número da aula, R$ 2.054.300,00 (que conta de zero até o valor), o resultado da Vanessa e o da Karine e quantos cálculos o aluno acertou. Depois vem uma linha por decisão com quanto da diferença final veio dela, o que os números mostram e as perguntas do slide de reflexão.

**Recomeçar o exercício** apaga tudo e volta ao começo. Se já tem alguma coisa feita, pergunta antes.

---

## O jogo Ligue os pontos

A página `ligue-os-pontos.html` abre pela aba **Ligue os pontos**, no alto. Ela usa o mesmo login: quem não entrou vê a tela de entrar.

1. **A abertura.** Diz a regra, quantos conceitos e ligações são e quanto vale cada acerto, com um exemplo animado de uma ligação. Quem já jogou vê o seu recorde.

2. **O tabuleiro.** À esquerda, os 12 itens com a foto, numa ordem nova a cada partida. À direita, os dois conceitos: **Ativo** (põe dinheiro no seu bolso), em verde, e **Passivo** (tira dinheiro do seu bolso), em azul. O aluno arrasta a linha do item até o conceito, ou toca no item e depois no conceito. Perto do conceito, a linha é puxada pra ele. No celular, levando o dedo perto da borda de cima ou de baixo, a página rola sozinha.

3. **Acerto e erro.** No acerto, a linha fica na cor do conceito, o item ganha o selo, saem faíscas e aparece o porquê. No erro, a linha fica vermelha, treme e volta, e aparece uma dica (sem dar a resposta). O vermelho é só do erro. Tem som (dá pra desligar no botão do placar) e, no celular, vibração.

4. **Os pontos.** Cada acerto vale 100. Acertos seguidos, sem erro no meio, valem mais: o 2º seguido ganha +20, o 3º +40, e assim por diante, até +100 por acerto. Cada erro tira 40 e zera a sequência (o placar não fica abaixo de zero). No fim, quem termina rápido ganha bônus: a folga é de 8 segundos por item, e cada segundo que sobra vale 5 pontos. Uma pausa longa entre duas ligações conta no máximo 20 segundos, e o tempo com a página escondida (outra aba, celular bloqueado) não conta.

5. **O fim.** Abre um quadro com os pontos (contando de 0 até o total), de onde eles vieram (acertos, sequência, tempo e erros), se foi recorde, a posição no ranking e o porquê de cada item. **Jogar de novo** começa outra partida, com os itens em outra ordem. O recorde fica.

6. **O ranking da turma.** Fica embaixo do tabuleiro e mostra só os pontos: o pódio com os 3 primeiros e a lista até o 10º, com a linha de quem está jogando marcada. Vale o melhor resultado de cada aluno. Ele se atualiza sozinho a cada 20 segundos e no botão **Atualizar**.

O ranking fica no Supabase do login, na tabela `game_scores`, a mesma do "Qual é a caixa?" (Teoria das caixas). A coluna `game` separa os jogos (aqui é `ligue-os-pontos`), e cada aluno tem uma linha, com o nome do login e o placar. Cada um só grava a própria linha. Sem a tabela, o jogo funciona igual e, no lugar do ranking, aparece um aviso. **Não apague essa tabela**: ela também guarda o jogo da Teoria das caixas.

As fotos dos itens ficam em `frontend/img/ligue/`, com o nome `ativos-<item>.jpg` (320 × 320). Elas vêm de bancos de imagens com licença livre, e os créditos aparecem no rodapé da página (`backend/js/ligue-creditos.js`) e em `frontend/img/ligue/CREDITOS.md`.

---

## A Cruzadinha

A página `cruzadinha.html` abre pela aba **Cruzadinha**, no alto. Ela usa o mesmo login: quem não entrou vê a tela de entrar. É uma etapa só, pensada primeiro para o celular.

1. **A abertura.** Diz a regra e quanto vale terminar e cada segundo, com uma mini cruzadinha animada (ATIVO e DONO se preenchendo). Quem já jogou vê o seu recorde; quem parou no meio vê o relógio parado.

2. **A capa.** Antes de começar, a grade e as dicas ficam embaçadas, com o **Pronto?** por cima: o relógio só começa quando o aluno toca em **Começar**, e ninguém lê as dicas antes disso.

3. **A grade.** 12 colunas × 18 linhas, com as 16 palavras (8 deitadas e 8 em pé) e 19 cruzamentos. O aluno toca numa casa ou numa dica e escreve; tocar de novo na mesma casa troca entre deitada e em pé. A palavra marcada fica roxa e a dica dela aparece numa barra, com setas para a anterior e a próxima. As palavras entram sem acento (PATRIMONIO); a lista mostra a palavra certa com acento depois que o aluno acerta.
   - **No celular (e no tablet)**, a barra da dica e um teclado próprio ficam no pé da tela (o teclado do celular não abre e a tela não pula). A barra tem o relógio, e tocar nele pausa. A página rola sozinha para a palavra marcada ficar acima do teclado, e a barra do topo deixa de ficar grudada enquanto o aluno joga, pra sobrar espaço.
   - **No computador**, escreve-se no teclado: as setas mudam de casa, o espaço troca entre deitada e em pé, o Tab (ou Enter) pula para a próxima palavra e o Backspace apaga. A grade cabe inteira na altura da tela, e as dicas ficam numa coluna ao lado.

4. **Acerto e erro.** Quando uma palavra fica completa, ela é conferida. Certa, as casas giram uma depois da outra e ficam verdes, um brilho passa, saem faíscas e a barra mostra a palavra; depois o cursor vai sozinho para a próxima palavra. Errada, a palavra treme em vermelho, as letras erradas caem e saem (as certas ficam) e o relógio ganha 10 segundos. O vermelho é só do erro.

5. **A dica.** O botão **Dica** (e a lâmpada do teclado do celular) mostra a letra certa da casa marcada e soma 20 segundos no relógio. A casa revelada ganha uma pontinha âmbar.

6. **O relógio e os pontos.** O relógio anda enquanto o aluno joga e para quando ele pausa, troca de aba ou bloqueia o celular (na volta, a grade fica escondida até ele tocar em **Continuar**). Quem recarrega a página no meio encontra a partida pausada, no mesmo tempo. Ao terminar, o aluno ganha **1.000 pontos e mais 5 por segundo que sobrou de 20 minutos**, contando o tempo do relógio mais os segundos dos erros e das dicas. Ex.: 4min 12s valem 1.000 + 948 × 5 = 5.740 pontos. Quem passa de 20 minutos fica com 1.000. Durante o jogo, embaixo do relógio, aparece quanto a cruzadinha está valendo naquele segundo.

7. **O fim.** Uma onda dourada passa pela grade, sai o confete e abre um quadro com os pontos, a conta do tempo (relógio, erros, dicas, tempo final) e dos pontos, se foi recorde, a posição no ranking e as 16 palavras com o que elas querem dizer.

8. **O ranking da turma.** O mesmo do Ligue os pontos (o pódio e a lista até o 10º), com o tempo embaixo do nome. Vale o melhor resultado de cada aluno; pontos iguais desempatam pelo tempo.

O ranking fica na mesma tabela `game_scores` do Supabase, com `game = 'cruzadinha'`: nada novo para criar no banco. Para zerar o ranking da Cruzadinha (uma turma nova, por exemplo), rode no SQL Editor do Supabase `delete from public.game_scores where game = 'cruzadinha';` (nunca sem o `where`: a tabela guarda os outros jogos).

**Para trocar as palavras ou as dicas**, edite `backend/js/cruzadinha-palavras.js`. Mudar só a dica não mexe em nada. Trocar uma palavra faz a `GRADE` guardada não bater mais: o jogo avisa no console e monta outra grade sozinho, a partir da `SEMENTE` (demora cerca de um segundo a cada abertura). Para deixar a grade nova fixa, chame `CruzaGrade.toGrade(Cruza.grade())` no console da página e cole o resultado na `GRADE`. Uma grade nova (ou a mudança de uma palavra) recomeça a partida de quem estava no meio; o recorde fica.

---

## As regras e os avisos

| Situação | O que acontece |
| --- | --- |
| Avançar com algum cálculo errado ou em branco | Não dá: o botão **Avançar** só aparece com todos os cálculos da etapa certos. |
| Abrir uma etapa antes da hora (pelas etapas ou pela linha do tempo) | Não abre, e o aviso no pé da tela diz o que falta: "A Decisão 3 só abre quando todos os cálculos da Decisão 2 estiverem certos." Na diferença total: "A diferença total só abre quando todos os cálculos das 4 decisões estiverem certos. Falta a Decisão 4." |
| Refazer uma etapa | O botão só aparece depois de uma conferência com erro. Apaga todas as células daquela etapa, sem perguntar. |
| Mudar uma célula certa | Ela fica travada. Com a etapa ainda em aberto, **Refazer a etapa** apaga tudo dela; com a etapa toda certa, só recomeçando o exercício. |
| Recomeçar com cálculos feitos | Pergunta "Apagar todos os cálculos e começar o exercício de novo?" |

---

## As decisões e as contas

Ficam em [`backend/js/decisions.js`](backend/js/decisions.js), linha por linha como na planilha. Estes são os 24 cálculos que o aluno faz (as células em branco e as verdes da planilha):

| Decisão | Vanessa | Karine | Diferença entre as duas |
| --- | --- | --- | ---: |
| 1. Celular (ano 0 a 40) | Perda por troca: 40% × R$ 4.500 = R$ 1.800 · Trocas: 40 ÷ 2 = 20 · Perda total: 1.800 × 20 = R$ 36.000 | 50% × R$ 2.300 = R$ 1.150 · 40 ÷ 5 = 8 · R$ 9.200 | 36.000 − 9.200 = **R$ 26.800** |
| 2. Televisão (ano 0 a 40) | 50% × R$ 3.800 = R$ 1.900 · 40 ÷ 4 = 10 · R$ 19.000 | 60% × R$ 2.300 = R$ 1.380 · 40 ÷ 8 = 5 · R$ 6.900 | 19.000 − 6.900 = **R$ 12.100** |
| 3. Poupança (ano 8 a 40) | Perda por troca: R$ 120.000 × 45% = R$ 54.000 · Perda total: 6 × 54.000 = R$ 324.000 | Meses em 32 anos: 32 × 12 = 384 · Ganho com o aluguel: 384 × R$ 850 = R$ 326.400 | 326.400 + 324.000 = **R$ 650.400** |
| 4. Herança (ano 15 a 40) | sem cálculo: gastou R$ 300.000 e o apartamento vale R$ 300.000 no ano 40 | Receita mensal: 3.000 + 1.050 = R$ 4.050 · Período: 25 × 12 = 300 meses · Receita total: 4.050 × 300 = R$ 1.215.000 | 1.215.000 + 150.000 da valorização da startup = **R$ 1.365.000** |
| **Diferença total** | | | 26.800 + 12.100 + 650.400 + 1.365.000 = **R$ 2.054.300** |

Os dados laranja são os mesmos da planilha. Isso vale também para os dividendos (R$ 3.000, 2% ao mês de R$ 150.000) e os juros (R$ 1.050, 0,7% ao mês de R$ 150.000), que lá também são células laranja. Para o aluno calcular um deles, basta trocar o `value` daquela linha por `calc` (veja abaixo).

O sistema não guarda as respostas prontas: ele faz as contas a partir dos dados de cada decisão. Mudando um dado em `decisions.js`, as respostas, as dicas, os textos com números e o resultado final acompanham. Se a fórmula da diferença de uma decisão deixar de bater com o resultado das duas, aparece um aviso no console do navegador.

---

## O login

A página abre numa tela de **Entrar / Criar conta**, a mesma do Fluxo de Caixa e com o mesmo banco: o projeto Supabase `xorqsuqjmvkyzgagdxfz`, em [`frontend/js/config.js`](frontend/js/config.js). Quem já tem conta no Fluxo de Caixa entra com o mesmo e-mail e a mesma senha, e quem cria a conta aqui também pode usar ela lá. A atividade só aparece depois que o aluno entra. No alto, ficam o nome dele e o botão **Sair**.

- **Criar conta** pede o nome completo, o e-mail e uma senha de pelo menos 6 caracteres. O nome vai pros dados do login e pra tabela `profiles` (a mesma do Fluxo de Caixa). Se o projeto pedir a confirmação do e-mail, a tela avisa que o link foi enviado.
- **Continuar com o Google**, no alto de Entrar e de Criar conta, entra com a conta do Google, sem senha. Quem ainda não tem conta ganha uma na hora, com o nome do Google (que também vai pra `profiles`), e quem já tem conta com o mesmo e-mail entra nela mesma.
- **Esqueceu a senha?** manda um link pro e-mail. O link volta pra página em que o aluno estava, que pede a senha nova.
- **Sair** volta pra tela de entrar. A página recarrega, pra nada do aluno anterior ficar na tela.

A tela de entrar tem dois lados. Num fica a **capa**, que é só deste sistema: o nome, um título, uma frase, dois celulares com telas de verdade e uma figura. No outro, o **cartão de entrar**, igual em todos os sistemas. O visual é o `frontend/css/login.css`, uma **cópia idêntica em todos**: o que mudar num, copie pros outros. Os textos ficam nos `data-*` do `<section id="view-auth">` de cada página, e as imagens, em `frontend/img/login/`: `vk-…` (o exercício), `ligue-…` e `cruz-…` (os jogos) (`-1` é o celular da frente, `-2` o de trás, cada um no claro e no escuro, e `-figura`). Os celulares são fotos das telas: se uma delas mudar muito, troque o arquivo por uma foto nova, com o mesmo nome e o mesmo tamanho.

No topo da página fica o botão **Acessar outros sistemas**, que leva para a página com todos os sistemas da Financial Experts (https://financialexperts.github.io/Todos-os-Sistemas/). Na tela estreita ele encurta para "Outros sistemas" e, depois de entrar, fica só o ícone. O visual dele é o `frontend/css/outros-sistemas.css`, também uma cópia idêntica em todos.

Pra os links do e-mail (trocar a senha, confirmar a conta) voltarem pra este sistema, e não pro Fluxo de Caixa, o endereço dele tem que estar em **Authentication → URL Configuration → Redirect URLs**, no painel do Supabase. No GitHub Pages, é algo como `https://financialexperts.github.io/Escolhas-Vanessa-e-Karine/**`.

O **Continuar com o Google** volta pelo mesmo endereço, então também depende dessa lista. E o Google precisa estar ligado em **Authentication → Sign In / Providers → Google**, com o Client ID e o Client Secret de um cliente OAuth do Google Cloud (que tem que ter `https://xorqsuqjmvkyzgagdxfz.supabase.co/auth/v1/callback` em *URIs de redirecionamento autorizados*). Enquanto ele estiver desligado, o botão só avisa que o login com o Google ainda não está disponível.

O andamento do exercício (os cálculos feitos) fica na tabela **`worksheets`**, a mesma do Milionário em 3 passos (já criada: **não precisa criar nada no Supabase**), com `sheet` igual a `vanessa-e-karine`. Ele também fica no navegador: abre na hora, sem esperar o banco, e vale o mais novo dos dois. Um exercício feito antes disso, que só existia no navegador, vai pra conta na primeira vez que o aluno abrir a página naquele aparelho. Veja [O que fica guardado](#o-que-fica-guardado). O nome do topo é o "Nome completo" do Criar conta.

---

## Estrutura de arquivos

```
index.html                      Vanessa e Karine: abertura, como fazer, linha do tempo,
                                decisões, diferença total e diferença final
ligue-os-pontos.html            o jogo Ligue os pontos
cruzadinha.html                 a Cruzadinha
frontend/
  css/styles.css                o visual da página (identidade Financial Experts) e o login
  img/                          logos, favicon e as duas (vanessa.png e karine.png, já
                                sem fundo; Vanessa.jpg e Karine.avif são as originais)
  css/login.css                 a tela de entrar (a mesma em todos os sistemas)
  css/outros-sistemas.css       o botão Acessar outros sistemas (o mesmo em todos)
  img/login/                    as imagens da capa da tela de entrar
  img/link-*.jpg                a imagem da prévia do link (WhatsApp)
  js/config.js                  o projeto Supabase do login (o mesmo do Fluxo de Caixa)
  js/supabaseClient.js          liga o cliente do Supabase
  js/auth.js                    a tela de entrar / criar conta / esqueci a senha
  js/google-auth.js             o botão "Continuar com o Google" (a mesma cópia em todos os sistemas)
  js/session.js                 o login: qual tela aparece, quem entrou, o botão de sair;
                                a atividade só começa depois dele
  js/ui.js                      tema claro/escuro, o brilho do vidro e as animações dos
                                ícones
  js/format.js                  formatação de dinheiro, porcentagem, anos, meses e trocas
  js/icons.js                   os desenhos dos ícones, os quadrinhos e os retratos das duas
  js/toast.js                   o aviso de quando uma ação ainda não pode
  js/parse.js                   lê o que o aluno digitou numa célula: o número ou a conta
  js/mask.js                    a máscara das células: os pontos de milhar enquanto o aluno
                                digita um número
  js/exercise.js                o estado do exercício, as contas da planilha, a conferência,
                                as regras e o que fica guardado no navegador
  js/sheet.js                   as etapas, os cartões das decisões e o da diferença total,
                                do jeito da planilha, e os medidores do alto
  js/timeline.js                a linha do tempo das decisões
  js/result.js                  a diferença final
  js/sync.js                    o guardar o exercício no banco (tabela worksheets)
  js/app.js                     as duas e o balão, o botão de recomeçar e o aviso de onde o
                                exercício está guardado, liga tudo
  css/ligue.css                 o visual do jogo Ligue os pontos e do ranking
  img/ligue/                    as fotos dos itens do jogo e os créditos (CREDITOS.md)
  js/ligue.js                   o jogo: as ligações, os pontos, o recorde e o que fica
                                guardado no navegador
  js/ligue-board.js             o tabuleiro: as linhas, o arrasto, o toque e o ímã
  js/ligue-fx.js                as faíscas, o confete, os sons e a vibração (dos dois jogos)
  js/ligue-ranking.js           o ranking da turma (a tabela game_scores), dos dois jogos
  js/ligue-app.js               liga o jogo: abertura, placar, dicas, o quadro do fim e
                                os créditos das fotos
  css/cruzadinha.css            o visual da Cruzadinha: a grade, as dicas, a capa, o
                                teclado do celular e as animações das letras (a
                                abertura, o placar, o quadro do fim e o ranking vêm
                                do ligue.css)
  js/cruzadinha-grade.js        monta a grade: os números das casas e, se a GRADE
                                guardada não bate com as palavras, uma grade nova
  js/cruzadinha.js              a Cruzadinha: as letras, as palavras certas, os erros,
                                as dicas, o relógio, os pontos e o que fica guardado
  js/cruzadinha-app.js          liga a Cruzadinha: abertura, grade, dicas, teclado,
                                capa e pausa, o quadro do fim e o ranking
backend/
  js/scenario.js                o período, o objetivo e as duas personagens
  js/decisions.js               as 4 decisões: textos, dados e contas, linha por linha
                                como na planilha
  js/ligue-etapas.js            o jogo: os conceitos, os itens, os textos e as regras
                                dos pontos
  js/ligue-creditos.js          os créditos das fotos do jogo
  js/cruzadinha-palavras.js     a Cruzadinha: as palavras, as dicas, a grade e as regras
                                dos pontos
```

Os ícones de todas as partes da tela se mexem quando o mouse passa, quando o aluno toca neles ou quando recebem o foco do teclado. No celular, só um toque de verdade anima: passar o dedo para rolar a página não mexe em nada. Quem pede menos movimento no sistema operacional não vê animação nenhuma (o número da diferença final já aparece pronto).

Os arquivos em `backend/js/` não tocam no DOM: são só dados. O `exercise.js`, o `parse.js` e o `mask.js` também não. É o `exercise.js` que guarda o que o aluno fez, faz as contas e aplica as regras; as telas só leem dele.

---

## Onde mexer para mudar cada coisa

| Para mudar… | Edite |
| --- | --- |
| O período (40 anos), o objetivo, os nomes ou as imagens das duas | `backend/js/scenario.js` |
| Os textos, os números ou as contas de uma decisão | `backend/js/decisions.js` |
| Quais linhas o aluno calcula e quais já vêm prontas | em cada linha de `decisions.js`: `value` (já vem pronta, laranja) ou `calc` (o aluno calcula, em branco) |
| A dica de um cálculo | `hint` na linha, ou `diffHint` na decisão (para a diferença). Sem eles, a dica sai da própria conta |
| A pergunta para discutir e a resposta de cada decisão | `why` e `answer`, em `backend/js/decisions.js` |
| As falas do balão das duas | `FALAS`, no `frontend/js/app.js` |
| A última frase da análise do resultado | `LICAO`, no `frontend/js/result.js` |
| As mensagens das células e do pé de cada cartão | `MSG` e `statusText()`, no `frontend/js/sheet.js` |
| Os nomes das etapas ("Celular", "Avançar para a Decisão 2") | `stepTopic()` e `stepName()`, no `frontend/js/sheet.js` |
| A frase do período do cálculo, em cada decisão | `periodText()`, no `frontend/js/sheet.js` (a da diferença total fica no `totalHTML()`) |
| A máscara das células (o que ela faz enquanto o aluno digita) | `live()`, no `frontend/js/mask.js`; o jeito de cada célula ao sair dela (`1.800,00`, `20`) é o `Format.plain()`, no `frontend/js/format.js` |
| O que conta como certo (o sinal, o centavo) | `judge()`, no `frontend/js/exercise.js` |
| As regras (quando uma etapa abre e o que refazer apaga) | `blocked()`, `current()` e `redo()`, no `frontend/js/exercise.js` |
| Os textos fixos da tela (títulos, legenda, perguntas de reflexão, rodapé) | `index.html` |
| Cores, tamanhos e o visual | `frontend/css/styles.css` |
| **Jogo:** os itens, os conceitos, o porquê e a dica de cada item | `backend/js/ligue-etapas.js` (com outra etapa na lista, o jogo passa a ter a faixa de etapas no alto e soma os pontos de cada uma) |
| Quanto vale o acerto, a sequência, o erro e o tempo | `PONTOS`, no `backend/js/ligue-etapas.js` |
| A foto de um item | `frontend/img/ligue/ativos-<item>.jpg` (quadrada, com o mesmo nome), e os créditos em `backend/js/ligue-creditos.js` e `frontend/img/ligue/CREDITOS.md` |
| Quantos aparecem no ranking e de quanto em quanto tempo ele se atualiza | `TOP` e `POLL`, no `frontend/js/ligue-ranking.js` |
| **Cruzadinha:** as palavras e as dicas | `backend/js/cruzadinha-palavras.js` (veja [A Cruzadinha](#a-cruzadinha) para trocar uma palavra) |
| Quanto vale terminar, cada segundo, o limite de tempo e os segundos do erro e da dica | `PONTOS`, no `backend/js/cruzadinha-palavras.js` |
| O tamanho máximo da grade (colunas e linhas) | `MAX_COLS` e `MAX_ROWS`, no `frontend/js/cruzadinha-grade.js` |
| **Login:** o projeto Supabase | `frontend/js/config.js` |
| Os textos da capa da tela de entrar | `data-tag`, `data-title` e `data-text`, no `<section id="view-auth">` de cada página |
| Os campos e as mensagens de erro da tela de entrar | `markup()` e `friendlyError()`, no `frontend/js/auth.js` (cópia idêntica em 6 sistemas) |

Cada conta de `decisions.js` é uma lista como `["desv", "×", "preco"]`: os nomes são linhas de cima da mesma pessoa, `"v.total"` e `"k.total"` são linhas da Vanessa e da Karine (usado na diferença), e `"years"` são os anos que a decisão pesa (40, 32 ou 25). Um número fixo é `{ n: 12, unit: "meses" }`. A dica que o aluno vê quando erra é essa mesma conta, escrita com os nomes das linhas. Nos textos, `{v.perda}` e `{k.perda}` viram os valores da Vanessa e da Karine, `{diff}` a diferença entre as duas, `{years}` os anos da decisão e `{end}` o último ano do período.

A cor de cada uma (rosa para a Vanessa, azul para a Karine) aparece no fundo do retrato e na bolinha do balão. As duas ficam em `--vanessa` e `--karine`, no `styles.css`, e o par foi conferido para quem tem daltonismo, no tema claro e no escuro. O laranja das linhas de dados é o `--data`.

---

## O que fica guardado

- **O tema** claro ou escuro, no `localStorage`, com a mesma chave (`tema`) do Simulador de Renda e do Fluxo de Caixa: publicados no mesmo endereço, os sistemas lembram do mesmo tema. Quem nunca trocou o tema vê o claro, mesmo com o celular ou o computador no escuro.
- **O exercício** da Vanessa e da Karine, no banco (tabela `worksheets`) e no navegador, na chave `equilibrista-calculos:` + o id da conta: o que o aluno digitou, as células certas e as etapas já conferidas. Recarregar a página não apaga nada (a tela volta na etapa em que o aluno parou), e **Recomeçar o exercício** apaga tudo.
- **O jogo Ligue os pontos**, na chave `ligue-os-pontos:` + o id da conta: as ligações da partida, os erros, os pontos e o recorde. O recorde também vai pro banco, com o ranking, e volta quando o aluno entra em outro aparelho.
- **A Cruzadinha**, na chave `cruzadinha:` + o id da conta: as letras da partida, as palavras certas, os erros, as dicas, o tempo e o recorde. O recorde também vai pro banco, com o ranking, e volta quando o aluno entra em outro aparelho.
- **O som dos jogos** ligado ou desligado, na chave `ligue-som` (vale para os dois).
- **A sessão do login**, guardada pelo próprio Supabase.

Tudo fica separado por conta: num computador compartilhado, cada aluno que entra vê só o que ele fez (e quem sai volta pra tela de entrar). O exercício feito antes de existir o login (na chave antiga, `equilibrista-calculos`) passa pra primeira conta que entrar naquele navegador. Numa janela anônima (ou com o armazenamento bloqueado), tudo funciona igual, só não lembra depois de recarregar. Se os dados de `decisions.js` mudarem, uma célula guardada como certa que não bate mais com a conta nova volta a ficar em aberto.

---

## A versão anterior

`_backup-sistema-de-escolhas.zip` é o sistema de antes, em que o aluno escolhia o caminho de uma das duas e revelava os cálculos prontos. Ele está no `.gitignore` (não vai junto quando a pasta vai pro GitHub) e pode ser apagado quando não fizer mais falta.
