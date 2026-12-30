# Pizza Mia — site

Site estático da pizzaria Pizza Mia (Av. Emilio Ribas, 3175 — Vila Galvão,
Guarulhos / SP). HTML, CSS e JavaScript puros, sem build e sem framework.

## Regra de animação

**Toda animação usa Lenis no scroll e GSAP no movimento.**

Sem exceção:

- **Lenis** é o dono do scroll. Qualquer rolagem suave, âncora, pin,
  travamento ou leitura de posição passa por ele. Não use
  `scroll-behavior: smooth` no CSS, `window.scrollTo({behavior:'smooth'})`,
  nem bibliotecas concorrentes de scroll.
- **GSAP** é o dono do movimento. Qualquer coisa que se desloque, apareça,
  suma, escale ou mude de cor ao longo do tempo é feita em GSAP. Não use
  `@keyframes`, `transition` para entrada de elemento, nem
  `Element.animate()`.
- **ScrollTrigger** é a ponte entre os dois. O Lenis avisa o ScrollTrigger a
  cada quadro (`lenis.on('scroll', ScrollTrigger.update)`) e o GSAP conduz o
  ticker (`gsap.ticker.add`). Esse encaixe fica em um lugar só, no topo do
  `assets/js/main.js`, e não se repete.

`transition` no CSS continua valendo para estado de interface — hover, foco,
abrir e fechar menu. O que a regra proíbe é animar entrada, saída e
movimento ligado ao scroll fora do GSAP.

### A armadilha do `clearProps`

O GSAP escreve `transform` **inline** no elemento, e style inline ganha da
folha de estilo. Então toda entrada em GSAP que mexa em `x`, `y`, `scale` ou
`rotation` de um elemento que **também tem hover que move** precisa terminar
com `clearProps: 'transform'`. Sem isso o hover simplesmente não acontece:
o carimbo não levanta, a linha do cardápio não rasga, e nada no console avisa.
Vale hoje para `.carimbo__fotos`, `.acao__palavra` e tudo que passa por
`entrarEmGrupo`.

### Tempo e curva

Sites cinematográficos são lentos com intenção.

- **Nada que entre ou saia em menos de 0.6s.** Vale para GSAP e para
  `transition` no CSS. Entrada, saída, abrir, fechar, revelar, sumir.
- **Ease só power3 ou expo** (`.out`, `.in`, `.inOut`). Nada de power2,
  power4, back, elastic, bounce, nem a palavra `ease` solta no CSS.
- No CSS as curvas vêm dos tokens `--saida` (expo.out) e `--dupla`
  (expo.inOut), definidos no `:root`.

Três exceções, e só estas:

1. `ease: 'none'` em tween preso ao scroll — parallax, barra de progresso.
   Ali a posição vem do scroll, não do relógio; uma curva faria o elemento
   empurrar e recuar em relação ao dedo.
2. `ease: 'none'` no letreiro em loop, que precisa de velocidade constante
   ou pulsa a cada volta.
3. Hover de **cor e borda** fica em 0.25s. É devolutiva de estado, não
   entrada — acima de meio segundo o botão parece travado. Hover que
   **move** (escala de foto, por exemplo) segue a regra dos 0.6s.

Em tween preso ao scroll a `duration` só normaliza o mapa: quem manda na
posição é o scroll. Ainda assim escreva um valor de 0.6s para cima, para o
arquivo não ter número curto que confunda na próxima leitura.

## O conceito

O dono achou o site "feio e raso" e pediu para refazer **tudo**, no espírito
de site conceito: mesma casa, mesmos fatos, mundo visual novo. O que vale hoje:

**A matéria é queijo derretido.** O que separa uma seção da outra escorre, o
nome no rodapé é de massa com molho e queijo, e a página abre com uma pizza
inteira sendo feita na frente de uma palavra do tamanho da tela.

1. **O palco** (`#hero`, 520svh com um miolo `sticky`). A palavra PIZZA, a
   pizza girando, os ingredientes em profundidades diferentes. Rolando: a pizza
   vai para o lado e entram **as quatro ações** (Rodízio, Para viagem, Disk
   pizza, Onde fica); ela volta ao meio, sobe o **MIA**, e uma fatia sai
   puxando queijo. As duas palavras juntas são o nome da casa.
2. **O forno** (`#sabores`): **a pizza é o controle**. Passar o dedo nela troca
   o sabor; a esteira embaixo é atalho.
3. **A semana**, em amarelo, um cartão de cor sólida por dia com a comida
   saltando para fora. **Letreiro** fechando a seção.
4. **O cardápio**, o livro de couro, sobre creme.
5. **A casa** (`#noite`), as três fotos presas na tela.
6. **Onde estamos**, na cor do sabor escolhido, e o **rodapé** com o letreiro
   de massa, onde a logo pousa.

### Todo o palco é função do scroll

`rolagem` é uma linha do tempo só, com `scrub`, de dez unidades. O quadro da
pizza (`estado.p`), a palavra, as ações: tudo sai do progresso. Descer avança,
subir volta, parar para — testado comparando os pixels do canvas na ida e na
volta. Não ponha `play()` nem estado acumulado ali.

As quatro ações moram dentro do palco preso, então **a âncora `#acoes` não é
uma altura na página, é um ponto da linha do tempo**: `irNoPalco(.5)`. O foco
do teclado faz o mesmo caminho (`focusin`).

Quem anima o quê, para dois tweens não brigarem pelo mesmo elemento:
`#produto` e `.palavrao` são da rolagem; `.produto__inclina` é do
ponteiro; os dois `canvas` são da abertura e da troca de sabor; cada `.solto` é da
rolagem e o grupo `.soltos` é da abertura, da troca e do ponteiro.

### O sabor repinta o palco

