/* =========================================================
   Pizza Mia — a tela do entregador (#entregador)

   So o que esta na rua: para onde, com quem falar, quanto cobrar, e um botao
   para dizer que entregou. Nao ve preco, cardapio, vendas nem a cozinha.
   ========================================================= */
(function () {
  'use strict';

  var Loja = window.Loja, reais = Loja.reais;
  var raiz = null, ctx = null, vivo = false, relogio = null, vistos = null, desenho = '', P = {};

  function el(tag, classe, texto) {
    var e = document.createElement(tag);
    if (classe) { e.className = classe; }
    if (texto != null) { e.textContent = texto; }
    if (tag === 'button') { e.type = 'button'; }
    return e;
  }
  function dia(ts) { return new Date(ts).toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }); }
  function hora(ts) { return new Date(ts).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' }); }
  function ha(ts) { var m = Math.max(0, Math.round((Date.now() - ts) / 60000)); return m < 1 ? 'saiu agora' : 'saiu há ' + m + ' min'; }
  function rua(e) { return e.rua + ', ' + e.num; }

  function cobrar(p) {
    if (p.pag.pago) { return ['Já está pago. Não cobre nada.', '']; }
    if (p.pag.modo === 'dinheiro') { return ['Cobrar ' + reais(p.total) + ' em dinheiro', p.pag.troco ? 'Leve troco para ' + p.pag.troco : '']; }
    return ['Cobrar ' + reais(p.total) + ' na maquininha', ''];
  }

  function cartao(p) {
    var c = el('article', 'comanda entrega'); c.dataset.id = p.id;
    var h = el('header'); h.appendChild(el('h2', '', 'Pedido ' + p.num));
    var t = el('time', '', ha(p.horas.saiu)); t.dataset.desde = p.horas.saiu; h.appendChild(t); c.appendChild(h);

    var e = el('p', 'entrega__onde'); e.appendChild(el('b', '', rua(p.end)));
    if (p.end.compl) { e.appendChild(el('span', '', p.end.compl)); }
    e.appendChild(el('span', '', p.end.bairro)); c.appendChild(e);
    c.appendChild(el('p', '', p.nome + ' · ' + p.fone));

    var a = el('div', 'entrega__atalhos'), r = el('a', 'p-leve', 'Abrir rota'), l = el('a', 'p-leve', 'Ligar para o cliente');
    r.href = 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(rua(p.end) + ', ' + p.end.bairro + ', Guarulhos - SP');
    r.target = '_blank'; r.rel = 'noopener'; l.href = 'tel:+55' + p.fone.replace(/\D/g, '');
    a.appendChild(r); a.appendChild(l); c.appendChild(a);

    var k = cobrar(p), q = el('p', 'entrega__cobra' + (p.pag.pago ? ' entrega__cobra--pago' : ''));
    q.appendChild(el('b', '', k[0])); if (k[1]) { q.appendChild(el('span', '', k[1])); } c.appendChild(q);
    c.appendChild(el('p', 'entrega__leva', 'Leva: ' + p.linhas.map(function (x) { return x.n + '× ' + x.nome; }).join(', ')));
    if (p.obs) { c.appendChild(el('p', 'comanda__obs', p.obs)); }

    // dois toques: um esbarrao no bolso nao encerra a entrega
    var b = el('button', 'p-botao entrega__fim', 'Confirmar entrega');
    b.addEventListener('click', function () {
      if (b.dataset.certeza) { Loja.andar(p.id, 'fim'); return; }
      b.dataset.certeza = '1'; b.textContent = 'Toque de novo: entreguei';
      setTimeout(function () { delete b.dataset.certeza; b.textContent = 'Confirmar entrega'; }, 5000);
    });
    c.appendChild(b);
    return c;
  }

  function mudou() {
    if (!vivo) { return; }
    var todos = Loja.pedidos().filter(function (p) { return p.tipo === 'entrega'; });
    var rua = todos.filter(function (p) { return p.estado === 'saiu'; }).sort(function (a, b) { return a.horas.saiu - b.horas.saiu; });
    var hoje = dia(Date.now()), feitas = todos.filter(function (p) { return p.estado === 'fim' && dia(p.horas.fim) === hoje; }).sort(function (a, b) { return b.horas.fim - a.horas.fim; });

    P.estado.textContent = Loja.falhou() ? 'A última confirmação não foi salva. Confira a internet e tente de novo.' : Loja.semSinal() ? 'Sem conexão: a lista pode estar atrasada. Confira a internet.' : ctx.servidor ? 'Oi, ' + ctx.nome + '.' : 'Demonstração, ainda sem senha.';
    P.estado.classList.toggle('p-estado--ruim', Loja.falhou() || Loja.semSinal());

    // so redesenha quando a lista muda, senao o segundo toque se perderia
    var novo = JSON.stringify([rua, feitas.length]);
    if (novo === desenho) { return; }
    desenho = novo;
    var tinhaFoco = P.lista.contains(document.activeElement);
    P.titulo.textContent = rua.length ? (rua.length === 1 ? '1 entrega na rua' : rua.length + ' entregas na rua') : 'Nenhuma entrega na rua';
    P.lista.textContent = '';
    if (!rua.length) { P.lista.appendChild(el('p', 'p-vazio', 'Quando a pizzaria marcar “Saiu para entrega”, o pedido aparece aqui.')); }
    rua.forEach(function (p) {
      var c = cartao(p); P.lista.appendChild(c);
      if (vistos && !vistos[p.id] && ctx.anima) { gsap.from(c, { y: -40, opacity: 0, duration: .9, ease: 'expo.out', clearProps: 'transform,opacity' }); }
    });
    vistos = {}; rua.forEach(function (p) { vistos[p.id] = true; });
    if (tinhaFoco) { P.titulo.focus({ preventScroll: true }); }

    P.feitas.hidden = !feitas.length; P.feitas.textContent = '';
    P.feitas.appendChild(el('summary', '', 'Entregues hoje (' + feitas.length + ')'));
    feitas.forEach(function (p) {
      var l = el('p'); l.appendChild(el('b', '', String(p.num))); l.appendChild(el('span', '', p.end.rua + ', ' + p.end.num + ' · ' + p.end.bairro)); l.appendChild(el('span', '', hora(p.horas.fim))); P.feitas.appendChild(l);
    });
  }
  Loja.aoMudar(mudou);

  function montar() {
    raiz.textContent = '';
    if (!ctx.servidor) { raiz.setAttribute('role', 'dialog'); raiz.setAttribute('aria-modal', 'true'); raiz.setAttribute('aria-label', 'Entregas'); }
    var h = el('header', 'p-topo p-topo--so'), f = el('div', 'p-topo__linha'), img = new Image();
    img.src = 'assets/img/logo.jpg'; img.alt = ''; img.width = img.height = 44; f.appendChild(img);
    f.appendChild(el('h1', '', 'Entregas'));
    var v = el('button', 'p-leve p-leve--claro', ctx.servidor ? 'Sair' : 'Voltar ao site'); v.addEventListener('click', function () { ctx.fechar(); }); f.appendChild(v);
    h.appendChild(f); raiz.appendChild(h);
    P.estado = el('p', 'p-estado'); P.estado.setAttribute('role', 'status'); raiz.appendChild(P.estado);
    var c = el('div', 'p-corpo p-corpo--entrega');
    P.titulo = el('h2', 'entrega__titulo'); P.titulo.tabIndex = -1; P.titulo.setAttribute('aria-live', 'polite'); c.appendChild(P.titulo);
    P.lista = el('div', 'p-entregas'); c.appendChild(P.lista);
    P.feitas = el('details', 'p-fim'); c.appendChild(P.feitas);
    raiz.appendChild(c);
  }

  window.TelaDoEntregador = {
    abrir: function (onde, contexto) {
      ctx = contexto; vivo = true; vistos = null; desenho = '';
      if (raiz !== onde) { raiz = onde; montar(); }
      mudou(); clearInterval(relogio);
      relogio = setInterval(function () { raiz.querySelectorAll('[data-desde]').forEach(function (t) { t.textContent = ha(+t.dataset.desde); }); }, 20000);
      P.titulo.focus({ preventScroll: true });
    },
    fechar: function () { vivo = false; clearInterval(relogio); }
  };
})();
