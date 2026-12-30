/* =========================================================
   Pizza Mia — a loja: o que esta a venda, por quanto, e os pedidos

   E o unico lugar que o site do cliente (main.js, §5d) e o painel da casa
   (painel.js) dividem. Um escreve, o outro escuta.

   O CARDAPIO CONTINUA SENDO O HTML. Aqui so mora o que a casa mudou por
   cima dele: preco novo, promocao, esgotado, estoque, bairros. Sem nada
   gravado, vale o que esta no index.html.

   Onde grava: neste aparelho (localStorage). Quem quiser um banco de verdade
   poe em window.__pizzaMiaBanco uma promessa de { ouvir, gravarLoja,
   gravarPedido, apagarPedido } — e o que a previa faz
   (ferramentas/previa_banco.js), e e por ai que entra o servidor do site
   definitivo. O resto do codigo nao muda.

   Com window.__pizzaMiaServidor (o site publicado) quem manda e o banco: nada
   de loja nem de pedido fica no aparelho, e o pedido so existe depois que o
   banco responde. Ali quem escreve e assets/js/banco.js, no site, e
   casa/porta.js, no painel e na tela do entregador.
   ========================================================= */
(function () {
  'use strict';

  var GAVETA_LOJA = 'pizzamia.loja', GAVETA_PEDIDOS = 'pizzamia.pedidos';

  // EXEMPLO: taxas, minimo e tempos ainda nao foram ditos pela casa
  var PADRAO = {
    aceitando: true,
    pausados: {},      // item -> true
    acabou: {},        // ingrediente -> true: tira de venda tudo que o leva
    precos: {},        // item -> centavos, no lugar do preco do cardapio
    promos: {},        // item -> centavos
    estoque: {},       // item -> quantos restam; sem numero, nao controla
    semana: {},        // dia (0 a 6) -> centavos
    entrega: {
      exemplo: true, minimo: 4000, tempoEntrega: 50, tempoRetirada: 30,
      bairros: [
        { nome: 'Vila Galvão', taxa: 500 }, { nome: 'Vila Rosália', taxa: 700 },
        { nome: 'Gopoúva', taxa: 800 }, { nome: 'Picanço', taxa: 800 },
        { nome: 'Vila Augusta', taxa: 900 }, { nome: 'Torres Tibagy', taxa: 900 }
      ]
    }
  };

  // por onde o pedido anda. Retirada pula "saiu".
  var PASSOS = {
    entrega: ['novo', 'preparo', 'pronto', 'saiu', 'fim'],
    retirada: ['novo', 'preparo', 'pronto', 'fim']
  };
  var DITO = {
    novo: 'Recebido', preparo: 'No forno', pronto: 'Pronto', saiu: 'Saiu para entrega',
    fim: 'Entregue', cancelado: 'Cancelado'
  };

  var servidor = !!window.__pizzaMiaServidor;
  function copia(o) { return JSON.parse(JSON.stringify(o)); }
  function ler(g, vazio) {
    if (servidor) { return vazio; }
    try { return JSON.parse(localStorage.getItem(g)) || vazio; } catch (erro) { return vazio; }
  }
  function guardar(g, v) { if (servidor) { return; } try { localStorage.setItem(g, JSON.stringify(v)); } catch (erro) {} }

  var dita = ler(GAVETA_LOJA, {}), pedidos = ler(GAVETA_PEDIDOS, {});
  var ouvintes = [], banco = null, nascidos = {}, falhou = false, semSinal = false;

  function completa(c) {
    var r = copia(PADRAO);
    Object.keys(c || {}).forEach(function (k) { if (k in r) { r[k] = copia(c[k]); } });
    return r;
  }
  var loja = completa(dita);

  function avisar() { ouvintes.forEach(function (f) { f(); }); }
  // o banco recusou: a tela nao pode fingir que salvou
  function erroDeBanco() { falhou = true; avisar(); }
  function gravou() { if (falhou) { falhou = false; avisar(); } }
  function mandar(promessa) { promessa.then(gravou, erroDeBanco); }

  function mexer(faz) {
    if (servidor && !banco) { erroDeBanco(); return; }
    var c = copia(loja); faz(c); loja = c;
    if (banco) { mandar(banco.gravarLoja(copia(c))); } else { guardar(GAVETA_LOJA, c); }
    avisar();
  }
  function porPedido(p) {
    pedidos[p.id] = p;
    if (banco) { mandar(banco.gravarPedido(copia(p))); } else { nascidos[p.id] = true; guardar(GAVETA_PEDIDOS, pedidos); }
    avisar();
  }

  // outra aba deste aparelho mexeu
  window.addEventListener('storage', function (e) {
    if (banco) { return; }
    if (e.key === GAVETA_LOJA) { loja = completa(ler(GAVETA_LOJA, {})); avisar(); }
    if (e.key === GAVETA_PEDIDOS) { pedidos = ler(GAVETA_PEDIDOS, {}); avisar(); }
  });

  if (window.__pizzaMiaBanco) {
    window.__pizzaMiaBanco.then(function (b) {
      if (!b) { return; }
      b.ouvir(function (c) { banco = b; loja = completa(c); avisar(); }, function (lista) {
        var primeira = !banco || !banco.ligado; banco = b; b.ligado = true;
        var antes = pedidos; pedidos = {};
        lista.forEach(function (p) { pedidos[p.id] = copia(p); });
        // pedidos feitos aqui enquanto o banco nao respondia
        if (primeira) {
          Object.keys(nascidos).forEach(function (id) {
            if (antes[id] && !pedidos[id]) { pedidos[id] = antes[id]; mandar(b.gravarPedido(copia(antes[id]))); }
          });
        }
        semSinal = false; avisar();
      }, servidor ? function () { semSinal = true; avisar(); } : erroDeBanco);
    }).catch(function () {});
  }

  function lista() {
    return Object.keys(pedidos).map(function (k) { return pedidos[k]; }).sort(function (a, b) { return a.em - b.em; });
  }
  function mexerEstoque(p, sinal) {
    if (servidor) { return; }      // o banco ja descontou
    var toca = p.linhas.some(function (l) { return typeof loja.estoque[l.k] === 'number'; });
    if (!toca) { return; }
    mexer(function (c) {
      p.linhas.forEach(function (l) {
        if (typeof c.estoque[l.k] === 'number') { c.estoque[l.k] = Math.max(0, c.estoque[l.k] + sinal * l.n); }
      });
    });
  }

  window.Loja = {
    PADRAO: PADRAO,
    dados: function () { return loja; },
    mexer: mexer,
    aoMudar: function (f) { ouvintes.push(f); },
    sincroniza: function () { return !!banco; },
    falhou: function () { return falhou; },
    semSinal: function () { return semSinal; },
    servidor: servidor,
    // Pix e cartao de mentira: sempre na demonstracao, e no site ate a casa ligar a cobranca
    teste: function () { return !servidor || window.__pizzaMiaServidor.teste !== false; },

    // item: { k, base, ings }
    preco: function (it) {
      var cheio = typeof loja.precos[it.k] === 'number' ? loja.precos[it.k] : it.base;
      var promo = loja.promos[it.k];
      return { cheio: cheio, vale: typeof promo === 'number' && promo < cheio ? promo : cheio };
    },
    restam: function (it) { return typeof loja.estoque[it.k] === 'number' ? loja.estoque[it.k] : Infinity; },
    fora: function (it) {
      return !!loja.pausados[it.k] || loja.estoque[it.k] === 0 ||
        (it.ings || []).some(function (i) { return loja.acabou[i]; });
    },

    pedidos: lista,
    pedido: function (id) { return pedidos[id]; },
    receber: function (p) {
      p.em = Date.now();
      p.id = 'p' + p.em.toString(36) + Math.random().toString(36).slice(2, 6);
      p.num = lista().reduce(function (m, x) { return Math.max(m, x.num || 0); }, 100) + 1;
      p.estado = 'novo'; p.horas = { novo: p.em };
      porPedido(p); mexerEstoque(p, -1);
      return p;
    },
    // devolve uma promessa: no site publicado, so vale depois do sim do banco
    pedir: function (p) {
      if (!servidor) { return Promise.resolve(window.Loja.receber(p)); }
      return window.__pizzaMiaBanco.then(function (b) { return b.pedir(p); }).then(function (feito) {
        pedidos[feito.id] = feito; avisar(); return feito;
      });
    },
    passos: function (p) { return PASSOS[p.tipo]; },
    proximo: function (p) { var s = PASSOS[p.tipo]; return s[s.indexOf(p.estado) + 1] || null; },
    andar: function (id, para) {
      var p = pedidos[id]; if (!p || p.estado === para) { return; }
      p = copia(p); p.estado = para; p.horas[para] = Date.now();
      if (servidor) { if (banco) { pedidos[id] = p; mandar(banco.andar(id, para)); avisar(); } else { erroDeBanco(); } return; }
      porPedido(p);
      if (para === 'cancelado') { mexerEstoque(p, 1); }
    },
    dito: function (estado, tipo) {
      if (tipo === 'retirada' && estado === 'pronto') { return 'Pronto para retirar'; }
      return tipo === 'retirada' && estado === 'fim' ? 'Retirado' : DITO[estado];
    },
    zerar: function () {
      var todos = Object.keys(pedidos); pedidos = {}; nascidos = {};
      if (banco) { todos.forEach(function (id) { mandar(banco.apagarPedido(id)); }); } else { guardar(GAVETA_PEDIDOS, {}); }
      mexer(function (c) { Object.keys(c).forEach(function (k) { c[k] = copia(PADRAO[k]); }); });
    },
    reais: function (c) { return 'R$\u00a0' + Math.floor(c / 100).toLocaleString('pt-BR') + ',' + ('0' + c % 100).slice(-2); }
  };
})();