`--mundo`, `--mundo-2`, `--palavra` e `--sobre` moram no `:root` e quem os move
é o GSAP. Quatro sabores: calabresa (vermelho da fachada, o padrão), marguerita
(verde), portuguesa (amarelo), sensação (chocolate e rosa). A tabela está em
`SABORES`, na §8 do `main.js`. Sabor novo no palco pede a sequência de quadros,
o `mini.webp`, as cores e o bloco `.soltos` no HTML — e só pode soltar no ar
ingrediente que **aquele sabor leva no cardápio**.

### As 75 pizzas são montadas, não fotografadas

`assets/js/pizza.js` lê o texto de ingredientes do próprio cardápio e monta a
pizza com recortes. **Não existe lista de receitas**: mudou o cardápio, mudou a
pizza. O sorteio tem semente no nome, então o mesmo sabor dá sempre a mesma
pizza. Ingrediente novo no cardápio que não esteja em `PALAVRAS` simplesmente
não aparece na pizza — acrescente a palavra e a célula em `ingredientes.webp`.

O mesmo montador serve o forno, a esteira, a **prova** (a pizza que aparece ao
encostar num sabor do livro) e as texturas do Blender. A prova aparece sobre a
outra página, nunca em cima do preço que se está lendo, não recebe ponteiro e
**não vira a página**.

### No forno, a pizza é o controle

Pedido do dono: não ter de descer para trocar de sabor. Três telas se revezam
(a anterior, a da vez, a próxima) e `u` diz quanto se andou entre elas. A pizza
vai para o lado **rolando**, como roda, seguindo o dedo; ao soltar, passa se
andou 28% ou veio rápido. As telas **trocam de papel** em vez de repintar, e é
por isso que nada pisca. Escolher na esteira, no filtro ou no sorteio monta a
pizza peça por peça; arrastar não, porque a vizinha já chega pronta.

### Imagens: o que é real e o que não é

- **Fotos da casa** (fachada, salão, pizza na caixa): reais, da pizzaria. A
  fachada à noite aparece só em "Onde estamos".
  Os cartazes das janelas, nas duas fotos da fachada, estão **desfocados de
  propósito** (pedido do dono): traziam preço antigo. Não volte à foto original.
- **Pizzas, ingredientes, queijo, letreiro, esfihas, copos e caixa**: gerados
  por IA (com o sim do dono) e, na sequência do palco, renderizados em 3D no
  Blender. O rodapé diz "imagens ilustrativas" — **não tire essa linha**.
- A receita para refazer tudo está em `ferramentas/`.

### Caixa alta

Todo título, nome, rótulo e botão é maiúsculo, **por `text-transform`**, nunca
escrito assim no HTML: o JSON-LD é gerado lendo o HTML e sairia gritando.
Parágrafo continua em caixa de frase, e também a frase do palco e os nomes
curtos da esteira e da troca de sabor.

## Sistema visual

- **Display: Bagel Fat One.** Gorda, mole, cara de massa, e com o mesmo Z
  ondulado da logo. Tem um peso só. Os acentos dela passam da altura da linha:
  é por isso que `.linha` tem recuo em cima.
- **Vermelho é só para pedir.** Dentro do palco, que já é vermelho, o botão de
  pedir inverte para branco com letra vermelha.
- **Itálico é exceção**: só o carimbo "HOJE".
- Uma cor sólida por seção, sem degradê decorativo. Raio de 26px nos cartões e
  nas fotos; pílula em botão.
- **Preço grande, na fonte de display**, com `tabular-nums`.
- **Encostar num sabor do cardápio rasga a linha.** Vale para os 111 itens. É
  hover em CSS, não gaste GSAP com isso.
- **O cardápio recorta o que sai dele** (`overflow:hidden`): sem isso a folha
  girando abre rolagem horizontal entre 600 e 719px. Varra de 20 em 20px.

## O cardápio: a capa que abre e o livro

São **111 itens** em seis seções. Uma lista corrida com 111 linhas não se lê,
então o cardápio é um objeto: fechado é uma capa, aberto é um livro.

**A capa é a primeira folha do livro.** Ela não sai de cena por fora: vira na
**mesma lombada** que as páginas, no mesmo gesto, e pousa como página da
esquerda — é o cardápio na mão. Abrir e fechar não são um efeito à parte, são
a folha 0 girando; voltar da primeira abertura **fecha o cardápio**.

Sendo um `<button>`, o teclado e o leitor de tela chegam junto, com
`aria-expanded`. Tocar nela chama `virar(1)`, e o arrasto a conduz como
conduz qualquer página.

### Fechado: a mesma anatomia do palco

O dono disse que o cardápio "não estava adequado diante do site": era texto
miúdo em papel bege. Hoje, fechado, é a palavra CARDÁPIO na largura da tela, a
capa na frente dela e comida flutuando em volta.

- **O couro é uma imagem** (`capa.webp`, gerada) em **nove fatias**, por
  `border-image`: as cantoneiras de latão e a lombada não deformam, por mais
  comprida que a página deixe a capa. Couro marrom com metal na ponta foi
  escolha do dono; não troque.
- As abas, a navegação e o pé **guardam o lugar mesmo fechado**, só que
  apagados (`revelar(k)`). Assim nada reflui no giro e a capa não pula.
- A fala mora no lugar das abas e some quando elas acendem.
- Tudo que não é folha obedece a `revelar(k)`, 0 fechado e 1 aberto, e `k` sai
  do ângulo da capa: abrir no dedo é igual a abrir no toque.

### A abertura

A capa pesa: 1,9s, o livro sobe e inclina um pouco com ela, e as primeiras
folhas vêm junto **num leque** antes de assentar. A metade esquerda do couro só
aparece depois que a capa passa da vertical, na largura que ela projeta.
Tocar na capa também traz o livro inteiro para a tela.

### Cada item tem foto, cada seção tem cor

- As cores moram em `[data-secao]` (`--pg` fundo, `--pl` letra, `--pa` apagada,
  `--pd` destaque) e valem para a página, a aba e a lista sem JS.
