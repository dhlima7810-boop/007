/* =========================================================
   Pizza Pipa — o montador de pizzas

   Desenha a pizza de qualquer sabor do cardapio a partir do que o
   PROPRIO CARDAPIO diz que ela leva. Nao existe lista de receitas
   aqui: o texto do <span class="ticket__ing"> e lido e cada palavra
   conhecida vira um ingrediente. Mudou o cardapio, mudou a pizza.

   Sem dependencias e sem animacao: devolve as pecas e sabe pintar um
   instante `t`. Quem move `t` e o GSAP, no main.js.
   ========================================================= */
(function () {
  'use strict';

  var PASTA = 'assets/img/pizza/';
  // no telefone, bases e ingredientes vem da pasta leve (ferramentas/leves.py)
  var LEVE = window.innerWidth < 700;
  function endereco(arq) { return (LEVE && /^(base-|ingredientes)/.test(arq) ? 'assets/img/m/pizza/' : PASTA) + arq; }
  var CELULA = 224, COLUNAS = 8;
  // a ordem e a das celulas de ingredientes.webp
  var NOMES = ('calabresa pepperoni salame presunto bacon cebola tomate manjericao ' +
    'alho champignon ovo palmito ervilha milho brocolis escarola ' +
    'camarao aliche frango carneseca atum lombo peru hamburguer ' +
    'calabresamoida bolonhesa batata pimenta gorgonzola parmesao provolone catupiry ' +
    'banana morango goiabada coco granulado chocolate chocobranco doceleite ' +
    'condensado canela barbecue derretida ralada oregano tomateiro massa').split(' ');

  // [como aparece no cardapio, ingrediente]. A ordem importa: "calabresa
  // moida" tem de ser testada antes de "calabresa".
  var PALAVRAS = [
    [/calabresa mo[ií]da/, 'calabresamoida'], [/calabresa/, 'calabresa'],
    [/pepperoni/, 'pepperoni'], [/salame/, 'salame'], [/presunto/, 'presunto'],
    [/bacon/, 'bacon'], [/cebol/, 'cebola'], [/tomate/, 'tomate'],
    [/manjeric/, 'manjericao'], [/\balho/, 'alho'], [/champignon/, 'champignon'],
    [/\bovos?\b/, 'ovo'], [/palmito/, 'palmito'], [/ervilha/, 'ervilha'],
    [/milho/, 'milho'], [/br[oó]colis/, 'brocolis'], [/escarola/, 'escarola'],
    [/camar[aã]o/, 'camarao'], [/aliche/, 'aliche'], [/frango/, 'frango'],
    [/carne seca/, 'carneseca'], [/atum/, 'atum'], [/lombo/, 'lombo'],
    [/peru/, 'peru'], [/hamb[uú]rguer/, 'hamburguer'], [/bolonhesa/, 'bolonhesa'],
    [/batata/, 'batata'], [/pimenta/, 'pimenta'], [/gorgonzola/, 'gorgonzola'],
    [/parmes[aã]o/, 'parmesao'], [/provolone/, 'provolone'], [/catupiry/, 'catupiry'],
    [/banana/, 'banana'], [/morango/, 'morango'], [/goiabada/, 'goiabada'],
    [/coco/, 'coco'], [/granulado/, 'granulado'], [/chocolate branco/, 'chocobranco'],
    [/canela/, 'canela'], [/barbecue/, 'barbecue']
  ];

  // tamanho (fracao do raio), quantas pecas quando esta sozinho, e camada:
  // 0 fica por baixo, 2 por cima
  var FEITIO = {
    calabresa: [.32, 26, 1], pepperoni: [.31, 24, 1], salame: [.36, 18, 0], presunto: [.46, 15, 0],
    bacon: [.27, 20, 2], cebola: [.33, 13, 2], tomate: [.40, 11, 1], manjericao: [.28, 9, 2],
    alho: [.25, 20, 2], champignon: [.27, 20, 1], ovo: [.36, 9, 1], palmito: [.28, 17, 1],
    ervilha: [.22, 16, 2], milho: [.26, 22, 1], brocolis: [.32, 16, 1], escarola: [.42, 22, 0],
    camarao: [.29, 20, 1], aliche: [.40, 13, 1], frango: [.36, 22, 0], carneseca: [.35, 22, 0],
    atum: [.35, 23, 0], lombo: [.42, 15, 0], peru: [.44, 15, 0], hamburguer: [.33, 17, 1],
    calabresamoida: [.32, 24, 0], bolonhesa: [.40, 15, 0], batata: [.36, 19, 1], pimenta: [.18, 11, 2],
    gorgonzola: [.25, 18, 1], parmesao: [.26, 16, 2], provolone: [.42, 13, 0], catupiry: [.25, 18, 2],
    banana: [.31, 22, 1], morango: [.30, 22, 1], goiabada: [.25, 19, 1], coco: [.30, 24, 2],
    granulado: [.32, 24, 2], chocolate: [.46, 9, 2], chocobranco: [.46, 9, 2], canela: [.44, 10, 2],
    barbecue: [.44, 8, 2]
  };

  function lerSabor(ing, nome) {
    var t = (ing || nome || '').toLowerCase(), achou = [];
    PALAVRAS.forEach(function (p) {
      if (p[0].test(t)) {
        achou.push(p[1]);
        // tira o que ja foi reconhecido, senao "calabresa moida" conta duas vezes
        t = t.replace(new RegExp(p[0].source, 'g'), ' ');
      }
    });
    var base = 'molho';
    if (/chocolate derretido/.test(ing)) { base = 'choco'; }
    else if (/doce de leite/.test(ing)) { base = 'doce'; }
    else if (/condensado|chocolate branco/.test(ing)) { base = 'creme'; }
    else if (/mussarela/.test(ing)) { base = 'mussa'; }
    if (/ e chocolate$/.test(ing)) { achou.push('chocolate'); }
    return { base: base, ingredientes: achou };
  }

  // sorteio com semente: o mesmo sabor monta sempre a mesma pizza
  function semente(txt) {
    var h = 2166136261;
    for (var i = 0; i < txt.length; i++) { h = Math.imul(h ^ txt.charCodeAt(i), 16777619); }
    return function () {
      h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909);
      return ((h ^= h >>> 16) >>> 0) / 4294967296;
    };
  }

  // esfiha: a mesma massa aberta, so que pequena — cabe pouca coisa em cima
  // e cada peca aparece maior
  function montar(nome, ing, esfiha) {
    var sabor = lerSabor(ing, nome), sorte = semente(nome), pecas = [];
    var n = sabor.ingredientes.length;
    sabor.ingredientes.forEach(function (id, k) {
      var f = FEITIO[id];
      var quantas = Math.max(5, Math.round(f[1] * (n === 1 ? 1 : n === 2 ? .74 : n === 3 ? .58 : .46) * (esfiha ? .34 : 1)));
      var fase = sorte() * 6.283;
      for (var i = 0; i < quantas; i++) {
        // girassol: espalha por igual sem fileira aparente
        var r = Math.sqrt((i + .55) / quantas) * (.735 - f[0] * .28);
        var a = fase + i * 2.39996 + (sorte() - .5) * .34;
        r = Math.max(0, r + (sorte() - .5) * .05);
        pecas.push({
          id: id, x: Math.cos(a) * r, y: Math.sin(a) * r,
          lado: f[0] * (.9 + sorte() * .22) * (esfiha ? 1.75 : 1), giro: sorte() * 6.283,
          camada: f[2], vez: k / n + (i / quantas) / n
        });
      }
    });
    pecas.sort(function (a, b) { return a.camada - b.camada || a.vez - b.vez; });
    return { nome: nome, base: sabor.base, ingredientes: sabor.ingredientes, pecas: pecas };
  }

  var guardadas = {};
  function imagem(arq) {
    if (!guardadas[arq]) {
      guardadas[arq] = new Promise(function (ok, ruim) {
        var i = new Image();
        i.onload = function () {
          i.celula = arq === 'ingredientes.webp' ? i.naturalWidth / COLUNAS : CELULA;
          ok(i);
        };
        i.onerror = function () { delete guardadas[arq]; ruim(new Error(arq)); };
        i.src = endereco(arq);
      });
    }
    return guardadas[arq];
  }
  function carregar(pizza) {
    return Promise.all([imagem('base-' + pizza.base + '.webp'), imagem('ingredientes.webp')])
      .then(function (r) { pizza.fundo = r[0]; pizza.folha = r[1]; return pizza; });
  }

  function peca(ctx, pizza, p, q) {
    var L = ctx.canvas.width, R = L / 2, alto = Math.pow(1 - q, 3);
    var s = p.lado * R * (1 + alto * 1.5), i = NOMES.indexOf(p.id);
    ctx.globalAlpha = Math.min(1, q * 4);
    ctx.shadowColor = 'rgba(58,16,4,.55)';
    ctx.shadowBlur = L * (.009 + alto * .03);
    ctx.shadowOffsetX = L * (.003 + alto * .05);
    ctx.shadowOffsetY = L * (.006 + alto * .08);
    ctx.setTransform(1, 0, 0, 1, R + p.x * R, R + p.y * R - alto * L * .12);
    ctx.rotate(p.giro + alto * 2.4);
    var C = pizza.folha.celula;
    ctx.drawImage(pizza.folha, i % COLUNAS * C, Math.floor(i / COLUNAS) * C, C, C, -s / 2, -s / 2, s, s);
  }
  function limpar(ctx) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1; ctx.shadowColor = 'transparent';
  }

  // t = 0 so a base; t = 1 pronta. Cada peca cai no seu pedaco de t.
  // As pecas ja assentadas ficam guardadas num canvas a parte: sombra
  // desfocada em quarenta pecas por quadro nao cabe num celular.
  function pintar(ctx, pizza, t) {
    var L = ctx.canvas.width, g = pizza.guarda, n = pizza.pecas.length, k;
    function quanto(p) { return t >= 1 ? 1 : Math.max(0, Math.min(1, (t - p.vez * .62) / .38)); }
    if (!g || g.lado !== L || t < g.t) {
      var c = document.createElement('canvas'); c.width = c.height = L;
      g = pizza.guarda = { lado: L, tela: c, ctx: c.getContext('2d'), prontas: 0 };
      g.ctx.drawImage(pizza.fundo, 0, 0, L, L);
    }
    g.t = t;
    while (g.prontas < n && quanto(pizza.pecas[g.prontas]) >= 1) {
      peca(g.ctx, pizza, pizza.pecas[g.prontas++], 1); limpar(g.ctx);
    }
    limpar(ctx);
    ctx.clearRect(0, 0, L, L);
    ctx.drawImage(g.tela, 0, 0);
    for (k = g.prontas; k < n; k++) {
      var q = quanto(pizza.pecas[k]);
      if (q > 0) { peca(ctx, pizza, pizza.pecas[k], q); }
    }
    limpar(ctx);
    if (t >= 1) { pizza.guarda = null; }
  }

  // um ingrediente solto, para as fichas e para o que flutua no topo
  function soltar(ctx, id) {
    return imagem('ingredientes.webp').then(function (f) {
      var i = NOMES.indexOf(id), L = ctx.canvas.width;
      ctx.clearRect(0, 0, L, L);
      var C = f.celula;
      ctx.drawImage(f, i % COLUNAS * C, Math.floor(i / COLUNAS) * C, C, C, 0, 0, L, L);
    });
  }

  window.PizzaPipa = { imagem: imagem, montar: montar, carregar: carregar, pintar: pintar, soltar: soltar };
})();
