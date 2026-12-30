/* So na previa privada (claude.ai): liga a loja ao banco da propria previa,
   para o celular do cliente e o painel no computador conversarem ao vivo.
   O site publicado nao leva este arquivo. */
window.__pizzaMiaBanco = (async function () {
  if (!window.claude || !window.claude.use) { return null; }
  var db = await window.claude.use('db');
  if (!db) { return null; }
  var filas = {};
  // uma gravacao por vez em cada documento
  function emFila(chave, faz) {
    var p = (filas[chave] || Promise.resolve()).catch(function () {}).then(faz);
    filas[chave] = p;
    return p;
  }
  return {
    ouvir: function (aoMudarLoja, aoMudarPedidos, aoFalhar) {
      db.doc('loja/config').onSnapshot(function (s) {
        if (!s.metadata.fromCache || s.exists) { aoMudarLoja(s.exists ? s.data() : {}); }
      }, aoFalhar);
      db.collection('pedidos').onSnapshot(function (s) {
        if (s.metadata.fromCache && s.empty) { return; }
        aoMudarPedidos(s.docs.map(function (d) { return d.data(); }));
      }, aoFalhar);
    },
    gravarLoja: function (c) { return emFila('loja', function () { return db.doc('loja/config').set(c); }); },
    gravarPedido: function (p) { return emFila(p.id, function () { return db.doc('pedidos/' + p.id).set(p); }); },
    apagarPedido: function (id) { return emFila(id, function () { return db.doc('pedidos/' + id).delete(); }); }
  };
})().catch(function () { return null; });