- A foto é montada na §5c do `main.js`, **antes** da paginação e do portão do
  `anima`. Pizza e esfiha são montadas pelo `pizza.js`; pacote e bebida usam
  recorte. O que não dá para mostrar com honestidade (M&Ms, paçoca) fica só na
  base de chocolate. Não invente recheio para enfeitar.
- Página que só continua a seção leva "de tal a tal" no alto. Página com até
  quatro itens ganha uma pizza grande no espaço que sobrou.

### Quantos itens por página é a proporção da capa

A capa é uma folha do livro, então ela é **tão alta quanto a página mais
alta** — e quem decide a altura da página é quantos itens cabem nela. Com 12
por página a capa saía **1:2,45**: uma tira de couro, não um cardápio.

Hoje são **9 por página espalhado e 8 no estreito**, e o livro vai até
1240px, o que põe a capa perto de **1:1,2** no desktop. Mexeu num desses
números, confira a proporção antes de dar por bom.

### O livro abre em duas páginas

Acima de 720px o cardápio é um **livro aberto**, e a dobradiça é a **lombada
do meio**: quem gira é a metade direita, que atravessa e pousa como metade
esquerda. Abaixo de 720px cabe uma página só, e aí a folha ocupa a largura
toda e gira pela borda esquerda, varrendo para fora.

Foi isso que resolveu o "é muito grande": no feitio antigo a folha varria a
**largura inteira** a cada virada. Espalhado, só metade se move.

A montagem é em duas etapas, e nesta ordem:

1. **as páginas** (`.ticket__pag`) — 9 itens cada quando espalhado, 8 em
   coluna única no estreito. **Nenhuma mistura seções**: cada uma pertence a
   uma e leva o nome dela no alto, senão a pessoa perde o fio.
2. **as folhas** (`.ticket__folha`) — espalhado, cada folha tem **duas
   faces**: a frente é sempre a página da direita, o verso sempre a da
   esquerda. É por isso que o respiro da lombada pode ser fixo em cada uma.

**A face 0 é a capa**, e o estado 0 é o livro fechado. Daí para a frente,
espalhado a página `p` está na abertura `ceil((p+1)/2)`; solta, ela é a folha
`p+1`, porque a folha 0 é a capa.

Numa pilha assim **não há folha escondida**: as já viradas ficam à esquerda,
com a última por cima; as que faltam ficam à direita, com a da vez por cima.
Quem decide o que se vê é o `z-index` mais o `backface-visibility`. A classe
`e-a-folha` continua existindo, mas **só no estreito**, onde a folha é uma
página só e as outras precisam sumir de verdade.

Num salto de aba **só uma folha atravessa**: as outras mudam de estado na
hora. Um livro não folheia catorze páginas de uma vez.

O `.ticket__caderno--espalhado` vem do mesmo `matchMedia` que monta o livro,
nunca de uma media query solta — uma media query poderia discordar do JS.

As duas colunas do CSS valem agora só para a **lista solta** (`.secao-card
.ticket__lista`), a dos 111 itens sem JS. Com o livro montado, as duas
colunas da tela são as duas páginas abertas.

**As abas** (Salgadas · Doces · Bordas · Esfihas · Pacotes · Bebidas) pulam
direto. **A passagem sequencial continua inteira**: dá para percorrer tudo de
ponta a ponta sem tocar numa aba, e ela segue funcionando depois de usar uma.

### Onde se toca para virar

**Encostar num sabor não vira a página.** Ler um preço não pode tirar a folha
debaixo do dedo. A virada mora só nas duas faixas de margem:

- **faixa da direita**, depois dos preços → próxima
- **faixa da esquerda**, antes dos nomes → anterior

O que garante isso é o **recuo lateral da folha** (`inset: 0 var(--faixa)`):
as faixas ficam fora do alcance de qualquer `.ticket__item`. Se esse recuo
sumir, as faixas passam por baixo dos itens e o toque volta a virar página.

### A folha segue o dedo

**O arrasto não é lido só no soltar.** Essa foi a reclamação que voltou duas
vezes — "não vi diferença" — e as duas vezes eu mexi na animação, que era a
coisa errada. Com o gesto lido só no `pointerup`, a folha fica **parada**
enquanto o dedo anda e só depois roda um tween: nenhuma curva faz uma
animação que começa depois do gesto parecer conduzida por ele.

Agora é `pointerdown` → `pointermove` → `pointerup`:

- no `pointermove`, assim que o gesto se mostra horizontal (|dx| > 12px e
  |dx| > |dy|), a folha passa a ser desenhada quadro a quadro em
  `rotationY = dx / largura × -180`, com a sombra acompanhando. A `largura`
  é a da **folha**, não a do caderno: espalhado ela é a metade, e é essa
  metade que o dedo tem de atravessar;
- no `pointerup`, passou de 35% do caminho **ou** veio rápido (acima de
  0,5px/ms) completa; senão volta. Os dois assentam **de onde o dedo
  largou**, não do zero.

Posição vinda do dedo **não é tween** — como no scroll, ali não há curva nem
duração. A curva só aparece no assentamento, e ele não desce de 0.6s (regra
do projeto); com `power3.out` quase todo o movimento sai no primeiro terço,
então um resto curto ainda larga rápido.

`setPointerCapture` no começo da condução, senão o arrasto se perde se o dedo
sair da folha. E `touch-action: pan-y` no caderno é o que permite tudo isso
sem brigar com a rolagem.

Um toque parado continua com `dx` pequeno e não vira nada — é por isso que
encostar num sabor para ler não tira a folha do lugar.

### A virada é de papel: ele curva

A folha já foi uma chapa rígida girando, e o dono não gostou. Agora, durante a
virada, ela é trocada por **tiras verticais encadeadas** (`dobrar()`): cada uma
é filha da anterior e gira um pouco mais, e a soma é uma curva. A ponta vai na
frente e a lombada atrás, como quem puxa pela beirada. No fim as tiras somem e
a folha de verdade volta.

