# Pizza Pipa

Site conceito de uma pizzaria **fictícia**, feito para portfólio. Nome, logo,
endereço, telefone, preços e promoções são inventados.

HTML, CSS e JavaScript puros, com GSAP e Lenis (em `assets/vendor/`). Sem
build. Para ver: `python3 -m http.server 8000` e abra `localhost:8000`.

- `index.html`: o site. A abertura faz a pizza, a rolagem gira a pizza em 3D,
  75 sabores se montam, o cardápio é um livro, e o pedido vai do carrinho ao
  acompanhamento, em demonstração.
- `index.html#painel` e `#entregador` (pasta `casa/`): o outro lado do pedido.
- `ferramentas/previa.py pasta`: separa só o que vai para o ar.
- `ferramentas/marca_ficticia.py`: refaz a logo, o letreiro e as fotos.

Fotos: Pexels 38498843, 18859064, 9353420 e 18126715. Fontes: Bagel Fat One e
Figtree, licenças em `assets/fontes/`.
