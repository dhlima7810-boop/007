/* =========================================================
   Pizza Mia — o site do cliente ligado ao banco

   So duas coisas saem daqui: fazer um pedido e perguntar pelo proprio pedido.
   O cliente nao tem login, e o banco nao devolve pedido de mais ninguem.
   Vem antes do loja.js. Quem poe este arquivo na pagina e
   ferramentas/publicar.py; o index.html puro segue como demonstracao.
   ========================================================= */
(function () {
  'use strict';

  var S = window.__pizzaMiaServidor, GAVETA = 'pizzamia.meupedido', LIGUE = ' Se preferir, ligue (11) 2452-8022.';
  var DITO = {
    PAUSADO: 'A casa pausou os pedidos pelo site por alguns minutos.' + LIGUE,
    FECHADO: 'A casa está fechada agora. Os pedidos abrem às 18h.',
    DADOS_INVALIDOS: 'Confira o nome, o telefone e o endereço.',
    BAIRRO: 'A entrega não chega mais nesse bairro.' + LIGUE,
    ACABOU: 'Algo do seu carrinho acabou agora há pouco. Volte ao carrinho para ver.',
    MINIMO: 'O pedido ficou abaixo do mínimo para entrega.',
    PRECO_MUDOU: 'Um preço mudou enquanto você pedia. Confira o novo total e envie de novo.',
    TROCO: 'O valor para troco é menor que o total.',
    SEM_PAGAMENTO_ONLINE: 'O pagamento pelo site ainda não está ligado. Escolha pagar na entrega.',
    MUITOS_PEDIDOS: 'Foram muitos pedidos seguidos. Espere alguns minutos.' + LIGUE
  };
  var guardado = {}, avisaLoja = null, avisaPedidos = null, acabou = false;
  try { guardado = JSON.parse(localStorage.getItem(GAVETA)) || {}; } catch (erro) {}
  function guardar() { try { localStorage.setItem(GAVETA, JSON.stringify(guardado)); } catch (erro) {} }

  function falar(caminho, corpo) {
    var para = window.AbortController ? new AbortController() : null;
    var t = setTimeout(function () { if (para) { para.abort(); } }, 15000);
    return fetch(S.url + '/rest/v1/' + caminho, {
      method: corpo ? 'POST' : 'GET', body: corpo ? JSON.stringify(corpo) : undefined, signal: para ? para.signal : undefined, cache: 'no-store',
      headers: { apikey: S.chave, 'Content-Type': 'application/json' }
    }).then(function (r) {
      return r.json().then(function (j) { if (!r.ok) { throw { codigo: j.message }; } return j; });
    }).then(function (j) { clearTimeout(t); return j; }, function (e) { clearTimeout(t); throw e; });
  }
  function sorteia() {
    if (window.crypto.randomUUID) { return crypto.randomUUID(); }
    var b = crypto.getRandomValues(new Uint8Array(16)); b[6] = b[6] & 15 | 64; b[8] = b[8] & 63 | 128;
    return Array.prototype.map.call(b, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('').replace(/^(.{8})(.{4})(.{4})(.{4})/, '$1-$2-$3-$4-');
  }
  // a tela usa `end` e milissegundos; o banco, `endereco` e data
  function traduz(p) { p.em = Date.parse(p.em); p.end = p.endereco; delete p.endereco; return p; }

  function verLoja() { return falar('loja?select=dados,teste').then(function (l) { S.teste = l[0].teste; if (avisaLoja) { avisaLoja(l[0].dados); } }); }
  function verPedido() {
    if (!guardado.id || acabou) { return Promise.resolve(); }
    return falar('rpc/acompanhar_pedido', { p_id: guardado.id }).then(function (p) {
      if (!p) { guardado = {}; guardar(); avisaPedidos([]); return; }
      acabou = p.estado === 'fim' || p.estado === 'cancelado';
      avisaPedidos([traduz(p)]);
    });
  }
  function nada() {}
  var volta = 0;
  setInterval(function () {
    if (document.hidden || !avisaLoja) { return; }
    volta++;
    verPedido().catch(nada);
    if (volta % 6 === 0) { verLoja().catch(nada); }
  }, 8000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden && avisaLoja) { verLoja().catch(nada); verPedido().catch(nada); } });

  window.__pizzaMiaBanco = Promise.resolve({
    ouvir: function (aoMudarLoja, aoMudarPedidos) {
      avisaLoja = aoMudarLoja; avisaPedidos = aoMudarPedidos;
      verLoja().then(verPedido).catch(nada);
    },
    pedir: function (p) {
      // o mesmo pedido mandado de novo leva o mesmo id: se o primeiro chegou e
      // so a resposta se perdeu, o banco devolve ele em vez de fazer outro
      var marca = JSON.stringify(p);
      if (guardado.marca !== marca) { guardado = { id: null, tenta: sorteia(), marca: marca }; guardar(); }
      return falar('rpc/fazer_pedido', { p_id: guardado.tenta, p: p }).then(function (feito) {
        guardado = { id: feito.id }; acabou = false; guardar();
        return traduz(feito);
      }, function (e) {
        if (e && e.codigo) { guardado = {}; guardar(); return verLoja().catch(nada).then(function () { throw { codigo: e.codigo, diz: DITO[e.codigo] || 'O pedido não foi aceito.' + LIGUE }; }); }
        throw { codigo: 'REDE', diz: 'Sem resposta da internet. Toque de novo para tentar: o pedido não sai em dobro.' + LIGUE };
      });
    }
  });
})();