1. **Nada de opacidade.** Papel não desbota ao virar.
2. **A perspectiva mora no contêiner**, nunca em `transformPerspective`.
3. **A luz faz a curva**, mais que a geometria: cada tira escurece conforme o
   ângulo, **em rampa** até a vizinha. Sombra chapada por tira aparece em
   degraus.
4. **Clonar um `<canvas>` não copia a pintura.** `copia()` redesenha cada foto.
5. **A capa não dobra**: é couro, gira inteira.
6. **Só as folhas que podem aparecer ficam no desenho** (`perto()`, classe
   `longe`). Com as oito em 3D, a virada caía para metade dos quadros.

`power3.inOut`: 1,15s a folha, 1,9s a capa. No arrasto quem manda é o dedo.

### O meio é uma lombada, e as laterais são o corte das folhas

O meio foi reclamado três vezes: fio tracejado, fita, e depois um vinco fino
demais. O que vale é a **página mergulhando**: escuro fundo no vinco, subindo
em curva por um quarto da página, e uma **crista clara** onde o papel volta a
olhar para cima. Mora na face e gira com ela. O `.ticket__lombo` abre o vão no
alto e no pé, onde aparece couro.

Dos dois lados, `.livro__papel::before/::after` são o miolo de folhas: a pilha
da direita afina e a da esquerda engrossa a cada virada (`--folhas-esq/dir`).

### Três coisas que não dá para mexer sem quebrar

1. **No estreito, visibilidade da folha é só da classe `e-a-folha`.** Posta
   inline, ela sobrevive ao `clearProps` e a folha nunca mais some: em três
   viradas o caderno vira uma pilha de páginas sobrepostas. (Espalhado não
   há folha escondida — quem resolve é a pilha.)
2. **A altura do caderno é medida com as folhas soltas** (classe `medindo`),
   e quem mede é a **face**, não a folha. Enquanto são `position:absolute`
   com `inset` dentro de um pai sem altura, todas medem zero e o cardápio
   fecha. Espalhado a medição tem de ser na **largura de verdade** (metade),
   senão a página mede mais larga, sai mais baixa, e o conteúdo é cortado.
3. **`touch-action: pan-y` no caderno.** Entrega a rolagem vertical ao
   navegador (e ao Lenis) e guarda o arrasto horizontal para a virada.

### O `matchMedia` precisa de duas condições

`gsap.matchMedia()` recebe `{ estreito, largo }`, não uma condição sempre
verdadeira. É a **troca entre elas** que remonta o livro quando a janela cruza
os 720px; com uma condição só, o número de itens por folha fica congelado na
largura da chegada.

Capa e paginação são montadas em JS **de propósito**. Sem JS, sem GSAP ou sob
`prefers-reduced-motion` não há capa nem folhas: a lista inteira dos 111 itens
aparece de uma vez. São conforto, nunca suporte.


## O pedido, do carrinho à cozinha

Pedido do Dheryck, para mostrar ao dono: escolher, dizer quantos, dizer onde
recebe, pagar e acompanhar; e do outro lado um painel onde a casa vê o pedido e
mexe em preço. Existem **duas versões do mesmo código**:

- **A demonstração** (`ferramentas/previa.py`), que se mostra ao dono: nada é
  cobrado e nenhum pedido chega à pizzaria.
- **A que vai para o ar** (`ferramentas/publicar.py`), ligada ao Supabase: o
  pedido chega ao painel de verdade, e o pagamento pelo site ainda é simulado.

As telas dizem qual das duas é. **Não tire esse aviso** enquanto não houver
cobrança de verdade.

- Mora na §5d do `main.js`, **antes** do portão do `anima`: funciona sem GSAP.
  Seis telas no mesmo painel: montar, carrinho, entrega, pagar, simular,
  acompanhar.
