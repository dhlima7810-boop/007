/* =========================================================
   Pizza Mia — o painel da casa (#painel)

   Pedidos, cozinha, cardapio e loja. Le e escreve so por `Loja` (loja.js); o
   site do cliente escuta a mesma `Loja`, entao preco, promocao e esgotado
   mudam la na hora, com a pagina aberta.

   Quem atende faz tres coisas: manda ao forno, marca pronto, diz que saiu.
   Quem diz que entregou e o entregador (entregador.js).

   Na demonstracao (#painel) nao tem senha. No site publicado e uma pagina
   propria, casa/painel.html, e quem abre a porta e casa/porta.js: so entra
   atendente e dono, e a aba Equipe e so do dono.
   ========================================================= */
(function () {
  'use strict';

  var Loja = window.Loja, reais = Loja.reais;
  var raiz = null, corpo = null, ctx = null, aba = 'pedidos', vivo = false, relogio = null;
  var acertar = function () {};       // cada aba diz como se atualizar
  var vistos = null, som = null, querSom = true;

  var ABAS = [['pedidos', 'Pedidos'], ['cozinha', 'Cozinha'], ['cardapio', 'Cardápio'], ['loja', 'Loja']];
  var SECOES = [['salgadas', 'Salgadas'], ['doces', 'Doces'], ['bordas', 'Bordas'], ['esfihas', 'Esfihas'], ['pacotes', 'Pacotes'], ['bebidas', 'Bebidas']];
  var DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  var PAGA = { pix: 'Pix', cartao: 'Cartão pelo site', maquininha: 'Cartão na maquininha', dinheiro: 'Dinheiro' };
  // so os que o montador escreve sem acento ou juntos
  var DIZ = {
    manjericao: 'manjericão', brocolis: 'brócolis', camarao: 'camarão', carneseca: 'carne seca', hamburguer: 'hambúrguer',
    calabresamoida: 'calabresa moída', parmesao: 'parmesão', chocobranco: 'chocolate branco', peru: 'peito de peru'
  };
  var ACAO = { preparo: 'Aceitar e mandar ao forno', pronto: 'Marcar pronto', saiu: 'Saiu para entrega', fim: 'Finalizar' };

  function el(tag, classe, texto) {
    var e = document.createElement(tag);
    if (classe) { e.className = classe; }
    if (texto != null) { e.textContent = texto; }
    if (tag === 'button') { e.type = 'button'; }
    return e;
  }
  function botao(classe, texto, faz) { var b = el('button', classe, texto); b.addEventListener('click', faz); return b; }
  function centavos(t) {
    t = String(t).replace(/[^\d,.]/g, '');
    if (!t) { return null; }
    if (t.indexOf(',') >= 0) { t = t.replace(/\./g, '').replace(',', '.'); }
    var n = Math.round(parseFloat(t) * 100);
    return isNaN(n) ? null : n;
  }
  function emReais(c) { return typeof c === 'number' ? (c / 100).toFixed(2).replace('.', ',') : ''; }
  function diaDe(ts) { return new Date(ts).toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }); }
  function ha(ts) {
    var m = Math.max(0, Math.round((Date.now() - ts) / 60000));
    return m < 1 ? 'agora' : m < 60 ? 'há ' + m + ' min' : 'há ' + Math.floor(m / 60) + 'h' + ('0' + m % 60).slice(-2);
  }
  function relogios() { raiz.querySelectorAll('[data-desde]').forEach(function (t) { t.textContent = ha(+t.dataset.desde); }); }

  // campo que grava ao sair ou no Enter, e nao e reescrito enquanto se digita
  function campo(rotulo, valor, grava, opcoes) {
    opcoes = opcoes || {};
    var l = el('label', 'p-campo ' + (opcoes.classe || '')), i = el('input');
    l.appendChild(el('span', '', rotulo)); l.appendChild(i);
    i.type = 'text'; i.autocomplete = 'off'; if (!opcoes.texto) { i.inputMode = opcoes.inteiro ? 'numeric' : 'decimal'; }
    if (opcoes.dica) { i.placeholder = opcoes.dica; }
    i.value = valor();
    i.addEventListener('change', function () { grava(i.value); i.value = valor(); });
    i.addEventListener('keydown', function (e) { if (e.key === 'Enter') { i.blur(); } });
    l.acertar = function () { if (document.activeElement !== i) { i.value = valor(); } };
    return l;
  }
  function chave(rotulo, ligada, muda) {
    var b = botao('p-chave', '', function () { muda(!ligada()); });
    b.setAttribute('role', 'switch');
    b.appendChild(el('i')); var t = el('span'); b.appendChild(t);
    b.acertar = function () {
      var on = ligada(); b.setAttribute('aria-checked', String(on));
      t.textContent = typeof rotulo === 'function' ? rotulo(on) : rotulo;
    };
    b.acertar(); return b;
  }
  function todosAcertam(lista) { return function () { lista.forEach(function (x) { x.acertar(); }); }; }

  /* ---- pedidos ---- */
  function contato(p) {
    var d = el('div', 'p-contato');
    d.appendChild(el('b', '', p.nome)); d.appendChild(el('span', '', p.fone));
    d.appendChild(el('span', '', p.end ? p.end.rua + ', ' + p.end.num + (p.end.compl ? ', ' + p.end.compl : '') + ' · ' + p.end.bairro : 'Vem buscar na loja'));
    return d;
  }
  function itensDe(p, preco) {
    var ul = el('ul', 'p-itens');
    p.linhas.forEach(function (l) {
      var li = el('li'), t = el('div');
      li.appendChild(el('b', 'p-itens__n', l.n + '×'));
      t.appendChild(el('strong', '', l.nome)); if (l.det) { t.appendChild(el('span', '', l.det)); }
      li.appendChild(t); if (preco) { li.appendChild(el('span', 'p-itens__preco', reais(l.preco * l.n))); }
      ul.appendChild(li);
    });
    return ul;
  }
  function comanda(p, cozinha) {
    var c = el('article', 'comanda comanda--' + p.estado); c.dataset.id = p.id;
    var h = el('header'); h.appendChild(el('h3', '', String(p.num)));
    h.appendChild(el('span', 'comanda__tipo', p.tipo === 'entrega' ? 'Entrega' : 'Retirada'));
    var t = el('time', '', ha(p.em)); t.dataset.desde = p.em; h.appendChild(t); c.appendChild(h);
    if (!cozinha) { c.appendChild(contato(p)); }
    c.appendChild(itensDe(p, !cozinha));
    if (p.obs) { c.appendChild(el('p', 'comanda__obs', p.obs)); }
    if (!cozinha) {
      var s = el('p', 'comanda__soma'), k = PAGA[p.pag.modo] + (p.pag.pago ? ', pago (simulado)' : ', cobrar');
      if (p.pag.troco) { k += ', troco para ' + p.pag.troco; }
      s.appendChild(el('span', '', k + (p.frete ? ' · entrega ' + reais(p.frete) : ''))); s.appendChild(el('strong', '', reais(p.total))); c.appendChild(s);
    }
    var prox = Loja.proximo(p);
    if (p.estado === 'saiu') {
      // com o entregador. A casa so da baixa se ele nao conseguir confirmar
      var na = el('footer'); na.appendChild(el('p', 'comanda__rua', 'Com o entregador. Ele confirma quando entregar.'));
      var bx = botao('p-leve', 'Dar baixa por aqui', function () {
        if (bx.dataset.certeza) { Loja.andar(p.id, 'fim'); return; }
        bx.dataset.certeza = '1'; bx.textContent = 'Já foi entregue mesmo?';
        setTimeout(function () { delete bx.dataset.certeza; bx.textContent = 'Dar baixa por aqui'; }, 4000);
      });
      bx.dataset.foco = p.id + ':baixa'; na.appendChild(bx); c.appendChild(na);
    } else if (prox && p.estado !== 'cancelado' && !(cozinha && p.estado === 'pronto')) {
      var pe = el('footer'), b = botao('p-botao', prox === 'fim' ? 'Retirado' : cozinha && prox === 'preparo' ? 'Começar' : ACAO[prox], function () { Loja.andar(p.id, prox); });
      b.dataset.foco = p.id + ':anda'; pe.appendChild(b);
      if (!cozinha) {
        var x = botao('p-leve', 'Cancelar', function () {
          if (x.dataset.certeza) { Loja.andar(p.id, 'cancelado'); return; }
          x.dataset.certeza = '1'; x.textContent = 'Cancelar mesmo?';
          setTimeout(function () { delete x.dataset.certeza; x.textContent = 'Cancelar'; }, 4000);
        });
        x.dataset.foco = p.id + ':sai'; pe.appendChild(x);
      }
      c.appendChild(pe);
    }
    return c;
  }
  // refaz a lista e devolve o foco ao mesmo pedido
  function refazer(onde, faz) {
    var foco = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.foco : null;
    onde.textContent = ''; faz();
    if (foco) {
      var alvo = onde.querySelector('[data-foco="' + foco + '"]') || onde.querySelector('.p-botao') || raiz.querySelector('.p-abas [aria-current]');
      if (alvo) { alvo.focus({ preventScroll: true }); }
    }
  }
  function coluna(titulo, ps, vazio, cozinha) {
    var s = el('section', 'p-coluna'), h = el('h2', '', titulo); h.appendChild(el('span', '', String(ps.length))); s.appendChild(h);
    if (!ps.length) { s.appendChild(el('p', 'p-vazio', vazio)); }
    ps.forEach(function (p) { s.appendChild(comanda(p, cozinha)); });
    return s;
  }
  function em() { var e = Array.prototype.slice.call(arguments); return Loja.pedidos().filter(function (p) { return e.indexOf(p.estado) >= 0; }); }

  function abaPedidos() {
    var barra = el('div', 'p-barra'), numeros = el('dl', 'p-numeros'), quadro = el('div', 'p-quadro'), fim = el('details', 'p-fim');
    barra.appendChild(numeros);
    if (!ctx.servidor) { barra.appendChild(botao('p-leve', 'Criar pedido de teste', deTeste)); }
    corpo.appendChild(barra); corpo.appendChild(quadro); corpo.appendChild(fim);
    acertar = function () {
      var hoje = diaDe(Date.now()), doDia = Loja.pedidos().filter(function (p) { return diaDe(p.em) === hoje && p.estado !== 'cancelado'; });
      var soma = doDia.reduce(function (t, p) { return t + p.total; }, 0);
      numeros.textContent = '';
      [['Pedidos hoje', doDia.length], ['Vendido hoje', reais(soma)], ['Em andamento', em('novo', 'preparo', 'pronto', 'saiu').length]].forEach(function (n) {
        var d = el('div'); d.appendChild(el('dt', '', n[0])); d.appendChild(el('dd', '', String(n[1]))); numeros.appendChild(d);
      });
      refazer(quadro, function () {
        quadro.appendChild(coluna('Novos', em('novo'), 'Nenhum pedido esperando.'));
        quadro.appendChild(coluna('No forno', em('preparo'), 'O forno está livre.'));
        quadro.appendChild(coluna('Prontos e na rua', em('pronto', 'saiu'), 'Nada para entregar agora.'));
      });
      var f = em('fim', 'cancelado').reverse().slice(0, 30), abre = fim.open;
      fim.textContent = ''; fim.hidden = !f.length; fim.open = abre;
      fim.appendChild(el('summary', '', 'Encerrados (' + f.length + ')'));
      f.forEach(function (p) {
        var l = el('p'); l.appendChild(el('b', '', String(p.num))); l.appendChild(el('span', '', p.nome + ' · ' + Loja.dito(p.estado, p.tipo))); l.appendChild(el('span', '', reais(p.total))); fim.appendChild(l);
      });
    };
  }
  function abaCozinha() {
    var quadro = el('div', 'p-cozinha'); corpo.appendChild(quadro);
    acertar = function () {
      refazer(quadro, function () {
        var ps = em('preparo', 'novo').sort(function (a, b) { return a.em - b.em; });
        if (!ps.length) { quadro.appendChild(el('p', 'p-vazio p-vazio--grande', 'Nenhum pedido na fila.')); }
        ps.forEach(function (p) { quadro.appendChild(comanda(p, true)); });
      });
    };
  }

  /* ---- cardapio: preco, promocao, estoque, a venda ---- */
  var secao = 'salgadas', procura = '';
  function abaCardapio() {
    var limpo = function (t) { return t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); };
    var pecas = [];

    var acabou = el('details', 'p-acabou'), resumo = el('summary'), fichas = el('div', 'p-fichas'), nomes = {};
    acabou.appendChild(resumo); acabou.appendChild(el('p', '', 'Toque no que acabou. Tudo que leva aquilo sai de venda no site, e volta quando você tocar de novo.')); acabou.appendChild(fichas);
    ctx.itens.forEach(function (it) { it.ings.forEach(function (i) { nomes[i] = (nomes[i] || 0) + 1; }); });
    Object.keys(nomes).sort(function (a, b) { return (DIZ[a] || a).localeCompare(DIZ[b] || b, 'pt-BR'); }).forEach(function (i) {
      var b = botao('p-ficha', DIZ[i] || i, function () { Loja.mexer(function (c) { if (c.acabou[i]) { delete c.acabou[i]; } else { c.acabou[i] = true; } }); });
      b.acertar = function () { b.setAttribute('aria-pressed', String(!!Loja.dados().acabou[i])); };
      b.acertar(); pecas.push(b); fichas.appendChild(b);
    });
    resumo.acertar = function () {
      var a = Object.keys(Loja.dados().acabou), n = ctx.itens.filter(function (it) { return it.ings.some(function (i) { return a.indexOf(i) >= 0; }); }).length;
      resumo.textContent = a.length ? 'Acabou: ' + a.map(function (i) { return DIZ[i] || i; }).join(', ') + ' (' + n + (n === 1 ? ' item fora)' : ' itens fora)') : 'Acabou algum ingrediente?';
    };
    resumo.acertar(); pecas.push(resumo);
    corpo.appendChild(acabou);

    var filtro = el('div', 'p-filtro'), busca = el('input'), lista = el('div', 'p-lista');
    busca.type = 'search'; busca.placeholder = 'Procurar item'; busca.setAttribute('aria-label', 'Procurar item do cardápio'); busca.value = procura;
    filtro.appendChild(busca);
    var fs = el('div', 'p-fichas'); fs.setAttribute('role', 'group'); fs.setAttribute('aria-label', 'Seções do cardápio');
    SECOES.forEach(function (s) {
      var b = botao('p-ficha', s[1], function () { secao = s[0]; procura = busca.value = ''; listar(); }); b.dataset.s = s[0]; fs.appendChild(b);
    });
    filtro.appendChild(fs); corpo.appendChild(filtro); corpo.appendChild(lista);
    busca.addEventListener('input', function () { procura = busca.value; listar(); });

    function linha(it) {
      var d = el('div', 'p-item'), n = el('div', 'p-item__nome');
      n.appendChild(el('b', '', it.nome)); var sit = el('span'); n.appendChild(sit); d.appendChild(n);
      function grava(onde) { return function (v) { var c = centavos(v); Loja.mexer(function (x) { if (c === null || (onde === 'precos' && (c === it.base || !c))) { delete x[onde][it.k]; } else { x[onde][it.k] = c; } }); }; }
      var pcs = [
        campo('Preço', function () { return emReais(Loja.preco(it).cheio); }, grava('precos')),
        campo('Promoção', function () { return emReais(Loja.dados().promos[it.k]); }, grava('promos'), { dica: 'sem' }),
        campo('Restam', function () { var e = Loja.dados().estoque[it.k]; return e == null ? '' : String(e); }, function (v) {
          var q = v.replace(/\D/g, ''); Loja.mexer(function (x) { if (q === '') { delete x.estoque[it.k]; } else { x.estoque[it.k] = +q; } });
        }, { dica: 'sem conta', inteiro: true }),
        chave(function (on) { return on ? 'À venda' : 'Pausado'; }, function () { return !Loja.dados().pausados[it.k]; }, function (on) { Loja.mexer(function (x) { if (on) { delete x.pausados[it.k]; } else { x.pausados[it.k] = true; } }); })
      ];
      pcs[3].setAttribute('aria-label', it.nome + ' à venda');
      pcs.forEach(function (p) { d.appendChild(p); });
      d.acertar = function () {
        pcs.forEach(function (p) { p.acertar(); });
        var c = Loja.dados(), p = Loja.preco(it), t = '';
        if (c.pausados[it.k]) { t = 'Fora de venda no site'; }
        else if (c.estoque[it.k] === 0) { t = 'Esgotado: acabou o estoque'; }
        else if (Loja.fora(it)) { t = 'Fora: acabou ' + it.ings.filter(function (i) { return c.acabou[i]; }).map(function (i) { return DIZ[i] || i; }).join(', '); }
        else if (typeof c.promos[it.k] === 'number' && c.promos[it.k] >= p.cheio) { t = 'A promoção não vale: é maior que o preço'; }
        else if (p.vale < p.cheio) { t = 'Em promoção no site'; }
        else if (p.cheio !== it.base) { t = 'No cardápio impresso: ' + reais(it.base); }
        sit.textContent = t; d.classList.toggle('p-item--fora', Loja.fora(it));
      };
      d.acertar(); return d;
    }
    var linhas = [];
    function listar() {
      lista.textContent = ''; linhas = [];
      Array.prototype.forEach.call(fs.children, function (b) { b.setAttribute('aria-pressed', String(!procura && b.dataset.s === secao)); });
      ctx.itens.filter(function (it) { return procura ? limpo(it.nome).indexOf(limpo(procura)) >= 0 : it.secao === secao; }).forEach(function (it) { var l = linha(it); linhas.push(l); lista.appendChild(l); });
      if (!linhas.length) { lista.appendChild(el('p', 'p-vazio', 'Nenhum item com esse nome.')); }
    }
    listar();
    acertar = function () { todosAcertam(pecas)(); todosAcertam(linhas)(); };
  }

  /* ---- loja: entrega, semana, recomecar ---- */
  function abaLoja() {
    var pecas = [], grade = el('div', 'p-loja');
    function bloco(t, texto) { var s = el('section', 'p-bloco'); s.appendChild(el('h2', '', t)); if (texto) { s.appendChild(el('p', '', texto)); } grade.appendChild(s); return s; }
    function E(faz) { Loja.mexer(function (c) { faz(c.entrega); c.entrega.exemplo = false; }); }
    function inteiro(k) { return function (v) { var n = parseInt(v.replace(/\D/g, ''), 10); if (n >= 0) { E(function (e) { e[k] = n; }); } }; }

    var ent = bloco('Entrega'), av = el('p', 'p-aviso');
    av.acertar = function () { av.hidden = !Loja.dados().entrega.exemplo; };
    av.textContent = 'Os valores abaixo são exemplos. Troque pelos da casa.'; av.acertar(); pecas.push(av); ent.appendChild(av);
    var trio = el('div', 'p-trio');
    [campo('Pedido mínimo (R$)', function () { return emReais(Loja.dados().entrega.minimo); }, function (v) { var c = centavos(v) || 0; E(function (e) { e.minimo = c; }); }),
      campo('Minutos até entregar', function () { return String(Loja.dados().entrega.tempoEntrega); }, inteiro('tempoEntrega'), { inteiro: true }),
      campo('Minutos até retirar', function () { return String(Loja.dados().entrega.tempoRetirada); }, inteiro('tempoRetirada'), { inteiro: true })
    ].forEach(function (c) { pecas.push(c); trio.appendChild(c); });
    ent.appendChild(trio);
    var bairros = el('div', 'p-bairros'); ent.appendChild(el('h3', '', 'Bairros e taxa')); ent.appendChild(bairros);
    var desenho = null;
    bairros.acertar = function () {
      var bs = Loja.dados().entrega.bairros, d = JSON.stringify(bs);
      if (d === desenho) { return; }
      desenho = d; bairros.textContent = '';
      bs.forEach(function (b, i) {
        var l = el('div', 'p-bairro'); l.appendChild(el('b', '', b.nome));
        l.appendChild(campo('Taxa (R$)', function () { return emReais(b.taxa); }, function (v) { var c = centavos(v) || 0; E(function (e) { e.bairros[i].taxa = c; }); }, { classe: 'p-campo--deitado' }));
        var x = botao('p-leve', 'Tirar', function () { E(function (e) { e.bairros.splice(i, 1); }); }); x.setAttribute('aria-label', 'Tirar ' + b.nome); l.appendChild(x);
        bairros.appendChild(l);
      });
    };
    bairros.acertar(); pecas.push(bairros);
    var novo = el('form', 'p-novo'), nb = el('input'), nt = el('input'), sb = el('button', 'p-botao', 'Incluir bairro'); sb.type = 'submit';
    nb.placeholder = 'Nome do bairro'; nb.setAttribute('aria-label', 'Nome do bairro'); nt.placeholder = 'Taxa'; nt.inputMode = 'decimal'; nt.setAttribute('aria-label', 'Taxa em reais');
    [nb, nt, sb].forEach(function (x) { novo.appendChild(x); });
    novo.addEventListener('submit', function (e) {
      e.preventDefault(); var n = nb.value.trim(); if (!n) { nb.focus(); return; }
      var t = centavos(nt.value) || 0;
      E(function (c) { var j = c.bairros.find(function (b) { return b.nome.toLowerCase() === n.toLowerCase(); }); if (j) { j.taxa = t; } else { c.bairros.push({ nome: n, taxa: t }); } });
      nb.value = nt.value = ''; nb.focus();
    });
    ent.appendChild(novo);

    var sem = bloco('Promoções da semana', 'O preço aparece no cartão do dia, no site. Sem preço, o cartão pede para consultar.');
    [1, 2, 3, 4, 5, 6, 0].forEach(function (d) {
      var t = ctx.servidor ? { textContent: ctx.semana[d] || '' } : document.querySelector('.carimbo[data-dia="' + d + '"] .carimbo__titulo'), l = el('div', 'p-dia'), n = el('div');
      n.appendChild(el('b', '', DIAS[d])); n.appendChild(el('span', '', t ? t.textContent : '')); l.appendChild(n);
      var c = campo('Preço (R$)', function () { return emReais(Loja.dados().semana[d]); }, function (v) { var x = centavos(v); Loja.mexer(function (s) { if (x) { s.semana[d] = x; } else { delete s.semana[d]; } }); }, { dica: 'consultar', classe: 'p-campo--deitado' });
      pecas.push(c); l.appendChild(c); sem.appendChild(l);
    });

    corpo.appendChild(grade); acertar = todosAcertam(pecas);
    if (ctx.servidor) { return; }
    var zera = bloco('Recomeçar a demonstração', 'Apaga os pedidos de teste e volta preços, estoque e entrega ao começo.');
    var z = botao('p-leve', 'Apagar tudo', function () {
      if (z.dataset.certeza) { delete z.dataset.certeza; z.textContent = 'Apagado'; Loja.zerar(); setTimeout(function () { z.textContent = 'Apagar tudo'; }, 2500); return; }
      z.dataset.certeza = '1'; z.textContent = 'Apagar mesmo?';
      setTimeout(function () { if (z.dataset.certeza) { delete z.dataset.certeza; z.textContent = 'Apagar tudo'; } }, 4000);
    });
    zera.appendChild(z);
  }

  /* ---- equipe: so o dono, so no site publicado ---- */
  var PAPEL = { dono: 'Dono', atendente: 'Atendente', entregador: 'Motoboy' };
  function abaEquipe() {
    acertar = function () {};
    var grade = el('div', 'p-loja'), s = el('section', 'p-bloco'), lista = el('div', 'p-gente'), diz = el('p', 'p-gente__diz');
    diz.setAttribute('role', 'status');
    s.appendChild(el('h2', '', 'Quem tem acesso')); s.appendChild(lista); grade.appendChild(s);
    function erro(e) { diz.textContent = e.message; diz.classList.add('p-estado--ruim'); }
    function certo(t) { diz.textContent = t; diz.classList.remove('p-estado--ruim'); }
    function listar() {
      return ctx.equipe.lista().then(function (gente) {
        lista.textContent = '';
        gente.forEach(function (g) {
          var l = el('div', 'p-pessoa' + (g.ativo ? '' : ' p-pessoa--fora')), n = el('div');
          n.appendChild(el('b', '', g.nome)); n.appendChild(el('span', '', PAPEL[g.papel] + ' · ' + g.usuario + (g.ativo ? '' : ' · sem acesso'))); l.appendChild(n);
          if (g.id !== ctx.eu) {
            var a = botao('p-leve', g.ativo ? 'Tirar acesso' : 'Devolver acesso', function () {
              a.disabled = true;
              ctx.equipe.mandar({ acao: 'ativar', id: g.id, ativo: !g.ativo }).then(function () { certo(g.nome + (g.ativo ? ' não entra mais.' : ' voltou a ter acesso.')); return listar(); }).catch(function (e) { a.disabled = false; erro(e); });
            });
            var t = botao('p-leve', 'Trocar senha', function () { nova.hidden = !nova.hidden; if (!nova.hidden) { ns.focus(); } });
            var nova = el('form', 'p-novo p-novo--senha'), ns = el('input'), nb = el('button', 'p-botao', 'Salvar'); nb.type = 'submit';
            ns.type = 'text'; ns.autocomplete = 'off'; ns.minLength = 8; ns.required = true; ns.placeholder = 'Senha nova, 8 ou mais'; ns.setAttribute('aria-label', 'Senha nova de ' + g.nome);
            nova.hidden = true; nova.appendChild(ns); nova.appendChild(nb);
            nova.addEventListener('submit', function (e) {
              e.preventDefault(); nb.disabled = true;
              ctx.equipe.mandar({ acao: 'senha', id: g.id, senha: ns.value }).then(function () { ns.value = ''; nova.hidden = true; certo('Senha de ' + g.nome + ' trocada.'); }).catch(erro).then(function () { nb.disabled = false; });
            });
            l.appendChild(t); l.appendChild(a); l.appendChild(nova);
          } else { l.appendChild(el('span', '', 'você')); }
          lista.appendChild(l);
        });
      }).catch(erro);
    }
    var f = el('form', 'p-bloco p-convida'), papel = 'entregador', fs = el('div', 'p-fichas'), cs = {};
    f.appendChild(el('h2', '', 'Dar acesso a alguém'));
    fs.setAttribute('role', 'group'); fs.setAttribute('aria-label', 'O que a pessoa faz');
    ['entregador', 'atendente', 'dono'].forEach(function (p) {
      var b = botao('p-ficha', PAPEL[p], function () { papel = p; marca(); }); b.dataset.p = p; fs.appendChild(b);
    });
    var explica = el('p');
    function marca() {
      Array.prototype.forEach.call(fs.children, function (b) { b.setAttribute('aria-pressed', String(b.dataset.p === papel)); });
      explica.textContent = { entregador: 'Entra só na página de entregas: vê o que está na rua e dá baixa.', atendente: 'Entra no painel: pedidos, cozinha, cardápio e loja.', dono: 'Entra no painel e também mexe nesta aba.' }[papel];
    }
    f.appendChild(fs); f.appendChild(explica);
    [['nome', 'Nome', ''], ['usuario', 'Usuário para entrar', 'ex.: moto07'], ['senha', 'Senha, 8 letras ou números no mínimo', '']].forEach(function (c) {
      var l = el('label', 'p-campo'), i = el('input'); l.appendChild(el('span', '', c[1])); i.type = 'text'; i.autocomplete = 'off'; i.required = true; i.placeholder = c[2];
      if (c[0] === 'usuario') { i.autocapitalize = 'none'; i.spellcheck = false; } if (c[0] === 'senha') { i.minLength = 8; }
      i.addEventListener('input', function () { i.removeAttribute('aria-invalid'); });
      cs[c[0]] = i; l.appendChild(i); f.appendChild(l);
      if (c[0] === 'usuario') {
        var fica = el('small', 'p-campo__fica'); fica.id = 'usuario-fica'; i.setAttribute('aria-describedby', fica.id); l.appendChild(fica);
        i.addEventListener('input', function () { var u = ctx.equipe.arruma(i.value); fica.textContent = u && u !== i.value ? 'Vai entrar como: ' + u : ''; });
      }
    });
    var vai = el('button', 'p-botao', 'Criar acesso'); vai.type = 'submit'; f.appendChild(vai); f.appendChild(diz);
    f.addEventListener('submit', function (e) {
      e.preventDefault(); vai.disabled = true; certo('Criando…'); Object.keys(cs).forEach(function (k) { cs[k].removeAttribute('aria-invalid'); });
      ctx.equipe.mandar({ acao: 'criar', papel: papel, nome: cs.nome.value, usuario: cs.usuario.value, senha: cs.senha.value }).then(function (r) {
        certo('Pronto. ' + cs.nome.value.trim() + ' entra com o usuário ' + r.usuario + ' e a senha que você escolheu.');
        cs.nome.value = cs.usuario.value = cs.senha.value = ''; cs.usuario.dispatchEvent(new Event('input')); return listar();
      }).catch(function (e) { erro(e); if (cs[e.campo]) { cs[e.campo].setAttribute('aria-invalid', 'true'); cs[e.campo].focus(); } }).then(function () { vai.disabled = false; });
    });
    marca(); grade.appendChild(f); corpo.appendChild(grade); listar();
  }

  /* ---- pedido de teste: itens de verdade, gente inventada ---- */
  function deTeste() {
    var tem = function (s) { return ctx.itens.filter(function (i) { return i.secao === s && !Loja.fora(i) && !i.escolha; }); };
    var um = function (l) { return l[Math.floor(Math.random() * l.length)]; };
    var ls = [[um(tem('salgadas')), 1], [um(tem(Math.random() < .5 ? 'esfihas' : 'doces')), 2], [um(tem('bebidas')), 1]].filter(function (x) { return x[0]; })
      .map(function (x) { return { k: x[0].k, n: Math.min(x[1], Loja.restam(x[0])), nome: x[0].nome, det: x[0].secao === 'esfihas' ? 'Esfiha' : '', secao: x[0].secao, preco: Loja.preco(x[0]).vale, meia: null }; });
    if (!ls.length) { return; }
    var bs = Loja.dados().entrega.bairros, b = Math.random() < .7 && bs.length ? um(bs) : null, pix = Math.random() < .6;
    var sub = ls.reduce(function (t, l) { return t + l.preco * l.n; }, 0), fr = b ? b.taxa : 0;
    Loja.receber({
      tipo: b ? 'entrega' : 'retirada', nome: 'Cliente de teste', fone: '(11) 90000-0000', obs: Math.random() < .4 ? 'Bem assada, por favor.' : '',
      end: b ? { rua: 'Rua de Exemplo', num: String(10 + Math.floor(Math.random() * 900)), compl: '', bairro: b.nome } : null,
      linhas: ls, sub: sub, frete: fr, total: sub + fr, pag: { modo: pix ? 'pix' : 'maquininha', pago: pix, troco: '' }
    });
  }

  /* ---- campainha: tres notas, sem arquivo ----
     Vem ligada. O navegador so deixa tocar depois de um toque na pagina; ate
     la o aviso do alto pede esse toque. */
  function toca() { return querSom && !!som && som.state === 'running'; }
  function acordar() {
    if (!querSom) { return; }
    try {
      if (!som) { som = new (window.AudioContext || window.webkitAudioContext)(); som.onstatechange = situacao; }
      if (som.state !== 'running') { som.resume().then(situacao, function () {}); }
    } catch (erro) { som = null; }
  }
  function situacao() {
    if (!topo.som) { return; }
    topo.som.acertar(); topo.toque.hidden = !querSom || toca();
  }
  function tocar() {
    if (!toca()) { return; }
    [660, 880, 1100].forEach(function (f, i) {
      var o = som.createOscillator(), g = som.createGain(), t = som.currentTime + i * .16;
      o.frequency.value = f; o.connect(g); g.connect(som.destination);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.25, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .4);
      o.start(t); o.stop(t + .42);
    });
  }

  function trocarAba(id) {
    aba = id; corpo.textContent = ''; raiz.scrollTop = 0;
    raiz.querySelectorAll('.p-abas button').forEach(function (b) { if (b.dataset.aba === id) { b.setAttribute('aria-current', 'page'); } else { b.removeAttribute('aria-current'); } });
    ({ pedidos: abaPedidos, cozinha: abaCozinha, cardapio: abaCardapio, loja: abaLoja, equipe: abaEquipe })[id]();
    acertar();
    if (ctx.anima) { gsap.from(corpo.children, { y: 26, opacity: 0, duration: .7, ease: 'expo.out', stagger: .05, clearProps: 'transform,opacity' }); }
  }

  var topo = {};
  function montar() {
    raiz.textContent = '';
    if (!ctx.servidor) { raiz.setAttribute('role', 'dialog'); raiz.setAttribute('aria-modal', 'true'); raiz.setAttribute('aria-label', 'Painel da casa'); }
    var h = el('header', 'p-topo'), f = el('div', 'p-topo__linha');
    var img = new Image(); img.src = 'assets/img/logo.jpg'; img.alt = ''; img.width = img.height = 44; f.appendChild(img);
    topo.titulo = el('h1', '', 'Painel da casa'); topo.titulo.tabIndex = -1; f.appendChild(topo.titulo);
    topo.aceita = chave(function (on) { return on ? 'Recebendo pedidos' : 'Pedidos pausados'; }, function () { return Loja.dados().aceitando; }, function (on) { Loja.mexer(function (c) { c.aceitando = on; }); });
    f.appendChild(topo.aceita);
    topo.som = chave(function (on) { return on ? 'Campainha ligada' : 'Campainha desligada'; }, function () { return querSom; }, function (on) {
      querSom = on; acordar(); situacao();
      if (on && som) { som.resume().then(tocar, function () {}); }
    });
    f.appendChild(topo.som);
    f.appendChild(botao('p-leve p-leve--claro', ctx.servidor ? 'Sair' : 'Voltar ao site', function () { ctx.fechar(); }));
    h.appendChild(f);
    var n = el('nav', 'p-abas'); n.setAttribute('aria-label', 'Partes do painel');
    ABAS.concat(ctx.equipe ? [['equipe', 'Equipe']] : []).forEach(function (a) { var b = botao('', a[1], function () { trocarAba(a[0]); }); b.dataset.aba = a[0]; n.appendChild(b); if (a[0] === 'pedidos') { topo.novos = el('span', 'p-abas__conta'); b.appendChild(topo.novos); } });
    raiz.appendChild(h); raiz.appendChild(n);
    topo.estado = el('p', 'p-estado'); topo.estado.setAttribute('role', 'status'); raiz.appendChild(topo.estado);
    topo.toque = el('p', 'p-aviso p-aviso--som', 'Toque em qualquer lugar da tela para a campainha poder tocar.'); topo.toque.hidden = true; raiz.appendChild(topo.toque);
    raiz.addEventListener('pointerdown', acordar); raiz.addEventListener('keydown', acordar);
    corpo = el('div', 'p-corpo'); raiz.appendChild(corpo);
  }
  function mudou() {
    if (!vivo) { return; }
    var agora = {}, chegou = false;
    Loja.pedidos().forEach(function (p) { agora[p.id] = true; if (vistos && !vistos[p.id] && p.estado === 'novo') { chegou = p.id; } });
    vistos = agora;
    topo.aceita.acertar();
    var n = em('novo').length; topo.novos.textContent = n; topo.novos.hidden = !n;
    topo.estado.textContent = Loja.falhou() ? 'A última mudança não foi salva. Confira a internet e tente de novo.'
      : Loja.semSinal() ? 'Sem conexão: pedido novo não aparece aqui agora. Confira a internet.'
      : ctx.servidor ? (Loja.teste() ? 'Em teste: Pix e cartão pelo site são simulados e não entram na conta da casa.' : '') : 'Demonstração, ainda sem senha. ' + (Loja.sincroniza() ? 'O que muda aqui aparece no site em qualquer aparelho com esta prévia aberta.' : 'O que muda aqui vale só para este aparelho.');
    topo.estado.classList.toggle('p-estado--ruim', Loja.falhou() || Loja.semSinal());
    acertar();
    if (chegou) {
      tocar();
      var c = raiz.querySelector('.comanda[data-id="' + chegou + '"]');
      if (c && ctx.anima) { gsap.from(c, { y: -50, rotation: -2, opacity: 0, duration: .9, ease: 'expo.out', clearProps: 'transform,opacity' }); }
    }
  }
  Loja.aoMudar(mudou);

  window.PainelDaCasa = {
    abrir: function (onde, contexto) {
      ctx = contexto; vivo = true; vistos = null;
      if (raiz !== onde || !corpo) { raiz = onde; montar(); }
      trocarAba(aba); mudou(); acordar(); situacao();
      clearInterval(relogio); relogio = setInterval(relogios, 20000);
      topo.titulo.focus({ preventScroll: true });
    },
    fechar: function () { vivo = false; clearInterval(relogio); }
  };
})();
