# Site da Pizza Mia

Site institucional da **Pizza Mia** — pizzaria e rodízio em Vila Galvão,
Guarulhos / SP.

Site estático: HTML, CSS e JavaScript. Não tem build, não tem framework e não
depende de CDN — as bibliotecas ficam em `assets/vendor/`.

As regras do projeto estão no [`CLAUDE.md`](CLAUDE.md). A principal:
**toda animação usa Lenis no scroll e GSAP no movimento.**

## Como ver no computador

Abra `index.html` no navegador, ou suba um servidor local (o mapa e as fontes
carregam melhor assim):

```bash
python3 -m http.server 8000
```

## Estrutura

```
index.html              página única
CLAUDE.md               regras do projeto
assets/
  css/style.css         estilos
  js/main.js            Lenis + GSAP + ScrollTrigger
  img/                  fotos da casa; pizza/ e seq/ são as imagens geradas
  vendor/               gsap, ScrollTrigger, lenis
  favicon.png
```

## Bibliotecas

```bash
npm install          # baixa para node_modules/
```

Os arquivos usados pela página ficam versionados em `assets/vendor/`, copiados
de `node_modules/*/dist/`. `node_modules/` não vai para o repositório.

| Lib | Versão |
|---|---|
| GSAP + ScrollTrigger | 3.13.0 |
| Lenis | 1.3.11 |

## Estrutura da página

| Seção | O que acontece |
|---|---|
| Abertura | a pizza é feita na sua frente e o molho transborda e pinta a tela |
| Palco | a pizza em 3D gira com a rolagem; quatro sabores repintam a página; as quatro ações; a fatia puxando queijo |
| Escolha e veja montar | as 75 pizzas do cardápio, montadas com os ingredientes que ele diz |
| O que temos na semana | um cartão por dia, hoje em destaque |
| Cardápio | o livro de couro, 111 itens; encostar num sabor mostra a pizza |
| Uma noite especial conosco | as três fotos da casa |
| Onde estamos | foto, mapa e o selo de aberto/fechado |
| Rodapé | o nome em massa e queijo, com a logo pousando ao lado |

O sistema visual e as regras de animação estão no `CLAUDE.md`.

## Como as imagens foram feitas

As fotos da casa são da pizzaria. **As pizzas, os ingredientes, o queijo e o
letreiro são imagens geradas** (IA e 3D), e o rodapé avisa que são
ilustrativas. Para refazer, na pasta `ferramentas/`:

1. `recorta.py` e `prepara.py` cortam as pranchas de ingredientes e montam
   `assets/img/pizza/ingredientes.webp` e as bases; `prepara_avulsos.py` corta
   as peças soltas.
2. `texturas.js` usa o montador do próprio site para pintar a textura da pizza
   de cada sabor do palco.
3. `pizza_blender.py` (Blender como módulo Python, `pip install bpy`) gira a
   pizza e puxa a fatia, quadro a quadro:
   `python pizza_blender.py calabresa.png 0 60 1 60 800 28 f_calabresa`
4. `quadros_webp.py` converte os quadros para `assets/img/seq/`.

5. `massa_crua.py` faz a massa sem nada e as duas peças da abertura.
6. `leves.py` faz as versões de celular em `assets/img/m/`. Rode depois de
   mexer em qualquer imagem.

Os originais em alta das pranchas não estão no repositório, por peso.

## O que ainda falta preencher

Marcado com `TODO` / comentário no código:

1. **Ingredientes do Hamburguer** — o cardápio está completo, 111 itens em
   seis seções, as duas faces do impresso transcritas. Só falta uma linha:
   os ingredientes do **Hamburguer** estavam cobertos por uma fita na foto.
2. **Preços das promoções da semana** — esses continuam fora do site: os do
   cartaz antigo não valem mais. Cada dia tem um link "Consultar preço" que
   liga. Dentro do bloco de segunda-feira em `index.html` há uma linha
   comentada mostrando como pôr o preço de volta.
3. ~~**Horário de funcionamento**~~ — **resolvido.** Vale o que o dono
   confirmou em 18/10/2026: todos os dias, das 18h à meia-noite. Os guias da
   cidade divergem entre si e do real; não sirva de fonte. O horário está em
   três lugares que têm de concordar: o texto da seção `#local`, o
   `openingHoursSpecification` do JSON-LD e o selo de aberto/fechado.
4. **Segunda unidade** — existe uma Pizza Mia na Av. São Paulo, 474, Cidade
   Brasil, (11) 2425-5960. Ainda não está no site.
5. **CNPJ** — 54.968.854/0001-95 veio de consulta pública. Vale o dono
   confirmar antes de publicar, porque é identificador legal.

## As fotos

Onde cada foto da casa aparece:

| Foto | Onde |
|---|---|
| `fachada-noite.jpg` | "Onde estamos" |
| `fachada.jpg` | cena 01 — "A casa na esquina" |
| `salao.jpg` | cena 02 — "Um bom ambiente" |
| `pizza-viagem.jpg` | cena 03 — "E também sai para viagem" |
| `logo.jpg` | cabeçalho, de onde cai até pousar no rodapé |

**Para conseguir mais fotos:** peça na própria pizzaria, que tem as originais.
As que aparecem no Tripadvisor, no Restaurant Guru e no Google são de clientes
e pertencem a quem tirou. A página oficial no Facebook
(`facebook.com/PizzariaMia`) tem fotos da própria casa — essas a pizzaria pode
autorizar.

