/* =========================================================
   Pizza Mia — a parte da pizzaria

   O SITE DO CLIENTE NAO CARREGA NADA DESTA PASTA. index.html nao cita este
   arquivo; quem o poe na pagina e ferramentas/previa.py, so na demonstracao.
   Nao publique a pasta casa/ junto com o site.

   Duas telas, em #painel (quem atende) e #entregador (quem leva). No site
   definitivo cada uma vira pagina propria, com login.
   ========================================================= */
(function () {
  'use strict';

  var site = window.__pizzaMiaSite;
  if (!site) { return; }
  var raiz = document.documentElement;
  var TELAS = {
    painel: { js: 'casa/painel.js', dona: 'PainelDaCasa' },
    entregador: { js: 'casa/entregador.js', dona: 'TelaDoEntregador' }
  };
  var vez = null, folha = null;

  function el(tag, classe, texto) {
    var e = document.createElement(tag);
    if (classe) { e.className = classe; }
    if (texto != null) { e.textContent = texto; }
    return e;
  }

  function chamar(nome) {
    var t = TELAS[nome], dona = window[t.dona];
    if (vez !== nome) { return; }
    if (dona && folha.sheet) {
      dona.abrir(t.caixa, { itens: site.itens, anima: site.anima, fechar: function () {
        try { history.replaceState(null, '', location.href.split('#')[0]); } catch (erro) { location.hash = ''; }
        rota();
      } });
      return;
    }
    if (t.pedido) { return; }
    t.pedido = true;
    var js = el('script'); js.src = t.js;
    js.onload = function () { chamar(nome); };
    js.onerror = falha; document.body.appendChild(js);
  }
  function falha() { if (vez) { TELAS[vez].caixa.textContent = 'Esta tela não carregou. Confira a internet e recarregue a página.'; } }

  // o site atras da tela sai do Tab e do leitor de tela
  function atras(caixa) {
    Array.prototype.forEach.call(document.body.children, function (x) { x.inert = !!caixa && x !== caixa; });
  }
  function rota() {
    var quer = TELAS[location.hash.slice(1)] ? location.hash.slice(1) : null;
    if (quer === vez) { return; }
    if (vez) {
      TELAS[vez].caixa.hidden = true;
      if (window[TELAS[vez].dona]) { window[TELAS[vez].dona].fechar(); }
    }
    vez = quer;
    if (!quer) { raiz.classList.remove('na-casa'); atras(null); site.travar(false); return; }
    site.largar();
    if (!folha) {
      folha = el('link'); folha.rel = 'stylesheet'; folha.href = 'casa/painel.css';
      folha.onload = function () { if (vez) { chamar(vez); } };
      folha.onerror = falha; document.head.appendChild(folha);
    }
    var t = TELAS[quer];
    if (!t.caixa) { t.caixa = el('div', 'casa'); t.caixa.setAttribute('data-lenis-prevent', ''); document.body.appendChild(t.caixa); }
    t.caixa.hidden = false; atras(t.caixa); raiz.classList.add('na-casa'); site.travar(true); chamar(quer);
  }
  window.addEventListener('hashchange', rota);
  setTimeout(rota, 0);

  /* ---- os atalhos da demonstracao ---- */
  document.addEventListener('pizzamia:pedido', function (e) {
    var b = el('button', 'botao botao--contorno balcao__acao', 'Ver como a casa recebe');
    b.type = 'button';
    b.addEventListener('click', function () { site.largar(); location.hash = 'painel'; });
    e.detail.insertBefore(b, e.detail.lastChild);
  });
  var rodape = document.querySelector('.rodape__legal');
  if (rodape) {
    var p = el('p', 'rodape__creditos', 'Só nesta demonstração: ');
    [['#painel', 'Painel da pizzaria'], ['#entregador', 'Tela do entregador'], ['cliente.html', 'Site do cliente']].forEach(function (x, i) {
      if (i) { p.appendChild(document.createTextNode(' · ')); }
      var a = el('a', 'elo', x[1]); a.href = x[0]; p.appendChild(a);
    });
    rodape.appendChild(p);
  }
})();