- **Nome e preço saem dos `<li>`.** Não existe segunda tabela de preços. As
  bordas e as escolhas ("Guaraná ou Sprite", "3 sabores", "camarão, carne seca
  ou atum sólido") também são lidas do texto do cardápio.
- **O que a casa mudou por cima disso mora na `Loja`** (`loja.js`): preço novo,
  promoção, esgotado, ingrediente que acabou, estoque, bairros, preço da semana.
  `vender()` leva para a tela na hora. O JSON-LD não acompanha: ele vem do HTML.
- **Não há campo de cartão em lugar nenhum**, de propósito: numa demonstração
  alguém digitaria o cartão de verdade. O código do Pix é um texto que diz que
  não cobra (`pix-demonstracao.svg`).
- **Taxas, bairros, mínimo e tempos são EXEMPLO** (`PADRAO` no `loja.js`). A
  casa ainda não disse os dela.
- Carrinho em `localStorage`; o que se escreve na entrega, em `sessionStorage`.
- O `+` chama `stopPropagation`: encostar nele não mostra a prova nem vira a
  página. A área de toque não cresce para o lado da faixa de virar.
- Página fechada do livro leva `inert`, senão o Tab entraria em botões que
  ninguém vê.
- Abrir o painel lateral põe uma entrada no histórico, para o voltar do celular
  fechá-lo em vez de sair do site. `scrollRestoration = 'manual'` ali impede a
  página de pular para o começo da seção na volta.
- **Duas regras a confirmar com o dono:** a meia a meia custa metade de cada
  sabor, e as esfihas de 2, 3 e 4 sabores escolhem entre as seis simples.
- A cerveja é "a partir de", então o total com ela também é.

### Três telas: cliente, pizzaria e entregador

Pedido do Dheryck: **o site que vai para a internet não mostra nada da
pizzaria.** Então tudo dela mora na pasta `casa/`, e o `index.html` não a cita:
nem link, nem rota, nem script. Não traga nada de lá para `assets/`, e **não
publique a pasta `casa/`** junto com o site.

- **Cliente:** `index.html`. Pede, paga e acompanha.
- **Pizzaria** (`#painel`, `casa/painel.js`): a campainha toca a cada pedido e
  quem atende faz três coisas: manda ao forno, marca pronto, diz que saiu.
  "Entregue" não é dela; há só um "Dar baixa por aqui" para o entregador que
  ficou sem celular.
- **Entregador** (`#entregador`, `casa/entregador.js`): só o que está na rua, o
  que cobrar, e confirmar a entrega em dois toques. Retirada não passa por ele.

Quem junta as três é `ferramentas/previa.py`, para a demonstração que se mostra
ao dono: ele põe o `casa/casa.js` no `index.html` e grava o site puro em
`cliente.html`. O `main.js` só oferece o encaixe `window.__pizzaMiaSite` e o
evento `pizzamia:pedido`.

### No ar: três endereços e o banco

`pizzamia.com.br` (cliente), `painel.pizzamia.com.br` (atendente e dono) e
`entrega.pizzamia.com.br` (motoboy). São `casa/painel.html` e
`casa/entrega.html`, com login em `casa/porta.js`. O dono tem a mais a aba
Equipe, onde cria e tira acessos (`supabase/functions/equipe`).

- **Quem protege é o banco, não a tela** (`supabase/migrations`). Ninguém
  escreve em tabela: só pelas funções, e cada uma confere quem chamou. O motoboy
  só lê o que está na rua e só consegue dizer "entregue".
- **O servidor refaz a conta** a partir da tabela `cardapio`, gerada do HTML por
  `ferramentas/cardapio_sql.js`. Total diferente do que a pessoa viu: o pedido
  volta com "um preço mudou". Mexeu em nome ou preço no HTML, regere e aplique.
- `Loja.servidor` separa as duas versões no código. Ali pedido só existe depois
  do sim do banco; nunca grave um de reserva no aparelho, porque a pessoa
  acharia que pediu.
- `loja.teste` no banco liga o pagamento simulado e desliga a trava do horário.
- O painel é avisado na hora pelo Realtime e ainda olha a cada 15s, caso caia.
- A chave em `assets/js/servidor.js` é a pública. A secreta nunca entra aqui.

A campainha vem ligada, mas navegador nenhum toca som antes de um toque na
página; por isso o aviso no alto do painel até alguém tocar na tela.

### O painel da pizzaria

Pedidos, Cozinha, Cardápio e Loja. Na demonstração não tem senha; no ar, tem.

"Acabou o palmito" tira de venda tudo que leva palmito: o ingrediente vem do
mesmo leitor que monta a pizza. Mussarela não está na lista, porque ela é base e
não peça.

Campo do painel grava ao sair ou no Enter e nunca é reescrito com o cursor
dentro; por isso as abas Cardápio e Loja se **acertam**, não se refazem.

### Onde os pedidos ficam

No aparelho (`localStorage`), e entre abas pelo evento `storage`. Na prévia
privada, `previa_banco.js` liga a `Loja` ao banco da prévia, e o pedido feito no
celular aparece no painel do computador. O site no ar usa o Supabase, pelo mesmo
encaixe, `window.__pizzaMiaBanco`.

## Palavra do tamanho da tela: no celular o tamanho é medido

PIZZA, MIA, CARDÁPIO e o nome do sabor no forno saíam cortados no celular do
Dheryck. Dentro de aplicativo, o Android aumenta **também fonte em `vw`** quando
a pessoa usa letra grande, então `35vw` não garante nada. Abaixo de 820px o
tamanho é `92vw / var(--larga)`, e `--larga` é a largura da palavra em `em`,
medida pela `.regua` (§0 do `main.js`) já com o aumento do aparelho. Não volte a
um `vw` fixo ali. No computador nada disso vale.

## Peso: o celular tem a própria pasta

`assets/img/m/` tem as mesmas imagens com menos pixels, feitas por
`ferramentas/leves.py`. Abaixo de 700px o `pizza.js` e o `main.js` pedem de lá e
o HTML usa `<picture>`. **Refez uma imagem grande, rode o script de novo**, senão
o celular mostra a velha. No celular só existem os quadros pares e o último.

- As fontes moram em `assets/fontes/`. Não volte ao Google Fonts: era uma ida a
  mais antes de a primeira letra aparecer.
- Os scripts são pedidos por `preload` no `<head>`. Sem isso as imagens passavam
  na frente e, em 4G ruim, a rede de segurança de 2,5s desligava a abertura.
- O couro da capa só desce quando o cardápio se aproxima (classe `vestido`).

## O mapa não pode falhar

A **placa** com o endereço, a rota e o Waze está no HTML. O mapa do Google entra
por cima dela pelo JS e só aparece depois de carregar. Se a página estiver num
lugar que proíbe quadros de fora (a prévia), a placa fica e ninguém vê erro.

## Abertura: a pizza é feita na sua frente

A abertura antiga (a esquina à noite, a lua virando logo) foi **trocada a
pedido do dono**: "feia, e sem conexão com o site". Não volte com ela. A regra
que ficou: **o que aparece na abertura fica no site**. Nada entra só para sair.

Na chegada, sem precisar rolar, ~6,2s:

1. **O balcão amarelo**, com PIZZA escrita em molho.
2. **A bola de massa** cai inteira, levanta farinha e é **aberta em três
   apertos**, deitada no balcão, com marca de dedo e beirada torta. Aberta, ela
   **se levanta** e fica de frente, no lugar da pizza do palco (pedido do dono).
3. **O molho** entra, passa da borda e **toma a tela**: o vermelho do palco é
   esse molho. Por onde ele passa, a palavra vira amarela.
4. **O queijo** derrete do meio para a borda, que assa junto, e **a calabresa**
   cai, na mesma receita e na mesma posição da pizza em 3D.
5. Os ingredientes saltam da pizza e entram a frase, o botão e os sabores.

O cabeçalho, com logo e telefone, está visível desde o primeiro instante.

### Como é feita

- `feito` guarda números de 0 a 1; a linha do tempo move, `pintarFeitura()` e
  `pintarPoca()` desenham. As formas moles saem de `onda()` e `mole()`.
- A massa deitada é `pintarMassa()`: tudo no próprio canvas, com fatias
  empilhadas para dar corpo, e não um `rotationX` no elemento. Assim o
  `#feitura` só leva `y` na queda, e a poça pode medir o centro dele a qualquer
  hora. `abre` é o raio, `torto` a beirada, `dedos` o aperto, `pe` o levantar,
  `giro` a volta. No fim valem 1, 0, 0, 1 e 0, que é a pizza do palco.
- A poça e a palavra amarela usam **a mesma beirada**: um `path` no SVG e um
  `clip-path: path()` na palavra. Mudou uma, muda a outra.
- `#feitura` é um canvas plano. Parado no alto é ele que se vê, porque é mais
  nítido que o quadro do 3D; nos primeiros 4% da sequência a 3D toma o lugar,
  com as duas girando juntas (`cruzar()` e `giroEm()`, §8). `giroEm` repete o
  giro de `ferramentas/pizza_blender.py`, e os 42 graus são a posição do
  quadro 00: refez a sequência, acerte os dois.
- `base-crua.webp` e `pecas-abertura.webp` saem de `ferramentas/massa_crua.py`,
  sem IA. A segunda existe para não esperar a folha de ingredientes (760 KB).
- Antes de o `main.js` arrumar a cena (classe `pronta`), só o balcão amarelo
  aparece. Sem isso o palco pronto piscaria antes da abertura.

### A abertura tem de ser pulável

`wheel`, `touchstart`, `keydown` e `pointerdown` levam a linha do tempo direto
ao fim (`pularAbertura`), mas só depois que ela começou: toque de quem espera a
página carregar não conta. Se as imagens não chegarem em 6s, ela também desiste
e mostra o site, com a pizza em 3D no lugar da plana.

### O celular pulava a abertura sozinho

O dono só via o site já pronto. Eram três causas, e nenhuma dava erro:

1. **`resize` pulava.** No Android a barra do navegador dispara `resize` logo na
   chegada. Agora ele só mede de novo o centro do molho.
2. **O relógio corria com a tela travada.** O aparelho engasga montando o
   cardápio e o GSAP cobrava esse tempo da abertura. `andar()` é um relógio
   próprio, com teto de 1/12 s por quadro. Não troque por `play()`.
3. **A prévia era um arquivo só de 15 MB**, e a rede de segurança de 2,5s
   desligava tudo antes de ele chegar. Hoje ela vai em arquivos separados.

## A logo despencando — e pousando no rodapé

Quem despenca é a **própria `.marca__logo`**. Não existe cópia. São **duas quedas e um pouso**: no fim da página ela para ao
lado do wordmark do rodapé, num tamanho tirado da altura dele (78%). Ali é o
fim do site, então ela para ali. Subir a página devolve tudo à vaga.

Ela pousa **em pé**: as duas quedas somam 1520 graus e o pouso soma 640, o que
dá 2160 — seis voltas exatas. Mexeu nos graus de uma queda, acerte o pouso.

**Queda, bamboleio e pouso moram numa linha do tempo só.** Em duas, o
bamboleio e o pouso disputariam o `x` do mesmo elemento e a logo nunca
chegaria no alvo.

**Onde ela para é ao lado do letreiro**, no espaço de 18% que a imagem deixa à
direita. A imagem é recortada rente às letras, então o retângulo dela é a caixa
do nome; o `yPercent` da entrada do letreiro é descontado na conta.

O alvo do pouso é calculado para o **scroll máximo**, não para onde o rodapé
está no instante do tween. E o centro natural da logo sai do retângulo menos
o `x`/`y` que o GSAP escreveu — rotação e escala giram em torno do centro e
não o deslocam, então só a translação conta.

O `.topo` é `sticky` e não tem `overflow:hidden`, então ela sai da caixa do
cabeçalho sem ser cortada, e a origem dela acompanha o alto da janela — é
isso que faz a queda ler como queda.

### A vaga se fecha por transform, nunca por layout

Quando a logo sai, o texto "PIZZA MIA" **desliza por `transform`** e o fundo da
pílula encolhe por `clip-path` (`--fecha`), os dois sem refluir nada.

Não anime `width`, `margin` nem `gap` para fechar essa vaga. Qualquer um
desses força o navegador a recalcular a caixa a cada quadro, e é exatamente
daí que vem o tremor. `transform` não reflui: a largura do `.marca` fica
constante do começo ao fim, e o texto anda liso.

### Medir a logo é `offsetWidth`, não o retângulo

O retângulo (`getBoundingClientRect`) inclui a **rotação da queda**: uma logo
de 36px girada mede até 49px de caixa. A vaga do cabeçalho media por ali e,
a cada refresh do ScrollTrigger com a logo girada, o texto deslizava mais do
que devia e ficava desalinhado para sempre. `offsetWidth` é a largura de
layout, imune ao transform.

### O bamboleio não pode usar `keyframes`

Dentro de `keyframes` o GSAP interpola com `easeEach`, que cai no
**power1.inOut** por padrão — justamente a curva que a exceção 1 proíbe em
tween preso ao scroll. O `ease: 'none'` do tween **não alcança** os trechos
entre quadros-chave. Por isso o bamboleio é uma sequência de `.to()` de
verdade, cada um com seu `ease: 'none'`.

A amplitude é **função**, com `invalidateOnRefresh`. Congelada na largura do
carregamento, girar o aparelho de paisagem para retrato jogava a logo para
fora da tela — medido: 6 de 60 amostras fora.

### A armadilha do `immediateRender`

`fromTo` escreve o estado inicial **no instante em que é criado**, não quando
chega a vez dele na linha do tempo. As três quedas são criadas em sequência,
então sem `immediateRender: false` da segunda em diante **vale o `from` da
última** — e a logo nasce em `y:-180`, fora da tela, no topo da página. O
cabeçalho carrega sem logo nenhuma, e nada no console avisa.

Vale para qualquer `fromTo` repetido na mesma linha do tempo sobre o mesmo
alvo.


## Sem componentes

O projeto ainda **não** tem camada de componentes. Nada de React, Vue, web
components ou um sistema de componentes próprio. É uma página só, em
`index.html`, com o CSS em um arquivo e o JS em outro. Quando for preciso
repetir um bloco, repita o HTML.

## Bibliotecas

Instaladas por npm e copiadas para `assets/vendor/`, então a página roda sem
build e sem CDN:

| Lib | Versão | Arquivo |
|---|---|---|
| GSAP | 3.13.0 | `assets/vendor/gsap.min.js` |
| ScrollTrigger | 3.13.0 | `assets/vendor/ScrollTrigger.min.js` |
| Lenis | 1.3.11 | `assets/vendor/lenis.min.js` + `lenis.css` |

Para atualizar: `npm install gsap@<v> lenis@<v>` e copiar os arquivos de
`node_modules/*/dist/` para `assets/vendor/`. `node_modules/` não vai para o
repositório.

## Acessibilidade e degradação

A página precisa continuar legível e utilizável nas três situações:

1. **Sem JavaScript** — o `<html>` começa com `class="no-js"`; um script
   inline troca para `js`. O CSS só esconde conteúdo sob `.js`.
2. **GSAP ou Lenis não carregam** — o `main.js` remove a classe `js` e sai
   antes de animar. Tudo aparece parado.
3. **`prefers-reduced-motion: reduce`** — Lenis não é iniciado, o scroll volta
   a ser o do navegador e nenhuma linha do tempo roda.

Nunca deixe conteúdo visível só por efeito de animação.

### Medir alcance é `elementFromPoint`, não `getBoundingClientRect`

Um elemento recortado por `overflow:hidden` de um ancestral **continua com
retângulo não-zero**. Testar `getBoundingClientRect().width > 1` dá "visível"
para conteúdo que ninguém alcança — foi assim que o menu quebrado passou por
um teste meu.

O teste que vale: `document.elementFromPoint` no centro do elemento devolve
ele mesmo (ou um filho dele)? Se devolver outra coisa, está inalcançável.

### O menu fechado mora sob `.js`

O estado fechado do menu do celular (`max-height:0`) é `.js .nav`, e só. Sem
JavaScript não há quem abra: a nav tem de **chegar aberta**, empilhada no
próprio cabeçalho (`position:static`), em vez de ficar como dropdown
recortado. Medido antes: nenhum dos seis links recebia o ponteiro.

O fechado também leva `visibility:hidden`, com atraso de 0.7s na transição
para a animação de fechar terminar antes. Recortados só por `max-height`, os
links continuavam **focáveis**: o Tab entrava nos seis e o foco sumia da tela,
sem anel visível em lugar nenhum (WCAG 2.4.7).

### A rede de segurança do `.js`

As três situações acima só valem **depois que o `main.js` consegue rodar** — e
ele vem atrás de três `<script>` bloqueantes das libs. Se essas libs penderem
(rede ruim, não falha instantânea), o CSS já escondeu o palco (atrás do balcão amarelo) e
`[data-entra]` sob `.js`, e não há quem reacenda: a tela fica amarela e **o botão
do telefone fica invisível** durante toda a espera. Medido: com as libs
penduradas 7s, opacidade 0 no CTA até o fim.

Por isso o script inline do `<head>` arma um `setTimeout` de 2,5s
(`window.__pmRede`). Passado esse tempo sem sinal do `main.js`, ele tira a
classe `js` e a página volta ao estado parado e legível. O `main.js` cancela
esse timer ao começar; se ele já tiver disparado (`window.__pmRevelou`), o
`main.js` **não reesconde para animar** — isso piscaria a página na cara de
quem acabou de esperar.

Os 2,5s são um meio-termo: carga normal termina muito antes (a rede não
dispara), e numa conexão lenta mas funcionando o visitante perde a abertura,
o que é melhor que uma tela preta. Não suba esse número sem medir.

### Chegar fora do topo não roda a abertura

F5 no meio da página, ou um link `/#cardapio`, carregam a página já rolada. A
abertura ali não tem sentido: a pessoa pediu outra seção.

`conferirEntrada()` manda a linha do tempo direto para o fim quando
`scrollY > 40` ou existe um `location.hash`. A conferência se repete no
`load`, porque o navegador às vezes só restaura o scroll depois.

## Estrutura

```
index.html            página única
assets/css/style.css  estilos
assets/js/pizza.js    o montador de pizzas (sem dependências)
assets/js/loja.js     o que está à venda e os pedidos
assets/js/main.js     Lenis + GSAP + ScrollTrigger, e o pedido
assets/js/banco.js    o site do cliente ligado ao banco (só no ar)
casa/                 painel e entregador (nunca junto com o site)
supabase/             o banco: tabelas, regras e a função da equipe
assets/img/           fotos da casa
assets/img/pizza/     bases, ingredientes, queijo, letreiro
assets/img/seq/       a pizza do palco, quadro a quadro, por sabor
assets/img/m/         versões leves, para o celular
assets/fontes/        Bagel Fat One e Figtree
ferramentas/          como as imagens foram feitas (o site não usa)
assets/vendor/        libs
```

## Conteúdo

- **O cardápio está completo**: as duas faces do impresso foram fotografadas
  e transcritas — 66 pizzas salgadas, 9 doces, 2 bordas, 17 esfihas por
  unidade, 8 pacotes e 9 bebidas. Os preços das pizzas terminam em `,99`; os
  das esfihas e bebidas, não. Não invente item nenhum: o que não estava na
  foto não entra.
- **O horário do impresso é diferente do que vai no site.** O cardápio diz
  "Dom a Qui 18h–23h, Sex e Sáb 18h–24h". O site diz "todos os dias, 18h à
  meia-noite", e **é o que vale** — decisão do dono em 18/10/2026. Não troque
  com base no impresso.
- **Não entra** a linha "preços sujeitos a alteração sem aviso prévio", embora
  esteja impressa no cardápio. Decisão do dono: os preços não mudam sem aviso.
- Preços das **promoções da semana**: continuam fora do site. Os do cartaz
  antigo não valem mais e os atuais não são conhecidos. Cada dia tem um link
  "Consultar preço" que liga.
- Fotos: use só as que a pizzaria forneceu. Imagens de Tripadvisor, Google ou
  Restaurant Guru são de terceiros e não entram.
- **Telefone: um só, (11) 2452-8022.** Confirmado pelo dono em 17/10/2026.
  Não troque pelo 2452-6575 com base em fonte externa: a placa da fachada, o
  rodapé do cardápio impresso e os guias da cidade dão o 6575 em primeiro
  lugar, e foi exatamente por isso que o site saiu errado uma vez. A linha que
  atende é a 8022. Se um dia mudar, troque em `index.html`, `privacidade.html`,
  `termos.html` e no `telephone` do JSON-LD.
- **Instagram oficial: `@pizzamia_1`.** Confirmado pelo dono. Existe um
  `@pizzamiagv` parecido que **não** é desta casa.
- **Horário: todos os dias, 18h à meia-noite.** Os dias vêm do próprio cartaz
  da casa, que anuncia promoção para os sete dias da semana.
- **Razão social e CNPJ:** La Casa Della Pizza Mia Ltda, 54.968.854/0001-95.
  Aparece no rodapé e nas páginas legais.

## Relógio: a hora é a da pizzaria, não a do visitante

**Tudo que depende de relógio lê `America/Sao_Paulo`.** Nunca `new Date()`
sozinho — isso dá a hora do aparelho de quem acessa. O ajudante
`agoraNaPizzaria()` (§3 do `main.js`) usa `Intl.DateTimeFormat`, é nativo e
devolve `{dia, minutos}` ou `null` quando o navegador não tem `Intl` ou recusa
o fuso.

Dois lugares usam: o **carimbo "HOJE"** da semana e o **selo de
aberto/fechado**. O carimbo errava em silêncio antes disso — quem abrisse o
site de outro fuso via o destaque no dia errado.

Os dois tratam o `null` de forma diferente, de propósito: o carimbo cai no
relógio do aparelho (errar o destaque de um dia é barato, e é melhor que a
semana ficar sem marca nenhuma); o selo **não aparece**, porque dizer "aberto"
com a casa fechada é pior que não dizer nada.

### O selo de aberto ou fechado

Fica no bloco do Horário da seção `#local`. Diz "Aberto agora · até
meia-noite" ou "Fechado · abre hoje às 18h".

- **A regra do horário mora em três lugares e os três têm de concordar:** o
  texto da seção, o `openingHoursSpecification` do JSON-LD e o selo. Mexeu em
  um, confira os outros dois.
- **`closes` é `23:59`, não `00:00`.** Pela documentação do Google para *local
  business*, `opens` e `closes` ambos em `00:00` significam **fechado o dia
  inteiro**. Meia-noite como fim de expediente se escreve `23:59`. Não
  "corrija" isso de volta.
- **O selo nasce `hidden` no HTML e quem o acende é o JS.** Sem JavaScript ele
  não aparece e o horário fixo continua dizendo tudo — o selo é conforto, o
  horário é conteúdo.
- **Ele não fica sob a classe `.js`.** Essa classe é removida quando GSAP ou
  Lenis falham, e o selo não é animação: tem de aparecer mesmo assim. Por isso
  vive na §3, antes do portão do `anima`.
- **Nenhuma animação, e isso é a regra e a degradação apontando para o mesmo
  lugar.** O projeto manda todo movimento para o GSAP, e o selo precisa
  funcionar sem GSAP. Então ele não se move: sem `transition`, sem
  `@keyframes`, sem pulsar. O ponto muda de cor, e só.
- **Reconfere a cada 60s**, reescrevendo só quando o texto muda de fato, senão
  o `aria-live` repete a mesma frase para o leitor de tela.

## Dados estruturados e publicação

O `index.html` tem um bloco JSON-LD (`Restaurant` + `Menu`) no `<head>`. Ele é
**gerado a partir do próprio HTML** da página, lendo os `<li class="ticket__item">` das seis seções,
para nunca divergir do que está na tela. Mexeu nos sabores, regere — a receita
está no README.

O domínio é **`pizzamia.com.br`**, no apex, sem `www`. Ele aparece em quatro
lugares que têm de concordar: o JSON-LD, o `canonical` e o `og:url` do
`index.html`, o `sitemap.xml` e o `robots.txt`. Mudou o domínio, mude nos
quatro — URL que não resolve vale o mesmo que URL nenhuma. As páginas legais
têm `canonical` próprio, apontando para elas mesmas.

### O site tem de responder na RAIZ do domínio

`robots.txt` só é lido na raiz do host (RFC 9309). Servido num subcaminho — o
que acontece no GitHub Pages **sem** domínio próprio,
`usuario.github.io/007-s-repository/` — **o arquivo nunca é buscado**, e as 13
linhas que liberam GPTBot, ClaudeBot, PerplexityBot e Google-Extended deixam de
existir para quem interessa. Nada avisa: nenhum erro, nenhuma página quebrada.
O `_headers` também é ignorado.

O `README` traz as opções em ordem. Não feche esses agentes sem o dono pedir, e
não publique em subcaminho achando que tanto faz.