## Três endereços, um banco

| Endereço | Quem usa | Pasta que vai para o ar |
|---|---|---|
| `pizzamia.com.br` | o cliente, sem login | `site/` |
| `painel.pizzamia.com.br` | atendente e dono | `painel/` |
| `entrega.pizzamia.com.br` | motoboy | `entrega/` |

`python ferramentas/publicar.py <saida>` monta as três; cada uma é um site
separado na hospedagem. **Não publique a raiz do repositório**: ela levaria a
pasta `casa/` junto. O banco é o Supabase (`supabase/`): as migrações, na ordem
do nome, e a função `equipe`.

**Primeiro dono:** crie o usuário no Supabase (Authentication, Users, Add user,
com "Auto Confirm") e ponha o e-mail dele em `privado.convites` com papel
`dono`. No primeiro login ele vira dono, e dali cria os outros na aba Equipe.

**Mudou o cardápio no `index.html`?** Rode `ferramentas/cardapio_sql.js` e
aplique o resultado no banco, senão o servidor recusa o pedido por preço
diferente.

### O que falta para valer

1. **Conta de pagamento no CNPJ da pizzaria** para Pix e cartão. Até lá os dois
   são simulados. Para aceitar pedido de verdade só com pagamento na entrega:
   `update loja set teste = false;`. Isso também liga a trava do horário.
2. **Da casa:** bairros, taxas, pedido mínimo, tempo de entrega, regra da meia a
   meia e sabores das esfihas de 2, 3 e 4.
3. **Apagar os pedidos de teste** antes de abrir.

## Dados estruturados (JSON-LD)

O `<head>` do `index.html` carrega um bloco `Restaurant` + `Menu` que diz em
dados o que a página diz em texto: endereço, telefone, horário e os 111 itens
do cardápio com preço, em seis `MenuSection`. É o que faz buscador e assistente de IA responderem "que horas
abre" e "quanto custa a portuguesa" sem adivinhar.

O bloco é **gerado a partir do próprio HTML**, lendo os
`<li class="ticket__item">`. Se mexer nos sabores, regere para não divergir do
que está na tela. Em resumo: ler os `ticket__nome`, `ticket__preco` e
`ticket__ing`, montar os `MenuItem` com `offers`, e substituir
o bloco inteiro.

## Antes de publicar

O domínio é **`pizzamia.com.br`**, no apex (sem `www`), e já está escrito em
`index.html` (JSON-LD, `canonical` e `og:url`), `sitemap.xml` e `robots.txt`.
Se um dia mudar, mude nos quatro.

1. **Servir o site na raiz do domínio.** Não num subcaminho — a razão está na
   seção de hospedagem abaixo, e é a diferença entre o `robots.txt` existir ou
   não para quem interessa.
2. **Atualizar as datas** do `sitemap.xml`.
3. **Conferir o `robots.txt` no ar**, em `pizzamia.com.br/robots.txt`. Tem de
   responder o arquivo deste repositório, com as 13 linhas de liberação dos
   rastreadores de IA. Alguns hosts servem um `robots.txt` próprio por cima —
   nesse caso o arquivo daqui não vale de nada e é preciso configurar no painel
   do host.
4. **Cache:** o `_headers` vale para Netlify e Cloudflare Pages. O GitHub
   Pages ignora e fixa o cache em 10 minutos, sem como mudar.
5. **Conferir o selo de aberto/fechado** depois no ar, em horário de casa
   aberta e fechada. Ele lê o fuso de São Paulo, não o do visitante.

## Páginas legais

`privacidade.html` e `termos.html` usam o mesmo CSS do site. A política de
privacidade declara o que realmente acontece: o pedido vai para o banco da pizzaria, e
o mapa do Google conecta o navegador do visitante ao Google.

**São minutas.** Valem como ponto de partida honesto, não como peça jurídica
revisada. Vale uma lida de alguém da área antes de publicar.

## Hospedar

### A regra que decide tudo: o site tem de responder na RAIZ do domínio

`robots.txt` só é lido na raiz do host — é o que diz a RFC 9309, e é como todo
rastreador se comporta. Num subcaminho, como
`usuario.github.io/007-s-repository/robots.txt`, **o arquivo nunca é buscado**.

Para este site isso não é detalhe. As 13 linhas do `robots.txt` que liberam
GPTBot, ClaudeBot, PerplexityBot, Google-Extended e companhia são o que permite
a pizzaria ser citada por IA. Num subcaminho elas deixam de existir, e **nada
avisa**: nenhum erro, nenhuma página quebrada. O `_headers` também é ignorado.

### As opções, em ordem

1. **Netlify ou Cloudflare Pages com `pizzamia.com.br`.** É o recomendado.
   Servem na raiz, respeitam o `_headers` e publicam direto do repositório.
2. **GitHub Pages com `pizzamia.com.br` ligado** (*Settings → Pages → Custom
   domain*). Funciona: com domínio próprio o site passa a responder na raiz e
   o `robots.txt` volta a ser lido. O `_headers` continua ignorado e o cache
   fica fixo em 10 minutos.
3. **GitHub Pages sem domínio próprio** — ou seja, `usuario.github.io/
   007-s-repository/`. **Não serve para este projeto**, pelo motivo acima.
   Se um dia alguém for por aqui achando que tanto faz: é esta a armadilha.
