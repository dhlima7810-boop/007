/* =========================================================
   Pizza Mia — comportamento e animação

   Regra do projeto (CLAUDE.md):
   toda animação usa Lenis no scroll e GSAP no movimento.
   O encaixe entre os dois fica aqui no topo, uma vez só.
   ========================================================= */
(function () {
  'use strict';

  var raiz = document.documentElement;
  var temLibs = typeof window.gsap !== 'undefined' &&
                typeof window.ScrollTrigger !== 'undefined' &&
                typeof window.Lenis !== 'undefined';
  var menosMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // A rede de seguranca do <head> ja pode ter revelado tudo, se as libs
  // demoraram demais. Nesse caso nao se reesconde para animar: piscaria a
  // pagina na cara de quem acabou de esperar. Segue parado, como nas
  // outras degradacoes.
  if (window.__pmRede) { clearTimeout(window.__pmRede); }
  var anima = temLibs && !menosMovimento && !window.__pmRevelou;

  if (!anima) {
    // sem libs ou com movimento reduzido: mostra tudo, parado
    raiz.classList.remove('js');
  }

  /* =======================================================
     0. As palavras do tamanho da tela cabem na tela

     So no celular (o CSS usa --larga abaixo de 820px). Quem aumenta a
     letra do Android faz o aplicativo aumentar tambem fonte em `vw`,
     e a palavra passava das duas bordas. Por isso o tamanho sai da
     largura medida, com o mesmo aumento, e nao so da largura da tela.
     Vem antes do portao do `anima`: funciona sem GSAP.
     ======================================================= */
  var regua = document.createElement('span');
  regua.className = 'regua';
  regua.setAttribute('aria-hidden', 'true');
  document.body.appendChild(regua);
  // quantos `em` a palavra ocupa, ja com o aumento de letra do aparelho
  function largura(palavra) {
    regua.textContent = palavra;
    return regua.getBoundingClientRect().width / 20;
  }
  function caber() {
    [].forEach.call(document.querySelectorAll('.palavrao, .cabecalho--cardapio .titulo'), function (el) {
      var w = largura(el.textContent.trim());
      if (w) { el.style.setProperty('--larga', w.toFixed(3)); }
    });
    caberNome();
  }
  // no forno, quem manda e a palavra mais comprida do nome do sabor
  function caberNome() {
    var n = document.querySelector('.forno__nome');
    var w = n && Math.max.apply(null, n.textContent.trim().split(/\s+/).map(largura));
    if (w) { n.style.setProperty('--larga', w.toFixed(3)); }
  }
  caber();
  if (document.fonts && document.fonts.ready) { document.fonts.ready.then(caber); }
  window.addEventListener('load', caber);

  /* =======================================================
     1. Menu do celular
     ======================================================= */
  var menuBtn = document.getElementById('menuBtn');
  var nav = document.getElementById('navegacao');

  function fecharMenu() {
    if (!nav) { return; }
    nav.classList.remove('aberto');
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.setAttribute('aria-label', 'Abrir menu');
  }

  if (menuBtn && nav) {
    menuBtn.addEventListener('click', function () {
      var aberto = nav.classList.toggle('aberto');
      menuBtn.setAttribute('aria-expanded', String(aberto));
      menuBtn.setAttribute('aria-label', aberto ? 'Fechar menu' : 'Abrir menu');
    });
  }

  /* =======================================================
     2. Sombra/fio no topo ao rolar
     ======================================================= */
  var topo = document.getElementById('topo');
  function marcarTopo(y) {
    if (topo) { topo.classList.toggle('rolou', y > 16); }
  }

  /* =======================================================
     3. Que horas sao NA PIZZARIA

     Tudo que depende de relogio neste site — o carimbo "HOJE" da
     semana e o selo de aberto/fechado — tem de ler a hora de
     Sao Paulo, nao a do visitante. `new Date()` sozinho da a hora
     do aparelho: quem abrisse o site de outro fuso via o carimbo
     no dia errado, e veria "aberto" com a casa fechada.

     Intl.DateTimeFormat e nativo e resolve sem biblioteca. Se o
     navegador nao tiver Intl, ou recusar o fuso, devolve null —
     e quem chama decide. Para o selo, a decisao e nao aparecer:
     dizer "aberto" errado e pior que nao dizer nada.
     ======================================================= */
  var DIAS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

  function agoraNaPizzaria() {
    try {
      var f = new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/Sao_Paulo',
        weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
      });
      var p = {};
      f.formatToParts(new Date()).forEach(function (parte) { p[parte.type] = parte.value; });
      var dia = DIAS.indexOf(String(p.weekday).slice(0, 3).toLowerCase());
      var hora = parseInt(p.hour, 10);
      var minuto = parseInt(p.minute, 10);
      if (dia < 0 || isNaN(hora) || isNaN(minuto)) { return null; }
      return { dia: dia, minutos: hora * 60 + minuto };
    } catch (erro) {
      return null;
    }
  }

  /* ---- o carimbo "HOJE" da semana ---- */
  var relogio = agoraNaPizzaria();
  // sem Intl o carimbo cai no relogio do aparelho: errar o destaque de um
  // dia e barato, e e melhor que a semana inteira ficar sem marca nenhuma
  var hoje = String(relogio ? relogio.dia : new Date().getDay()); // 0 = domingo
  var diaHoje = document.querySelector('.carimbo[data-dia="' + hoje + '"]');
  if (diaHoje) { diaHoje.classList.add('carimbo--hoje'); }

  /* =======================================================
     3b. O selo de aberto ou fechado

     A casa abre todos os dias das 18h a meia-noite. Aberto e,
     portanto, das 18:00 as 23:59 — a mesma regra que esta no
     openingHoursSpecification do JSON-LD, e os dois nao podem
     divergir.

     Sem animacao nenhuma, e isso e por regra: o CLAUDE.md
     proibe keyframes e transition de entrada, e o selo tem de
     funcionar sem GSAP. As duas coisas apontam para o mesmo
     lugar — ele aparece pronto e fica parado.

     Reconfere a cada minuto, senao quem abriu a aba as 17h59
     leria "fechado" a noite toda. So reescreve quando o texto
     muda de fato, para o aria-live nao repetir a mesma frase.
     ======================================================= */
  var ABRE = 18 * 60;        // 18:00
  var FECHA = 24 * 60;       // meia-noite

  var selo = document.getElementById('seloHorario');
  if (selo) {
    var seloTexto = selo.querySelector('.dado__selo-texto');
    var ultimoTexto = null;

    function pintarSelo() {
      var agora = agoraNaPizzaria();
      // sem hora confiavel o selo nao entra: o horario fixo logo acima
      // continua dizendo o que importa
      if (!agora) { return; }

      var aberto = agora.minutos >= ABRE && agora.minutos < FECHA;
      var texto = aberto
        ? 'Aberto agora · até meia-noite'
        : 'Fechado · abre hoje às 18h';

      if (texto !== ultimoTexto) {
        seloTexto.textContent = texto;
        selo.classList.toggle('dado__selo--aberto', aberto);
        ultimoTexto = texto;
      }
      selo.hidden = false;
    }

    pintarSelo();
    setInterval(pintarSelo, 60000);
  }

  /* =======================================================
     3c. O mapa

     A placa com o endereco ja esta na pagina e nao depende de ninguem. O mapa
     do Google entra por cima dela so quando chega; se a rede cair ou se quem
     mostra a pagina proibir quadros de fora (e o caso da previa), a placa
     fica e ninguem ve erro.
     ======================================================= */
  (function mapa() {
    var caixa = document.getElementById('mapa');
    if (!caixa || !('IntersectionObserver' in window)) { return; }
    var r = navigator.connection || {}, quadro = null;
    if (r.saveData || /2g/.test(r.effectiveType || '')) { return; }
    function tirar() { if (quadro) { quadro.remove(); quadro = null; } }
    document.addEventListener('securitypolicyviolation', function (e) {
      if (/^(frame|child|default)-src/.test(e.effectiveDirective || e.violatedDirective)) { tirar(); }
    });
    var o = new IntersectionObserver(function (v) {
      if (!v[0].isIntersecting) { return; }
      o.disconnect();
      if (navigator.onLine === false) { return; }
      quadro = document.createElement('iframe');
      quadro.title = 'Mapa com a localização da Pizza Mia';
      quadro.referrerPolicy = 'no-referrer-when-downgrade';
      quadro.src = caixa.dataset.mapa;
      var q = quadro;
      // o aviso de bloqueio pode chegar junto com o load: espera um instante
      quadro.addEventListener('load', function () { setTimeout(function () { if (quadro === q) { caixa.classList.add('com-mapa'); } }, 300); });
      caixa.insertBefore(quadro, caixa.firstChild);
    }, { rootMargin: '300px' });
    o.observe(caixa);
  })();
  var copiar = document.getElementById('copiarEndereco');
  if (copiar) {
    copiar.addEventListener('click', function () {
      var diz = document.getElementById('copiouEndereco'), texto = 'Av. Emilio Ribas, 3175, Vila Galvão, Guarulhos, SP';
      function foi(ok) { diz.textContent = ok ? 'Endereço copiado.' : texto; }
      try { navigator.clipboard.writeText(texto).then(function () { foi(true); }, function () { foi(false); }); } catch (erro) { foi(false); }
    });
  }

  /* =======================================================
     4. Lightbox das fotos
     ======================================================= */
  var lightbox = document.getElementById('lightbox');
  var lightboxImg = document.getElementById('lightboxImg');
  var lightboxLeg = document.getElementById('lightboxLeg');
  var lightboxFechar = document.getElementById('lightboxFechar');
  var ultimoFoco = null;
  var lenis = null;

  var figura = lightbox ? lightbox.querySelector('.lightbox__figura') : null;

  function travarFundo(travar) {
    if (lenis) { lenis[travar ? 'stop' : 'start'](); }
    else { document.body.style.overflow = travar ? 'hidden' : ''; }
  }

  function abrirFoto(botao) {
    ultimoFoco = botao;
    lightboxImg.src = botao.dataset.img;
    lightboxImg.alt = botao.querySelector('img').alt;
    lightboxLeg.textContent = botao.dataset.leg || '';
    lightbox.hidden = false;
    travarFundo(true);

    // a foto abria com corte seco; agora entra, como o resto do site
    if (anima) {
      gsap.fromTo(lightbox, { opacity: 0 },
        { opacity: 1, duration: .7, ease: 'expo.out' });
      gsap.fromTo(figura, { y: 34, scale: .98 },
        { y: 0, scale: 1, duration: 1, ease: 'expo.out' });
    }
    lightboxFechar.focus();
  }

  function fecharFoto() {
    function terminar() {
      lightbox.hidden = true;
      lightboxImg.removeAttribute('src');
      if (anima) { gsap.set([lightbox, figura], { clearProps: 'all' }); }
      travarFundo(false);
      if (ultimoFoco) { ultimoFoco.focus(); }
    }

    if (!anima) { terminar(); return; }

    gsap.killTweensOf([lightbox, figura]);
    gsap.to(lightbox, { opacity: 0, duration: .6, ease: 'power3.in', onComplete: terminar });
    gsap.to(figura, { y: 20, scale: .99, duration: .6, ease: 'power3.in' });
  }

  if (lightbox) {
    document.querySelectorAll('.noite__foto').forEach(function (botao) {
      botao.addEventListener('click', function () { abrirFoto(botao); });
    });
    lightboxFechar.addEventListener('click', fecharFoto);
    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox) { fecharFoto(); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !lightbox.hidden) { fecharFoto(); }
    });
  }

  /* =======================================================
     5. Ano no rodapé
     ======================================================= */
  var ano = document.getElementById('ano');
  if (ano) { ano.textContent = new Date().getFullYear(); }

  /* =======================================================
     5b. O forno: escolher um sabor e ver montar

     Nome, ingredientes e preco saem dos <li> do cardapio, que e o
     unico lugar onde eles existem. Funciona sem GSAP: a pizza so
     aparece pronta em vez de montada peca por peca.
     ======================================================= */
  var sabores = [], fornoPreco = function () {};
  document.querySelectorAll('.secao-card[data-secao="salgadas"] .ticket__item, .secao-card[data-secao="doces"] .ticket__item')
    .forEach(function (li) {
      var ing = li.querySelector('.ticket__ing');
      sabores.push({
        tipo: li.closest('.secao-card').dataset.secao,
        nome: li.querySelector('.ticket__nome').textContent.trim(),
        ing: ing ? ing.textContent.trim() : '',
        preco: li.querySelector('.ticket__preco').textContent.trim(),
        li: li
      });
    });

  // a materia que cobre a massa tambem vira ficha
  var COBERTURA = [[/mussarela/, 'derretida'], [/chocolate derretido/, 'chocolate'],
    [/doce de leite/, 'doceleite'], [/condensado/, 'condensado']];

  (function forno() {
    var mesa = document.getElementById('forno');
    if (!mesa || !window.PizzaMia || !sabores.length) { return; }
    var prato = document.getElementById('fornoPrato');
    // [antes, da vez, depois]: ao trocar elas giram de papel, e nenhuma
    // precisa ser repintada no meio do movimento
    var telas = Array.prototype.slice.call(prato.querySelectorAll('.forno__tela'));
    var esteira = document.getElementById('esteira');
    var nome = document.getElementById('fornoNome');
    var ing = document.getElementById('fornoIng');
    var preco = document.getElementById('fornoPreco');
    var soltos = document.getElementById('fornoSoltos');
    var filtros = mesa.querySelectorAll('[data-tipo]');
    var atual = -1, corre = null, desliza = null, u = 0;

    if (window.innerWidth < 700) { telas.forEach(function (t) { t.width = t.height = 680; }); }
    mesa.hidden = false;
    document.querySelector('.forno__semjs').hidden = true;

    var olheiro = 'IntersectionObserver' in window ? new IntersectionObserver(function (vistos) {
      vistos.forEach(function (v) {
        if (!v.isIntersecting) { return; }
        olheiro.unobserve(v.target);
        desenharMini(v.target);
      });
    }, { rootMargin: '300px 200px' }) : null;

    function desenharMini(b) {
      var s = sabores[+b.dataset.i];
      PizzaMia.carregar(PizzaMia.montar(s.nome, s.ing)).then(function (z) {
        PizzaMia.pintar(b.querySelector('canvas').getContext('2d'), z, 1);
      }).catch(function () {});
    }

    sabores.forEach(function (s, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'esteira__sabor'; b.dataset.i = i;
      b.setAttribute('aria-pressed', 'false');
      b.hidden = s.tipo !== 'salgadas';
      var c = document.createElement('canvas'); c.width = c.height = 170;
      c.setAttribute('aria-hidden', 'true');
      var n = document.createElement('span'); n.textContent = s.nome;
      b.appendChild(c); b.appendChild(n); esteira.appendChild(b);
      s.botao = b;
      if (olheiro) { olheiro.observe(b); } else { desenharMini(b); }
    });

    function filtrar(tipo) {
      filtros.forEach(function (f) { f.setAttribute('aria-pressed', String(f.dataset.tipo === tipo)); });
      sabores.forEach(function (s) { s.botao.hidden = s.tipo !== tipo; });
    }

    function centralizar(b) {
      var alvo = b.offsetLeft - (esteira.clientWidth - b.offsetWidth) / 2;
      if (anima) { gsap.to(esteira, { scrollLeft: alvo, duration: 1, ease: 'expo.out', overwrite: true }); }
      else { esteira.scrollLeft = alvo; }
    }

    function vizinho(i, d) { return (i + d + sabores.length) % sabores.length; }

    // ---- a pizza e o controle ----
    // `u` diz quanto se andou: 0 parada no meio, 1 a proxima chegou, -1 a
    // anterior. Cada tela sabe se desenhar em qualquer `u`: vai para o
    // lado ROLANDO, como roda, e encolhe na beirada. O dedo escreve `u`
    // direto; o relogio so entra quando ele solta.
    // no computador o texto fica ao lado: as vizinhas chegam mais perto e
    // menores, para nao passar por cima dele
    function passada() { return prato.clientWidth * (window.innerWidth >= 900 ? .63 : .68); }
    function posicionar() {
      var w = passada(), encolhe = window.innerWidth >= 900 ? .66 : .56;
      telas.forEach(function (t, k) {
        var d = k - 1 - u, longe = Math.min(1.6, Math.abs(d));
        var x = d * w, e = 1 - encolhe * Math.min(1, longe), r = d * 150, op = longe > 1 ? Math.max(0, 1 - (longe - 1) * 2.4) : 1;
        if (anima) { gsap.set(t, { x: x, scale: e, rotation: r, opacity: op, zIndex: longe < .5 ? 2 : 1 }); }
        else { t.style.transform = 'translateX(' + x + 'px) scale(' + e + ')'; t.style.zIndex = longe < .5 ? 2 : 1; }
      });
    }
    function pintarEm(t, i) {
      var s = sabores[i];
      t.dataset.i = i;
      return PizzaMia.carregar(PizzaMia.montar(s.nome, s.ing)).then(function (z) {
        if (+t.dataset.i === i) { PizzaMia.pintar(t.getContext('2d'), z, 1); }
        return z;
      }).catch(function () {});
    }
    function vizinhas() {
      [0, 2].forEach(function (k) {
        var i = vizinho(atual, k - 1);
        if (+telas[k].dataset.i !== i || telas[k].dataset.i === undefined) { pintarEm(telas[k], i); }
      });
      telas.forEach(function (t, k) {
        if (k === 1) { t.setAttribute('role', 'img'); t.removeAttribute('aria-hidden'); }
        else { t.removeAttribute('role'); t.removeAttribute('aria-label'); t.setAttribute('aria-hidden', 'true'); }
      });
    }

    // o texto do sabor. Quem troca a pizza e quem chama.
    function contar(i) {
      var s = sabores[i];
      if (atual >= 0) { sabores[atual].botao.setAttribute('aria-pressed', 'false'); }
      atual = i;
      s.botao.setAttribute('aria-pressed', 'true');
      if (s.botao.hidden) { filtrar(s.tipo); }
      centralizar(s.botao);
      nome.textContent = s.nome;
      nome.style.setProperty('--letras', Math.max.apply(null, s.nome.split(' ').map(function (w) { return w.length; })));
      caberNome();
      ing.textContent = s.ing || s.nome;
      fornoPreco();
      var fichas = PizzaMia.montar(s.nome, s.ing).ingredientes.slice();
      COBERTURA.forEach(function (c) { if (c[0].test(s.ing) && fichas.indexOf(c[1]) < 0) { fichas.push(c[1]); } });
      soltos.textContent = '';
      fichas.forEach(function (id) {
        var li = document.createElement('li'), c = document.createElement('canvas');
        c.width = c.height = 150; li.appendChild(c); soltos.appendChild(li);
        PizzaMia.soltar(c.getContext('2d'), id).catch(function () {});
      });
      if (anima) {
        gsap.killTweensOf([nome, ing, preco]);
        gsap.fromTo(nome, { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .8, ease: 'expo.out' });
        gsap.fromTo([ing, preco], { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: .8, ease: 'expo.out', stagger: .08 });
        gsap.from(soltos.children, { y: -40, rotation: -50, opacity: 0, duration: .9, ease: 'expo.out', stagger: .07 });
      }
    }
    // o painel da casa muda preco e tira sabor de venda com a pagina aberta
    fornoPreco = function () {
      sabores.forEach(function (s) { s.botao.classList.toggle('esteira__sabor--fora', !!s.fora); });
      if (atual < 0) { return; }
      var s = sabores[atual], b = document.getElementById('fornoPedir');
      preco.textContent = s.fora ? 'Esgotado hoje' : s.preco;
      b.disabled = !!s.fora;
    };
    function rotular() {
      var s = sabores[atual];
      telas[1].setAttribute('aria-label', 'Pizza ' + s.nome + (s.ing ? ': ' + s.ing : ''));
    }

    // escolhida na esteira, no filtro ou no sorteio: monta peca por peca
    function mostrar(i) {
      if (i === atual) { return; }
      if (desliza) { desliza.kill(); desliza = null; }
      if (corre) { corre.kill(); corre = null; }
      u = 0; contar(i); rotular(); posicionar();
      var s = sabores[i], t = telas[1];
      t.dataset.i = i;
      PizzaMia.carregar(PizzaMia.montar(s.nome, s.ing)).then(function (pizza) {
        if (atual !== i || +t.dataset.i !== i) { return; }
        var ctx = t.getContext('2d');
        vizinhas();
        if (!anima) { PizzaMia.pintar(ctx, pizza, 1); return; }
        var g = { t: 0 };
        corre = gsap.timeline()
          .fromTo(t, { rotation: -46, scale: .9 }, { rotation: 0, scale: 1, duration: 1.8, ease: 'expo.out' }, 0)
          .to(g, { t: 1, duration: 2.2, ease: 'power3.out', onUpdate: function () { PizzaMia.pintar(ctx, pizza, g.t); } }, 0);
      }).catch(function () {});
    }

    // passou para o lado: as telas giram de papel e a que sobrou, ja fora
    // de vista, e pintada com o vizinho novo
    function trocarPapel(d) {
      if (d > 0) { telas.push(telas.shift()); } else { telas.unshift(telas.pop()); }
      u -= d;
      contar(vizinho(atual, d)); rotular(); vizinhas(); posicionar();
    }
    function assentar(d) {
      if (corre) { corre.progress(1).kill(); corre = null; }
      if (!anima) { u = 0; if (d) { u = d; trocarPapel(d); } posicionar(); return; }
      if (d) { trocarPapel(d); }
      var g = { u: u };
      desliza = gsap.to(g, { u: 0, duration: .9, ease: 'power3.out', onUpdate: function () { u = g.u; posicionar(); } });
    }

    var gesto = null;
    prato.addEventListener('pointerdown', function (e) {
      if (e.button || atual < 0 || e.target.closest('.forno__seta')) { return; }
      gesto = { id: e.pointerId, x: e.clientX, y: e.clientY, ux: e.clientX, ut: performance.now(), v: 0, base: u, vivo: false };
    });
    prato.addEventListener('pointermove', function (e) {
      if (!gesto) { return; }
      var dx = e.clientX - gesto.x, dy = e.clientY - gesto.y;
      if (!gesto.vivo) {
        // enquanto nao for claramente de lado, pode ser rolagem da pagina
        if (Math.abs(dx) < 8 || Math.abs(dx) <= Math.abs(dy)) { return; }
        gesto.vivo = true;
        if (desliza) { desliza.kill(); desliza = null; }
        if (corre) { corre.progress(1).kill(); corre = null; }
        gesto.base = u; prato.classList.add('arrastando');
        try { prato.setPointerCapture(gesto.id); } catch (erro) {}
      }
      var t = performance.now(), dt = t - gesto.ut;
      if (dt > 0) { gesto.v = (e.clientX - gesto.ux) / dt; }
      gesto.ux = e.clientX; gesto.ut = t;
      u = Math.max(-1, Math.min(1, gesto.base - dx / passada()));
      posicionar();
    });
    function largar() {
      if (!gesto) { return; }
      var g = gesto; gesto = null;
      if (!g.vivo) { return; }
      prato.classList.remove('arrastando');
      var rapido = Math.abs(g.v) > .35 && g.v * u < 0;
      assentar(Math.abs(u) > .28 || (rapido && Math.abs(u) > .05) ? (u > 0 ? 1 : -1) : 0);
    }
    prato.addEventListener('pointerup', largar);
    prato.addEventListener('pointercancel', largar);
    prato.querySelectorAll('.forno__seta').forEach(function (b) {
      b.addEventListener('click', function () { if (atual >= 0) { assentar(+b.dataset.passo); } });
    });
    window.addEventListener('resize', function () { if (atual >= 0) { posicionar(); } });

    esteira.addEventListener('click', function (e) {
      var b = e.target.closest('.esteira__sabor');
      if (b) { mostrar(+b.dataset.i); }
    });
    filtros.forEach(function (f) {
      f.addEventListener('click', function () {
        filtrar(f.dataset.tipo);
        mostrar(sabores.findIndex(function (s) { return s.tipo === f.dataset.tipo; }));
      });
    });
    document.getElementById('fornoSorte').addEventListener('click', function () {
      var i; do { i = Math.floor(Math.random() * sabores.length); } while (i === atual);
      mostrar(i);
    });

    // a primeira so monta quando a secao chega: e ali que se ve montar
    var primeira = sabores.findIndex(function (s) { return s.nome === 'Portuguesa'; });
    if (primeira < 0) { primeira = 0; }
    if ('IntersectionObserver' in window) {
      var chegada = new IntersectionObserver(function (v) {
        if (v[0].isIntersecting) { chegada.disconnect(); if (atual < 0) { mostrar(primeira); } }
      }, { threshold: .25 });
      chegada.observe(prato);
    } else { mostrar(primeira); }
  })();

  /* =======================================================
     5c. Uma foto em cada item do cardapio

     Pizza e esfiha sao montadas com o que o cardapio diz que levam;
     pacote e bebida usam recorte. O que nao da para mostrar com
     honestidade (M&Ms, pacoca) fica so na base de chocolate.
     Entra antes do livro ser paginado, e vale tambem sem GSAP.
     ======================================================= */
  var AVULSOS = 'assets/img/pizza/f-';
  function recorte(n) { return AVULSOS + n + '.webp'; }
  // esfihas cujo nome nao basta para saber o que vai em cima
  var ESFIHA = {
    'Mussarela': 'mussarela', 'Atum': 'atum', 'Catupiry': 'catupiry', 'Calabresa': 'calabresa moída',
    'Recheios especiais': 'camarão', 'Nevada': 'chocolate branco, banana',
    'M&Ms c/ chocolate': 'chocolate derretido', 'Paçoca c/ chocolate': 'chocolate derretido'
  };
  var BEBIDA = [[/coca|lata/i, 'refri'], [/laranja/i, 'laranja'], [/uva/i, 'uva'], [/guaran/i, 'guarana'], [/gua/i, 'agua']];

  function receita(secao, nome, ing) {
    if (secao === 'salgadas' || secao === 'doces') { return { nome: nome, ing: ing }; }
    if (secao === 'bordas') { return { nome: nome, ing: /requeij/i.test(nome) ? 'mussarela' : 'mussarela, catupiry' }; }
    if (secao === 'bebidas') {
      if (/cerveja/i.test(nome)) { return { copo: 'chopp' }; }
      return { copo: (BEBIDA.find(function (b) { return b[0].test(nome); }) || [0, 'refri'])[1] };
    }
    if (secao === 'pacotes') { return { imgs: /queijo/.test(ing) ? ['esfiha-carne', 'esfiha-queijo'] : ['esfiha-carne'] }; }
    if (nome === 'Carne') { return { imgs: ['esfiha-carne'] }; }
    if (nome === 'Queijo minas') { return { imgs: ['esfiha-queijo'] }; }
    if (/sabores/.test(nome)) { return { imgs: ['esfiha-carne', 'esfiha-queijo'] }; }
    var irma = sabores.find(function (s) { return s.tipo === 'doces' && s.nome === nome; });
    return { nome: nome, ing: ESFIHA[nome] || (irma && irma.ing) || ing, esfiha: true };
  }

  (function fotografar() {
    var secao = document.getElementById('cardapio'), fila = [];
    if (!secao || !window.PizzaMia) { return; }
    secao.querySelectorAll('.ticket__item').forEach(function (li) {
      var ing = li.querySelector('.ticket__ing');
      var r = receita(li.closest('.secao-card').dataset.secao, li.querySelector('.ticket__nome').textContent.trim(), ing ? ing.textContent.trim() : '');
      var f = document.createElement('span');
      f.className = 'ticket__foto'; f.setAttribute('aria-hidden', 'true');
      var imgs = r.copo ? [r.copo] : r.imgs;
      if (imgs) {
        if (r.copo) { f.classList.add('ticket__foto--copo'); }
        if (imgs.length > 1) { f.classList.add('ticket__foto--dupla'); }
        imgs.forEach(function (n) {
          var i = new Image(); i.loading = 'lazy'; i.decoding = 'async'; i.alt = ''; i.src = recorte(n); f.appendChild(i);
        });
      } else {
        var c = document.createElement('canvas'); c.width = c.height = 150; f.appendChild(c);
        fila.push([c, r]);
      }
      li.classList.add('com-foto');
      li.insertBefore(f, li.firstChild);
    });

    // sao quase cem: pintadas aos poucos, para nao travar a chegada
    function pintarFila() {
      var lote = fila.splice(0, 3);
      if (!lote.length) { return; }
      Promise.all(lote.map(function (x) {
        return PizzaMia.carregar(PizzaMia.montar(x[1].nome, x[1].ing, x[1].esfiha)).then(function (z) {
          PizzaMia.pintar(x[0].getContext('2d'), z, 1);
        });
      })).then(function () { setTimeout(pintarFila, 16); }).catch(function () {});
    }
    if ('IntersectionObserver' in window) {
      var o = new IntersectionObserver(function (v) {
        if (v[0].isIntersecting) { o.disconnect(); pintarFila(); }
      }, { rootMargin: '1400px 0px' });
      o.observe(secao);
    } else { pintarFila(); }
  })();

  // o couro da capa so desce quando a secao se aproxima
  (function vestir() {
    var livro = document.getElementById('livro');
    if (!livro) { return; }
    if (!('IntersectionObserver' in window)) { livro.classList.add('vestido'); return; }
    var o = new IntersectionObserver(function (v) {
      if (v[0].isIntersecting) { o.disconnect(); livro.classList.add('vestido'); }
    }, { rootMargin: '2000px 0px' });
    o.observe(livro);
  })();

  /* =======================================================
     5d. O carrinho e o pedido

     Nome e preco saem dos <li> do cardapio, como no forno. O `+` de cada
     item abre o balcao, que e o painel: ali se diz quantos, e na pizza
     tambem a outra metade e a borda. Dali em diante: entrega ou retirada,
     pagamento e o acompanhamento.

     Preco, promocao e esgotado vem de `Loja` (loja.js), que o painel da casa
     mexe. O pagamento e SIMULADO: nao ha campo de cartao em lugar nenhum, o
     codigo do Pix nao cobra e nenhum pedido chega a pizzaria. As telas dizem
     isso, e o aviso so sai quando for de verdade.

     Vem antes do portao do `anima`: funciona sem GSAP, so que parado.

     Duas regras ainda NAO confirmadas com a casa: o preco da meia a meia
     (aqui, metade de cada sabor) e quais sabores entram na esfiha de
     2, 3 ou 4.
     ======================================================= */
  (function pedido() {
    var balcao = document.getElementById('balcao'), cardapio = document.getElementById('cardapio');
    if (!balcao || !cardapio || !window.Loja) { return; }
    var Loja = window.Loja;
    var folha = document.getElementById('balcaoFolha'), titulo = document.getElementById('balcaoTitulo');
    var corpo = document.getElementById('balcaoCorpo'), pe = document.getElementById('balcaoPe');
    var voltar = document.getElementById('balcaoVoltar'), fechar = document.getElementById('balcaoFechar');
    var pilula = document.getElementById('pedidoPilula'), aviso = document.getElementById('pedidoAviso');
    var ligar = document.querySelector('.ligar-fixo');
    var linhas = [], meu = null, deOnde = null, aberto = false, naHistoria = false, volta = null, calado = false;

    /* ---- o cardapio em dados ---- */
    function centavos(t) { return parseInt(t.replace(/\D/g, ''), 10); }
    var reais = Loja.reais;
    function lista(t) { return t.split(/, | ou /).map(function (x) { return x.trim(); }); }
    function maiuscula(t) { return t.charAt(0).toUpperCase() + t.slice(1); }

    var itens = Array.prototype.map.call(cardapio.querySelectorAll('.ticket__item'), function (li) {
      var ing = li.querySelector('.ticket__ing');
      var it = {
        li: li, secao: li.closest('.secao-card').dataset.secao,
        nome: li.querySelector('.ticket__nome').textContent.trim(),
        ing: ing ? ing.textContent.trim() : '',
        etiqueta: li.querySelector('.ticket__preco')
      };
      it.k = it.secao + ':' + it.nome;
      it.base = it.preco = centavos(it.etiqueta.textContent);
      it.aberto = it.ing === 'a partir de';
      it.pizza = it.secao === 'salgadas' || it.secao === 'doces';
      // o que leva, para sair de venda quando o ingrediente acaba
      var r = receita(it.secao, it.nome, it.ing);
      it.ings = r.nome && window.PizzaMia ? PizzaMia.montar(r.nome, r.ing, r.esfiha).ingredientes : [];
      return it;
    });
    function da(secao) { return itens.filter(function (i) { return i.secao === secao; }); }
    var bordas = [];
    da('bordas').forEach(function (b) {
      lista(b.nome.replace(/^Borda de /, '')).forEach(function (n) { bordas.push({ nome: n, preco: b.preco, it: b }); });
    });
    var esfihas = da('esfihas');
    var simples = esfihas.slice(0, esfihas.findIndex(function (e) { return /sabores/.test(e.nome); }));
    // o que se escolhe antes de pedir: { quantos, entre }
    itens.forEach(function (it) {
      var n = /^(\d) sabores/.exec(it.nome), duas = /^(.+) ou (\S+)( .+)$/.exec(it.nome);
      if (n) { it.escolha = { quantos: +n[1], entre: simples.map(function (e) { return e.nome; }), itens: simples }; }
      else if (it.secao === 'bebidas' && duas) { it.escolha = { quantos: 1, entre: [duas[1], duas[2]] }; it.tamanho = duas[3]; }
      else if (it.secao === 'esfihas' && / ou /.test(it.ing)) { it.escolha = { quantos: 1, entre: lista(it.ing).map(maiuscula) }; }
    });

    /* ---- pecas de tela ---- */
    function el(tag, classe, texto) {
      var e = document.createElement(tag);
      if (classe) { e.className = classe; }
      if (texto != null) { e.textContent = texto; }
      if (tag === 'button') { e.type = 'button'; }
      return e;
    }
    function cruz() {
      return '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';
    }
    // uma pizza, ou duas metades com o corte no meio
    function assar(a, b) {
      return Promise.all([a, b].map(function (s) {
        if (!s) { return null; }
        var r = receita(s.secao, s.nome, s.ing);
        return PizzaMia.carregar(PizzaMia.montar(r.nome, r.ing, r.esfiha));
      }));
    }
    function servir(tela, par, t) {
      var ctx = tela.getContext('2d'), L = tela.width;
      if (!par[1]) { PizzaMia.pintar(ctx, par[0], t); return; }
      if (!tela.meias) { tela.meias = [0, 1].map(function () { var c = el('canvas'); c.width = c.height = L; return c; }); }
      ctx.clearRect(0, 0, L, L);
      par.forEach(function (p, k) {
        PizzaMia.pintar(tela.meias[k].getContext('2d'), p, t);
        ctx.drawImage(tela.meias[k], k * L / 2, 0, L / 2, L, k * L / 2, 0, L / 2, L);
      });
      ctx.fillStyle = 'rgba(70,14,4,.55)';
      ctx.fillRect(L / 2 - L * .003, L * .03, L * .006, L * .94);
    }
    function retrato(it, meia, lado) {
      var f = el('span', 'retrato'); f.setAttribute('aria-hidden', 'true');
      var r = receita(it.secao, it.nome, it.ing), imgs = r.copo ? [r.copo] : r.imgs;
      if (imgs) {
        if (imgs.length > 1) { f.classList.add('retrato--dupla'); }
        imgs.forEach(function (n) { var i = new Image(); i.alt = ''; i.src = recorte(n); f.appendChild(i); });
      } else if (window.PizzaMia) {
        var c = el('canvas'); c.width = c.height = lado || 150; f.appendChild(c);
        assar(it, meia).then(function (par) { servir(c, par, 1); }).catch(function () {});
      }
      return f;
    }
    function passos(n, muda, nome) {
      var d = el('div', 'passos'), v = el('span', 'passos__n', n);
      [-1, 1].forEach(function (k) {
        var b = el('button', 'passos__b', k < 0 ? '\u2212' : '+');
        b.setAttribute('aria-label', (k < 0 ? 'Menos um: ' : 'Mais um: ') + nome);
        b.addEventListener('click', function () { muda(k, v); });
        d.appendChild(b);
        if (k < 0) { d.appendChild(v); }
      });
      return d;
    }
    // botoes de escolher um: devolve o grupo
    function fichas(rotulo, opcoes, vale, aoEscolher) {
      var g = el('div', 'escolhas'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', rotulo);
      opcoes.forEach(function (o) {
        var b = el('button', 'ficha', o.nome);
        if (o.preco) { b.appendChild(el('small', '', '+ ' + reais(o.preco))); }
        b.setAttribute('aria-pressed', String(o === vale));
        b.addEventListener('click', function () {
          Array.prototype.forEach.call(g.children, function (x) { x.setAttribute('aria-pressed', String(x === b)); });
          aoEscolher(o);
        });
        g.appendChild(b);
      });
      return g;
    }
    function acao(texto, faz, preco) {
      var b = el('button', 'botao botao--acento balcao__acao', texto);
      if (preco) { b.appendChild(el('strong', '', preco)); }
      b.addEventListener('click', faz);
      return b;
    }

    /* ---- a conta ---- */
    function unidade(l) {
      var p = l.meia ? Math.round((l.item.preco + l.meia.preco) / 2) : l.item.preco;
      return p + (l.borda ? l.borda.preco : 0);
    }
    function soma() { return linhas.reduce(function (t, l) { return t + unidade(l) * l.n; }, 0); }
    function quantos() { return linhas.reduce(function (t, l) { return t + l.n; }, 0); }
    function totalTexto() { return (linhas.some(function (l) { return l.item.aberto; }) ? 'a partir de ' : '') + reais(soma()); }
    function nomeDa(l) {
      // "Guarana ou Sprite 2L" vira o que a pessoa escolheu
      if (l.sabores && l.item.tamanho) { return l.sabores[0] + l.item.tamanho; }
      return l.meia ? 'Meia ' + l.item.nome + ', meia ' + l.meia.nome : l.item.nome;
    }
    function detalhe(l) {
      var d = [];
      if (l.borda) { d.push('borda de ' + l.borda.nome); }
      if (l.sabores && !l.item.tamanho) { d.push(l.sabores.join(', ')); }
      if (l.item.secao === 'esfihas') { d.unshift('esfiha'); }
      if (l.item.secao === 'pacotes') { d.push(l.item.ing); }
      return maiuscula(d.join(' · '));
    }
    function chave(l) { return [nomeDa(l), detalhe(l), l.item.secao].join('|'); }

    // quantos deste item ja estao no carrinho, para nao passar do estoque
    function noCarrinho(it) { return linhas.reduce(function (t, l) { return t + (l.item === it ? l.n : 0); }, 0); }
    function problema(l) {
      if (Loja.fora(l.item) || (l.meia && Loja.fora(l.meia)) || (l.borda && Loja.fora(l.borda.it))) { return 'Acabou agora há pouco. Tire do carrinho para continuar.'; }
      var r = Loja.restam(l.item);
      return noCarrinho(l.item) > r ? (r === 1 ? 'Só resta 1.' : 'Só restam ' + r + '.') : '';
    }

    function somar(l) {
      var igual = linhas.find(function (x) { return chave(x) === chave(l); });
      if (igual) { igual.n += l.n; } else { linhas.push(l); }
      aviso.textContent = nomeDa(l) + ' no carrinho. Total ' + totalTexto() + '.';
      atualizar();
    }
    function atualizar() {
      var n = quantos(), nova = pilula.hidden && n > 0;
      document.getElementById('pedidoConta').textContent = n;
      document.getElementById('pedidoSoma').textContent = reais(soma());
      // carrinho vazio e pedido andando: a pilula acompanha o pedido
      var p = !n && meu && Loja.pedido(meu);
      pilula.classList.toggle('pedido-pilula--anda', !!p);
      pilula.querySelector('span:not(.pedido-pilula__conta)').textContent = p ? 'Pedido ' + p.num : 'Carrinho';
      if (p) { document.getElementById('pedidoSoma').textContent = Loja.dito(p.estado, p.tipo); }
      pilula.setAttribute('aria-label', p ? 'Ver pedido ' + p.num + ': ' + Loja.dito(p.estado, p.tipo)
        : 'Ver carrinho: ' + n + (n === 1 ? ' item, ' : ' itens, ') + totalTexto());
      pilula.hidden = !n && !p;
      if (ligar) { ligar.classList.toggle('com-carrinho', !pilula.hidden); }
      lembrar();
      if (nova && anima) { gsap.fromTo(pilula, { y: 110 }, { y: 0, duration: .9, ease: 'expo.out', clearProps: 'transform' }); }
      itens.forEach(function (it) {
        if (!it.conta) { return; }
        var q = linhas.reduce(function (t, l) { return t + (l.item === it || l.meia === it ? l.n : 0); }, 0);
        it.conta.textContent = q; it.conta.hidden = !q;
      });
    }

    // a comida vai da pagina ate a pilula
    function voar(de, it, meia) {
      if (!anima) { return; }
      var r = de.getBoundingClientRect(), lado = Math.max(70, Math.min(r.width, 260));
      var alvo = document.getElementById('pedidoConta'), p = pilula.getBoundingClientRect();
      var f = retrato(it, meia); f.classList.add('retrato--voa');
      var de0 = de.querySelector('canvas') || (de.tagName === 'CANVAS' ? de : null), c = f.querySelector('canvas');
      if (de0 && c) { c.getContext('2d').drawImage(de0, 0, 0, 150, 150); }
      document.body.appendChild(f);
      gsap.set(f, { width: lado, height: lado, x: r.left + r.width / 2 - lado / 2, y: r.top + r.height / 2 - lado / 2 });
      // o y da pilula entrando nao conta: ela pousa rente ao pe da tela
      var fimY = window.innerHeight - (window.innerHeight - p.bottom + (parseFloat(gsap.getProperty(pilula, 'y')) || 0)) - p.height / 2 - lado / 2;
      gsap.timeline({ onComplete: function () { f.remove(); } })
        .to(f, { x: p.left + 34 - lado / 2, duration: .9, ease: 'power3.inOut' }, 0)
        .to(f, { y: fimY, duration: .9, ease: 'power3.in' }, 0)
        .to(f, { rotation: 220, scale: 34 / lado, duration: .9, ease: 'power3.in' }, 0)
        .fromTo(alvo, { scale: 1.7 }, { scale: 1, duration: .8, ease: 'expo.out', clearProps: 'transform' }, .86);
    }

    /* ---- o balcao: um painel, duas telas ---- */
    function tela(nome, texto, aoVoltar) {
      balcao.dataset.tela = nome;
      titulo.textContent = texto;
      volta = aoVoltar || null; voltar.hidden = !volta;
      corpo.textContent = ''; pe.textContent = ''; corpo.scrollTop = 0;
    }
    function entrar() {
      if (calado) { return; }
      if (!aberto) { abrir(); } else { titulo.focus({ preventScroll: true }); }
      if (anima) {
        gsap.from(corpo.children, { y: 34, opacity: 0, duration: .8, ease: 'expo.out', stagger: .06, clearProps: 'transform,opacity' });
      }
    }
    function deitado() { return window.innerWidth >= 720; }
    function abrir() {
      aberto = true; deOnde = document.activeElement;
      if (anima) { gsap.killTweensOf([balcao, folha]); gsap.set([balcao, folha], { clearProps: 'all' }); }
      balcao.hidden = false; travarFundo(true);
      // o voltar do celular fecha o painel, em vez de sair do site
      // `manual` nesta entrada: sem isso voltar para uma URL com #secao rola a
      // pagina para o comeco dela, e a pessoa perde o lugar no cardapio
      try { history.scrollRestoration = 'manual'; history.pushState({ balcao: 1 }, ''); naHistoria = true; } catch (erro) { naHistoria = false; }
      if (anima) {
        gsap.fromTo(balcao, { backgroundColor: 'rgba(18,3,3,0)' }, { backgroundColor: 'rgba(18,3,3,.72)', duration: .8, ease: 'expo.out' });
        gsap.fromTo(folha, deitado() ? { xPercent: 104 } : { yPercent: 104 }, { xPercent: 0, yPercent: 0, duration: 1, ease: 'expo.out', clearProps: 'transform' });
      }
      titulo.focus({ preventScroll: true });
    }
    function sair(pelaHistoria) {
      if (!aberto) { return; }
      aberto = false;
      if (naHistoria && !pelaHistoria) { naHistoria = false; try { history.back(); } catch (erro) {} }
      naHistoria = false;
      travarFundo(false);
      function fim() { balcao.hidden = true; }
      if (anima) {
        gsap.killTweensOf([balcao, folha]);
        gsap.to(balcao, { backgroundColor: 'rgba(18,3,3,0)', duration: .6, ease: 'power3.in' });
        gsap.to(folha, { xPercent: deitado() ? 104 : 0, yPercent: deitado() ? 0 : 104, duration: .6, ease: 'power3.in', onComplete: fim });
      } else { fim(); }
      var f = deOnde && document.contains(deOnde) && deOnde.offsetParent ? deOnde : pilula;
      if (!f.hidden) { f.focus({ preventScroll: true }); }
    }
    window.addEventListener('popstate', function () {
      if (aberto) { sair(true); }
      setTimeout(function () { try { history.scrollRestoration = 'auto'; } catch (erro) {} }, 0);
    });
    fechar.addEventListener('click', function () { sair(); });
    voltar.addEventListener('click', function () { if (volta) { volta(); } });
    balcao.addEventListener('pointerdown', function (e) { if (e.target === balcao) { sair(); } });
    balcao.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { sair(); return; }
      if (e.key !== 'Tab') { return; }
      var f = Array.prototype.filter.call(balcao.querySelectorAll('button:not(:disabled),a[href],input,select,textarea'), function (x) { return x.offsetParent; });
      var i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    });

    // tela 1: como vai ser
    function telaMontar(it, aoVoltar) {
      var l = { item: it, n: 1 }, quadro = null, par = null, corre = null;
      tela('montar', it.nome, aoVoltar);

      function botao() {
        pe.textContent = '';
        var falta = l.sabores ? it.escolha.quantos - l.sabores.length : 0;
        if (l.querMeia && !l.meia) { falta = 1; }
        var cabe = Loja.restam(it) - noCarrinho(it);
        pe.appendChild(passos(l.n, function (k) { l.n = Math.max(1, Math.min(Math.max(1, cabe), l.n + k)); botao(); pe.querySelectorAll('.passos__b')[k < 0 ? 0 : 1].focus(); }, it.nome));
        var b = acao(falta ? (l.querMeia ? 'Escolha a outra metade' : 'Escolha mais ' + falta) : 'Adicionar', function () {
          var novo = { item: it, n: l.n, meia: l.meia, borda: l.borda, sabores: l.sabores && l.sabores.slice() };
          somar(novo); sair(); voar(quadro || corpo.querySelector('.retrato'), it, l.meia);
        }, falta ? '' : reais(unidade(l) * l.n));
        b.disabled = !!falta || cabe < 1;
        pe.appendChild(b);
        if (cabe < 1) { pe.appendChild(el('p', 'balcao__nota', 'O que resta deste item já está no seu carrinho.')); }
        else if (cabe < 10) { pe.appendChild(el('p', 'balcao__nota', cabe === 1 ? 'Só resta 1.' : 'Só restam ' + cabe + '.')); }
      }

      if (it.pizza && window.PizzaMia) {
        quadro = el('canvas', 'montar__pizza'); quadro.width = quadro.height = 620;
        quadro.setAttribute('role', 'img');
        corpo.appendChild(quadro);
        var frase = el('p', 'montar__ing'); corpo.appendChild(frase);
        var assa = function (doZero) {
          var vez = {}; quadro.vez = vez;
          quadro.setAttribute('aria-label', 'Pizza: ' + nomeDa(l));
          frase.hidden = !l.meia && it.ing.toLowerCase() === it.nome.toLowerCase();
          frase.textContent = l.meia ? it.nome + ': ' + (it.ing || it.nome) + '. ' + l.meia.nome + ': ' + (l.meia.ing || l.meia.nome) + '.' : maiuscula(it.ing || it.nome);
          assar(it, l.meia).then(function (p) {
            if (quadro.vez !== vez) { return; }
            par = p; if (corre) { corre.kill(); }
            if (!anima) { servir(quadro, par, 1); return; }
            var g = { t: doZero ? 0 : .35 };
            corre = gsap.timeline()
              .fromTo(quadro, { rotation: doZero ? -60 : -24 }, { rotation: 0, duration: 1.6, ease: 'expo.out' }, 0)
              .to(g, { t: 1, duration: 1.6, ease: 'power3.out', onUpdate: function () { servir(quadro, par, g.t); } }, 0);
          }).catch(function () {});
        };
        assa(true);

        var INTEIRA = { nome: 'Inteira' }, MEIA = { nome: 'Meia a meia' };
        var outra = el('div', 'outra'); outra.hidden = true;
        corpo.appendChild(fichas('Inteira ou meia a meia', [INTEIRA, MEIA], INTEIRA, function (o) {
          l.querMeia = o === MEIA; outra.hidden = !l.querMeia;
          if (!l.querMeia && l.meia) { l.meia = null; assa(); listar(''); }
          if (l.querMeia && !outra.dataset.pronta) { outra.dataset.pronta = '1'; listar(''); }
          botao();
        }));
        var idBusca = 'buscaMetade', rot = el('label', 'campo__rotulo', 'A outra metade'), busca = el('input', 'campo__caixa');
        rot.htmlFor = idBusca; busca.id = idBusca; busca.type = 'search'; busca.placeholder = 'Procurar sabor'; busca.autocomplete = 'off';
        var achados = el('div', 'outra__lista'); achados.setAttribute('role', 'group'); achados.setAttribute('aria-label', 'Sabores para a outra metade');
        outra.appendChild(rot); outra.appendChild(busca); outra.appendChild(achados); corpo.appendChild(outra);
        var limpo = function (t) { return t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); };
        var listar = function (q) {
          achados.textContent = '';
          da(it.secao).filter(function (s) { return s !== it && !Loja.fora(s) && limpo(s.nome + ' ' + s.ing).indexOf(limpo(q)) >= 0; }).forEach(function (s) {
            var b = el('button', 'outra__sabor');
            b.appendChild(el('b', '', s.nome)); b.appendChild(el('span', '', reais(s.preco)));
            b.setAttribute('aria-pressed', String(l.meia === s));
            b.addEventListener('click', function () {
              l.meia = s;
              Array.prototype.forEach.call(achados.children, function (x) { x.setAttribute('aria-pressed', String(x === b)); });
              assa(); botao();
              if (anima) { gsap.to(corpo, { scrollTop: 0, duration: 1, ease: 'expo.out' }); } else { corpo.scrollTop = 0; }
            });
            achados.appendChild(b);
          });
          if (!achados.children.length) { achados.appendChild(el('p', 'outra__nada', 'Nenhum sabor com esse nome.')); }
        };
        busca.addEventListener('input', function () { listar(busca.value); });

        corpo.appendChild(el('p', 'campo__rotulo', 'Borda'));
        var SEM = { nome: 'Sem borda' };
        corpo.appendChild(fichas('Borda', [SEM].concat(bordas.filter(function (b) { return !Loja.fora(b.it); })), SEM, function (o) { l.borda = o === SEM ? null : o; botao(); }));
      } else {
        var foto = retrato(it, null, 420); foto.classList.add('retrato--grande'); corpo.appendChild(foto);
        if (it.ing && !it.aberto && !it.escolha) { corpo.appendChild(el('p', 'montar__ing', maiuscula(it.ing))); }
      }
      if (it.escolha) {
        l.sabores = [];
        var Q = it.escolha.quantos;
        corpo.appendChild(el('p', 'montar__ing', Q === 1 ? 'Escolha um.' : 'Escolha ' + Q + ' sabores.'));
        var g = el('div', 'escolhas'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'Opções');
        it.escolha.entre.forEach(function (n, i) {
          if (it.escolha.itens && Loja.fora(it.escolha.itens[i])) { return; }
          var b = el('button', 'ficha', n); b.setAttribute('aria-pressed', 'false');
          b.addEventListener('click', function () {
            var i = l.sabores.indexOf(n);
            if (i >= 0) { l.sabores.splice(i, 1); } else { l.sabores.push(n); if (l.sabores.length > Q) { l.sabores.shift(); } }
            Array.prototype.forEach.call(g.children, function (x) { x.setAttribute('aria-pressed', String(l.sabores.indexOf(x.textContent) >= 0)); });
            botao();
          });
          g.appendChild(b);
        });
        corpo.appendChild(g);
      }
      botao(); entrar();
    }

    // tela 2: o que ja tem
    function telaPedido() {
      tela('carrinho', 'Seu carrinho');
      if (!linhas.length && meu && Loja.pedido(meu)) { telaAcompanhar(); return; }
      if (!linhas.length) {
        corpo.appendChild(el('p', 'balcao__vazio', 'Ainda não tem nada aqui. Abra o cardápio e toque no + do que quiser.'));
        pe.appendChild(acao('Voltar ao cardápio', function () { sair(); }));
        entrar(); return;
      }
      var ol = el('ol', 'pedido');
      function conta() {
        pe.textContent = '';
        var t = el('p', 'balcao__total', 'Total'); t.appendChild(el('strong', '', totalTexto())); pe.appendChild(t);
        var parado = !Loja.dados().aceitando, ruim = linhas.some(problema), falta = minimoFalta();
        if (parado) { pe.appendChild(el('p', 'balcao__nota balcao__nota--forte', 'A casa pausou os pedidos pelo site por alguns minutos. Se tiver pressa, ligue (11) 2452-8022.')); }
        var b = acao('Continuar', function () { telaEntrega(); }); b.disabled = parado || ruim; pe.appendChild(b);
        if (falta > 0) { pe.appendChild(el('p', 'balcao__nota', 'Para entregar, faltam ' + reais(falta) + '. Para retirar, não tem mínimo.')); }
        pe.appendChild(avisoDemo());
      }
      function por(l) {
        var li = el('li', 'pedido__linha'), txt = el('div', 'pedido__txt'), preco = el('span', 'pedido__preco');
        function valor() { preco.textContent = reais(unidade(l) * l.n); }
        li.appendChild(retrato(l.item, l.meia));
        txt.appendChild(el('b', '', nomeDa(l)));
        if (detalhe(l)) { txt.appendChild(el('span', '', detalhe(l))); }
        var mal = problema(l); if (mal) { txt.appendChild(el('em', 'pedido__ruim', mal)); }
        li.appendChild(txt); valor(); li.appendChild(preco);
        li.appendChild(passos(l.n, function (k, v) {
          if (k > 0 && noCarrinho(l.item) >= Loja.restam(l.item)) { aviso.textContent = 'Não tem mais ' + nomeDa(l) + '.'; return; }
          l.n += k; v.textContent = l.n;
          if (l.n < 1) { linhas.splice(linhas.indexOf(l), 1); atualizar(); if (linhas.length) { li.remove(); conta(); titulo.focus({ preventScroll: true }); } else { telaPedido(); } return; }
          valor(); atualizar(); if (mal && !problema(l)) { telaPedido(); return; } conta();
        }, nomeDa(l)));
        ol.appendChild(li);
      }
      linhas.forEach(por);
      corpo.appendChild(ol);

      // para beber, sem sair daqui
      corpo.appendChild(el('p', 'campo__rotulo', 'Para beber'));
      var beber = el('div', 'beber'); beber.setAttribute('role', 'group'); beber.setAttribute('aria-label', 'Bebidas');
      da('bebidas').forEach(function (it) {
        if (Loja.fora(it)) { return; }
        var b = el('button', 'beber__item');
        b.appendChild(retrato(it)); b.appendChild(el('b', '', it.nome)); b.appendChild(el('span', '', (it.aberto ? 'a partir de ' : '') + reais(it.preco)));
        b.addEventListener('click', function () {
          if (it.escolha) { telaMontar(it, telaPedido); return; }
          if (noCarrinho(it) >= Loja.restam(it)) { return; }
          var lado = beber.scrollLeft, alto = corpo.scrollTop;
          somar({ item: it, n: 1 });
          ol.textContent = ''; linhas.forEach(por); conta();
          beber.scrollLeft = lado; corpo.scrollTop = alto;
          if (anima) {
            var li = ol.children[linhas.findIndex(function (l) { return l.item === it; })];
            gsap.from(li, { x: 40, opacity: 0, duration: .8, ease: 'expo.out', clearProps: 'transform,opacity' });
          }
        });
        beber.appendChild(b);
      });
      corpo.appendChild(beber);
      conta(); entrar();
    }

    /* ---- daqui para baixo, fechar o pedido ----
       `ficha` e o que a pessoa escreveu. Fica so nesta aba. */
    var ficha = { tipo: 'entrega', nome: '', fone: '', rua: '', num: '', compl: '', bairro: '', obs: '', modo: 'pix', troco: '' };
    try { Object.assign(ficha, JSON.parse(sessionStorage.getItem('pizzamia.ficha')) || {}); } catch (erro) {}
    function anotar() { try { sessionStorage.setItem('pizzamia.ficha', JSON.stringify(ficha)); } catch (erro) {} }

    function avisoDemo() { return el('p', 'balcao__nota balcao__demo', 'Demonstração: nada é cobrado e nenhum pedido chega à pizzaria.'); }
    function entregaDaCasa() { return Loja.dados().entrega; }
    function minimoFalta() { return entregaDaCasa().minimo - soma(); }
    function bairroEscolhido() { return entregaDaCasa().bairros.find(function (b) { return b.nome === ficha.bairro; }); }
    function frete() { var b = ficha.tipo === 'entrega' && bairroEscolhido(); return b ? b.taxa : 0; }
    function minutosDe(tipo) { return tipo === 'entrega' ? entregaDaCasa().tempoEntrega : entregaDaCasa().tempoRetirada; }

    function campo(id, rotulo, dica, tipo) {
      var d = el('div', 'campo'), r = el('label', 'campo__rotulo', rotulo), i = el(tipo === 'area' ? 'textarea' : 'input', 'campo__caixa');
      i.id = 'ficha-' + id; r.htmlFor = i.id;
      if (tipo === 'area') { i.rows = 2; } else { i.type = tipo || 'text'; }
      i.value = ficha[id]; i.autocomplete = 'off';
      if (dica) { i.placeholder = dica; }
      i.addEventListener('input', function () { ficha[id] = i.value; anotar(); acusar(i, ''); });
      d.appendChild(r); d.appendChild(i);
      return d;
    }
    function acusar(i, texto) {
      var e = i.parentNode.querySelector('.campo__erro');
      if (!texto) { if (e) { e.remove(); } i.removeAttribute('aria-invalid'); i.removeAttribute('aria-describedby'); return; }
      if (!e) { e = el('p', 'campo__erro'); e.id = i.id + '-erro'; i.parentNode.appendChild(e); }
      e.textContent = texto; i.setAttribute('aria-invalid', 'true'); i.setAttribute('aria-describedby', e.id);
    }
    function resumo(cobra) {
      var d = el('dl', 'soma');
      function linha(a, b, forte) { var l = el('div', forte ? 'soma__total' : ''); l.appendChild(el('dt', '', a)); l.appendChild(el('dd', '', b)); d.appendChild(l); }
      linha('Itens', reais(soma()));
      if (ficha.tipo === 'entrega') { linha('Entrega', bairroEscolhido() ? reais(frete()) : 'escolha o bairro'); }
      else { linha('Retirada', 'sem taxa'); }
      linha('Total', (linhas.some(function (l) { return l.item.aberto; }) ? 'a partir de ' : '') + reais(soma() + frete()), true);
      return d;
    }

    // tela 3: entrega ou retirada
    function telaEntrega(focar) {
      tela('entrega', 'Como você recebe?', telaPedido);
      var E = { nome: 'Entrega' }, R = { nome: 'Retirar na loja' };
      corpo.appendChild(fichas('Entrega ou retirada', [E, R], ficha.tipo === 'entrega' ? E : R, function (o) {
        ficha.tipo = o === E ? 'entrega' : 'retirada'; anotar(); arrumar();
      }));
      var tempo = el('p', 'balcao__tempo'); corpo.appendChild(tempo);

      var onde = el('div', 'onde');
      var db = el('div', 'campo'), rb = el('label', 'campo__rotulo', 'Bairro'), sb = el('select', 'campo__caixa');
      sb.id = 'ficha-bairro'; rb.htmlFor = sb.id;
      function op(v, texto) { var o = el('option', '', texto); o.value = v; sb.appendChild(o); }
      op('', 'Escolha o bairro');
      entregaDaCasa().bairros.forEach(function (b) { op(b.nome, b.nome + ' · ' + (b.taxa ? reais(b.taxa) : 'grátis')); });
      op('outro', 'Meu bairro não está aqui');
      sb.value = bairroEscolhido() || ficha.bairro === 'outro' ? ficha.bairro : '';
      sb.addEventListener('change', function () { ficha.bairro = sb.value; anotar(); acusar(sb, sb.value === 'outro' ? 'Ligue (11) 2452-8022 para saber se a entrega chega aí, ou escolha retirar na loja.' : ''); rodape(); });
      db.appendChild(rb); db.appendChild(sb); onde.appendChild(db);
      var duo = el('div', 'campos');
      onde.appendChild(campo('rua', 'Rua'));
      duo.appendChild(campo('num', 'Número')); duo.appendChild(campo('compl', 'Complemento', 'se tiver')); onde.appendChild(duo);
      corpo.appendChild(onde);
      var loja = el('p', 'onde__loja', 'Av. Emilio Ribas, 3175, Vila Galvão, Guarulhos.'); corpo.appendChild(loja);

      corpo.appendChild(campo('nome', 'Seu nome'));
      corpo.appendChild(campo('fone', 'Telefone', '(11) 90000-0000', 'tel'));
      corpo.appendChild(campo('obs', 'Observação', 'ponto da pizza, campainha, troco', 'area'));
      var ex = el('button', 'elo elo--botao', 'Preencher com dados de exemplo');
      ex.addEventListener('click', function () {
        Object.assign(ficha, { nome: 'Cliente de exemplo', fone: '(11) 90000-0000', rua: 'Rua de Exemplo', num: '100', bairro: (entregaDaCasa().bairros[0] || {}).nome || '' });
        anotar(); telaEntrega(true);
      });
      corpo.appendChild(ex);

      function rodape() {
        pe.textContent = ''; pe.appendChild(resumo());
        if (ficha.tipo === 'entrega' && minimoFalta() > 0) {
          pe.appendChild(el('p', 'balcao__nota balcao__nota--forte', 'O mínimo para entrega é ' + reais(entregaDaCasa().minimo) + '. Faltam ' + reais(minimoFalta()) + '.'));
        }
        pe.appendChild(acao('Ir para o pagamento', conferir)); pe.appendChild(avisoDemo());
      }
      function arrumar() {
        var ent = ficha.tipo === 'entrega';
        onde.hidden = !ent; loja.hidden = ent;
        tempo.textContent = (ent ? 'Chega em cerca de ' : 'Fica pronta em cerca de ') + minutosDe(ficha.tipo) + ' minutos' + (entregaDaCasa().exemplo ? ' (tempo e taxas de exemplo).' : '.');
        var a = agoraNaPizzaria();
        if (a && !(a.minutos >= ABRE && a.minutos < FECHA)) { tempo.appendChild(el('span', '', 'A casa abre às 18h. Fora do horário o site só vai aceitar pedido para depois; aqui a demonstração segue.')); }
        rodape();
      }
      function conferir() {
        var ent = ficha.tipo === 'entrega', erros = [];
        function exige(id, vale, texto) { var i = document.getElementById('ficha-' + id); acusar(i, vale ? '' : texto); if (!vale) { erros.push(i); } }
        if (ent) {
          exige('bairro', !!bairroEscolhido(), ficha.bairro === 'outro' ? 'Ligue (11) 2452-8022 para saber se a entrega chega aí, ou escolha retirar na loja.' : 'Escolha o bairro para calcular a entrega.');
          exige('rua', ficha.rua.trim().length > 2, 'Escreva o nome da rua.');
          exige('num', !!ficha.num.trim(), 'Falta o número.');
        }
        exige('nome', ficha.nome.trim().length > 1, 'Escreva um nome para chamar na entrega.');
        exige('fone', ficha.fone.replace(/\D/g, '').length >= 10, 'Escreva o telefone com DDD.');
        if (erros.length) { erros[0].focus(); return; }
        if (ent && minimoFalta() > 0) { pe.querySelector('.balcao__nota--forte').scrollIntoView({ block: 'nearest' }); return; }
        telaPagar();
      }
      arrumar(); if (focar) { titulo.focus({ preventScroll: true }); } else { entrar(); }
    }

    // tela 4: como paga
    var MODOS = [
      { id: 'pix', nome: 'Pix', diz: 'Paga agora pelo site' },
      { id: 'cartao', nome: 'Cartão', diz: 'Crédito ou débito, agora pelo site' },
      { id: 'maquininha', nome: 'Cartão na entrega', diz: 'A maquininha vai junto', loja: 'Cartão na retirada', lojaDiz: 'Na maquininha do balcão' },
      { id: 'dinheiro', nome: 'Dinheiro', diz: 'Com troco, se precisar' }
    ];
    function telaPagar() {
      tela('pagar', 'Pagamento', function () { telaEntrega(); });
      var ret = ficha.tipo === 'retirada', g = el('div', 'modos'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'Forma de pagamento');
      MODOS.forEach(function (m) {
        var b = el('button', 'modo'); b.appendChild(el('b', '', ret && m.loja || m.nome)); b.appendChild(el('span', '', ret && m.lojaDiz || m.diz));
        b.setAttribute('aria-pressed', String(ficha.modo === m.id));
        b.addEventListener('click', function () {
          ficha.modo = m.id; anotar();
          Array.prototype.forEach.call(g.children, function (x) { x.setAttribute('aria-pressed', String(x === b)); });
          arrumar();
        });
        g.appendChild(b);
      });
      corpo.appendChild(g);
      var troco = campo('troco', 'Troco para quanto?', 'deixe vazio se não precisar'); troco.querySelector('input').inputMode = 'decimal'; corpo.appendChild(troco);
      function arrumar() {
        troco.hidden = ficha.modo !== 'dinheiro';
        pe.textContent = ''; pe.appendChild(resumo());
        pe.appendChild(acao(ficha.modo === 'pix' ? 'Gerar o Pix' : ficha.modo === 'cartao' ? 'Pagar com cartão' : 'Fazer o pedido', function () {
          if (ficha.modo === 'pix' || ficha.modo === 'cartao') { telaSimular(); return; }
          var t = parseInt(ficha.troco.replace(/,\d*$/, '').replace(/\D/g, ''), 10) * 100;
          if (ficha.modo === 'dinheiro' && t && t < soma() + frete()) { var i = troco.querySelector('input'); acusar(i, 'O valor é menor que o total.'); i.focus(); return; }
          enviar(false);
        }));
        pe.appendChild(avisoDemo());
      }
      arrumar(); entrar();
    }

    // tela 5: o pagamento de mentira. Sem campo de cartao: ninguem pode
    // digitar um numero de verdade aqui.
    function telaSimular() {
      var pix = ficha.modo === 'pix';
      tela('simular', pix ? 'Pague com Pix' : 'Pague com cartão', telaPagar);
      if (pix) {
        var q = new Image(); q.className = 'pix__codigo'; q.width = q.height = 260; q.alt = 'Código de demonstração, que não cobra nada'; q.src = 'assets/img/pix-demonstracao.svg';
        corpo.appendChild(q);
        corpo.appendChild(el('p', 'montar__ing', 'No site definitivo, aqui aparece o código da conta da pizzaria, e o pedido segue sozinho quando o Pix cai. Este código não cobra nada.'));
      } else {
        var c = el('div', 'cartao'); c.setAttribute('aria-hidden', 'true');
        c.appendChild(el('span', 'cartao__marca', 'Exemplo')); c.appendChild(el('span', 'cartao__num', '0000 0000 0000 0000'));
        corpo.appendChild(c);
        corpo.appendChild(el('p', 'montar__ing', 'No site definitivo, aqui abre a tela segura da empresa de pagamento, que recebe o cartão. A pizzaria nunca vê o número. Nesta demonstração não se digita cartão.'));
      }
      pe.appendChild(resumo());
      pe.appendChild(acao('Simular pagamento aprovado', function () { enviar(true); }));
      pe.appendChild(avisoDemo());
      entrar();
    }

    function enviar(pago) {
      // a casa pode ter tirado algo de venda enquanto a pessoa preenchia
      if (!linhas.length || linhas.some(problema) || !Loja.dados().aceitando) { telaPedido(); return; }
      var ent = ficha.tipo === 'entrega';
      if (ent && !bairroEscolhido()) { telaEntrega(); return; }
      var p = Loja.receber({
        tipo: ficha.tipo, nome: ficha.nome.trim(), fone: ficha.fone.trim(), obs: ficha.obs.trim(),
        end: ent ? { rua: ficha.rua.trim(), num: ficha.num.trim(), compl: ficha.compl.trim(), bairro: ficha.bairro } : null,
        linhas: linhas.map(function (l) { return { k: l.item.k, n: l.n, nome: nomeDa(l), det: detalhe(l), secao: l.item.secao, preco: unidade(l), meia: l.meia ? l.meia.k : null }; }),
        sub: soma(), frete: frete(), total: soma() + frete(),
        pag: { modo: ficha.modo, pago: pago, troco: ficha.modo === 'dinheiro' ? ficha.troco.trim() : '' }
      });
      meu = p.id; linhas = []; ficha.obs = ''; anotar(); atualizar();
      aviso.textContent = 'Pedido ' + p.num + ' feito.';
      telaAcompanhar();
    }

    // tela 6: onde o pedido esta. Muda sozinha quando a casa mexe no painel.
    function telaAcompanhar() {
      var p = Loja.pedido(meu);
      if (!p) { meu = null; atualizar(); telaPedido(); return; }
      tela('acompanhar', 'Pedido ' + p.num);
      var de = itens.find(function (i) { return i.k === p.linhas[0].k; }), me = p.linhas[0].meia && itens.find(function (i) { return i.k === p.linhas[0].meia; });
      if (de) { var f = retrato(de, me, 420); f.classList.add('retrato--grande'); corpo.appendChild(f); }
      corpo.appendChild(el('p', 'anda__agora')).setAttribute('role', 'status');
      corpo.appendChild(el('ol', 'anda'));
      var ul = el('ul', 'recibo');
      p.linhas.forEach(function (l) {
        var li = el('li'); li.appendChild(el('span', '', l.n + '× ' + l.nome + (l.det ? ' (' + l.det.toLowerCase() + ')' : ''))); li.appendChild(el('span', '', reais(l.preco * l.n))); ul.appendChild(li);
      });
      if (p.frete) { var lf = el('li'); lf.appendChild(el('span', '', 'Entrega em ' + p.end.bairro)); lf.appendChild(el('span', '', reais(p.frete))); ul.appendChild(lf); }
      var lt = el('li', 'recibo__total'); lt.appendChild(el('span', '', p.pag.pago ? 'Total, pago na simulação' : 'Total, para pagar ' + (p.tipo === 'entrega' ? 'na entrega' : 'na retirada'))); lt.appendChild(el('span', '', reais(p.total))); ul.appendChild(lt);
      corpo.appendChild(ul);
      situar(p); entrar();
    }
    function hora(ts) { return new Date(ts).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' }); }
    function situar(p) {
      var frase = corpo.querySelector('.anda__agora'), ol = corpo.querySelector('.anda'), antes = ol.dataset.estado;
      if (antes === p.estado) { return; }
      ol.dataset.estado = p.estado;
      frase.textContent = {
        novo: 'A cozinha recebeu o seu pedido.', preparo: 'Já está no forno.',
        pronto: p.tipo === 'retirada' ? 'Pronto. Pode vir buscar.' : 'Pronto. Saindo daqui a pouco.',
        saiu: 'Está a caminho.', fim: p.tipo === 'retirada' ? 'Retirado. Bom apetite!' : 'Entregue. Bom apetite!',
        cancelado: 'A casa cancelou este pedido. Ligue (11) 2452-8022 para saber o motivo.'
      }[p.estado];
      ol.textContent = ''; ol.hidden = p.estado === 'cancelado';
      var s = Loja.passos(p), ja = s.indexOf(p.estado);
      s.forEach(function (e, i) {
        var li = el('li', 'anda__passo' + (i < ja ? ' feito' : i === ja ? ' agora' : ''));
        if (i === ja) { li.setAttribute('aria-current', 'step'); }
        li.appendChild(el('b', '', Loja.dito(e, p.tipo)));
        if (i <= ja && p.horas[e]) { li.appendChild(el('time', '', hora(p.horas[e]))); }
        ol.appendChild(li);
      });
      pe.textContent = '';
      var acabou = p.estado === 'fim' || p.estado === 'cancelado';
      if (acabou) { pe.appendChild(acao('Fazer outro pedido', function () { meu = null; atualizar(); sair(); })); }
      var b = el('button', 'botao botao--contorno balcao__acao', 'Ver como a casa recebe');
      b.addEventListener('click', function () { naHistoria = false; sair(true); location.hash = 'painel'; });
      pe.appendChild(b); pe.appendChild(avisoDemo());
      if (antes && anima) {
        gsap.from(frase, { y: 24, opacity: 0, duration: .8, ease: 'expo.out' });
        var foto = corpo.querySelector('.retrato--grande');
        if (foto) { gsap.fromTo(foto, { rotation: -90 }, { rotation: 0, duration: 1.4, ease: 'expo.out', clearProps: 'transform' }); }
      }
    }

    /* ---- o que a casa mudou aparece aqui na hora ---- */
    function vender() {
      itens.forEach(function (it) {
        var p = Loja.preco(it), fora = Loja.fora(it), marca = [p.cheio, p.vale, fora].join();
        it.preco = p.vale; it.fora = fora;
        if (it.marca === marca || (!it.marca && !fora && p.vale === it.base)) { it.marca = marca; return; }
        it.marca = marca;
        it.etiqueta.textContent = '';
        if (fora) { it.etiqueta.textContent = 'Esgotado'; }
        else {
          if (p.vale < p.cheio) { var s = el('s', '', reais(p.cheio)); s.setAttribute('aria-label', 'de ' + reais(p.cheio) + ' por'); it.etiqueta.appendChild(s); }
          it.etiqueta.appendChild(document.createTextNode(reais(p.vale)));
        }
        it.li.classList.toggle('esgotado', fora);
        if (it.mais) { it.mais.disabled = fora; }
        var sab = sabores.find(function (x) { return x.li === it.li; });
        if (sab) { sab.preco = reais(p.vale); sab.fora = fora; }
      });
      bordas.forEach(function (b) { b.preco = b.it.preco; });
      fornoPreco();
      var sem = Loja.dados().semana;
      document.querySelectorAll('.carimbo[data-dia]').forEach(function (c) {
        var v = sem[c.dataset.dia], e = c.querySelector('.carimbo__preco'), elo = c.querySelector('.carimbo__link');
        if (typeof v === 'number') {
          if (!e) { e = el('p', 'carimbo__preco'); c.querySelector('.carimbo__titulo').after(e); }
          e.textContent = reais(v); elo.textContent = 'Ligar para pedir';
        } else if (e) { e.remove(); elo.textContent = 'Consultar preço'; }
      });
      atualizar();
      if (!aberto) { return; }
      if (balcao.dataset.tela === 'acompanhar') { var p = Loja.pedido(meu); if (p) { situar(p); } }
      else if (balcao.dataset.tela === 'carrinho' && linhas.length) { var alto = corpo.scrollTop; calado = true; telaPedido(); calado = false; corpo.scrollTop = alto; }
    }

    /* ---- recarregar a pagina nao perde o carrinho ---- */
    function lembrar() {
      try {
        localStorage.setItem('pizzamia.carrinho', JSON.stringify({ meu: meu, linhas: linhas.map(function (l) {
          return { k: l.item.k, n: l.n, meia: l.meia ? l.meia.k : null, borda: l.borda ? l.borda.nome : null, sabores: l.sabores || null };
        }) }));
      } catch (erro) {}
    }
    function recordar() {
      try {
        var g = JSON.parse(localStorage.getItem('pizzamia.carrinho')) || {}, acha = function (k) { return itens.find(function (i) { return i.k === k; }); };
        meu = g.meu || null;
        (g.linhas || []).forEach(function (l) {
          var it = acha(l.k); if (!it || !(l.n > 0)) { return; }
          linhas.push({ item: it, n: l.n, meia: l.meia ? acha(l.meia) : null, borda: bordas.find(function (b) { return b.nome === l.borda; }) || null, sabores: l.sabores || undefined });
        });
      } catch (erro) {}
    }

    /* ---- o `+` de cada item ---- */
    itens.forEach(function (it) {
      if (it.secao === 'bordas') { return; }
      var b = el('button', 'mais'); b.innerHTML = cruz();
      b.setAttribute('aria-label', 'Pôr no carrinho: ' + it.nome);
      it.conta = el('span', 'mais__conta'); it.conta.hidden = true; it.conta.setAttribute('aria-hidden', 'true'); b.appendChild(it.conta);
      b.addEventListener('click', function (e) { e.stopPropagation(); telaMontar(it); });
      it.li.classList.add('com-mais'); it.li.appendChild(b); it.mais = b;
    });
    var cardBordas = cardapio.querySelector('.secao-card[data-secao="bordas"]');
    if (cardBordas && !cardBordas.querySelector('.secao-card__nota')) {
      cardBordas.insertBefore(el('p', 'secao-card__nota', 'A borda se escolhe na hora de pedir a pizza.'), cardBordas.querySelector('.ticket__lista'));
    }
    var fala = document.getElementById('livroFala');
    if (fala) { fala.appendChild(document.createTextNode(' Toque no + para montar o seu pedido.')); }

    var fornoPedir = document.getElementById('fornoPedir');
    if (fornoPedir) {
      fornoPedir.addEventListener('click', function () {
        var b = document.querySelector('.esteira__sabor[aria-pressed="true"]'), s = b && sabores[+b.dataset.i];
        var it = s && itens.find(function (i) { return i.li === s.li; });
        if (it) { telaMontar(it); }
      });
    }
    pilula.addEventListener('click', telaPedido);
    recordar(); vender(); atualizar();
    Loja.aoMudar(vender);

    /* ---- o painel da casa, em #painel ----
       So desce quando alguem abre: quem veio pedir pizza nao paga por ele. */
    var painel = null;
    function chamar(volte) {
      if (window.PainelDaCasa) { window.PainelDaCasa.abrir(painel, { itens: itens, anima: anima, fechar: function () {
        try { history.replaceState(null, '', location.href.split('#')[0]); } catch (erro) { location.hash = ''; }
        rota();
      } }); return; }
      if (!volte) { return; }
      var css = el('link'); css.rel = 'stylesheet'; css.href = 'assets/css/painel.css'; document.head.appendChild(css);
      var js = el('script'); js.src = 'assets/js/painel.js';
      css.onload = js.onload = function () { if (css.sheet && window.PainelDaCasa && location.hash === '#painel') { chamar(); } };
      js.onerror = css.onerror = function () { painel.textContent = 'O painel não carregou. Confira a internet e recarregue a página.'; };
      document.body.appendChild(js);
    }
    // o site atras do painel sai do Tab e do leitor de tela
    function atras(sai) { Array.prototype.forEach.call(document.body.children, function (x) { if (x !== painel) { x.inert = sai; } }); }
    function rota() {
      var quer = location.hash === '#painel';
      if (quer === raiz.classList.contains('no-painel')) { return; }
      if (quer) {
        if (aberto) { naHistoria = false; sair(true); }
        if (!painel) { painel = el('div', 'casa'); painel.id = 'painelCasa'; painel.setAttribute('data-lenis-prevent', ''); document.body.appendChild(painel); }
        painel.hidden = false; atras(true); raiz.classList.add('no-painel'); travarFundo(true); chamar(true);
      } else {
        raiz.classList.remove('no-painel'); atras(false); painel.hidden = true; travarFundo(false);
        if (window.PainelDaCasa) { window.PainelDaCasa.fechar(); }
      }
    }
    window.addEventListener('hashchange', rota);
    setTimeout(rota, 0);   // depois que o Lenis existir
  })();

  /* -------------------------------------------------------
     Sem animação? Liga o scroll do navegador nas âncoras e sai.
     ------------------------------------------------------- */
  if (!anima) {
    window.addEventListener('scroll', function () { marcarTopo(window.scrollY); }, { passive: true });
    if (nav) {
      nav.addEventListener('click', function (e) { if (e.target.tagName === 'A') { fecharMenu(); } });
    }
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  /* =======================================================
     6. Lenis + GSAP + ScrollTrigger — o encaixe

     Lenis é o dono do scroll; ele avisa o ScrollTrigger a cada
     quadro. O ticker do GSAP conduz o Lenis, então os dois
     andam no mesmo relógio e não brigam por quadro.
     ======================================================= */
  lenis = new Lenis({
    duration: 1.05,
    easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
    smoothWheel: true,
    syncTouch: true,       // o pin também vale no celular
    touchMultiplier: 1.4,
    gestureOrientation: 'vertical'
  });

  lenis.on('scroll', ScrollTrigger.update);
  lenis.on('scroll', function (e) { marcarTopo(e.scroll); });

  gsap.ticker.add(function (tempo) { lenis.raf(tempo * 1000); });
  gsap.ticker.lagSmoothing(0);

  ScrollTrigger.scrollerProxy(document.documentElement, {
    scrollTop: function (valor) {
      if (arguments.length) { lenis.scrollTo(valor, { immediate: true }); }
      return lenis.animatedScroll;
    }
  });

  // âncoras passam pelo Lenis, nunca pelo scroll nativo
  document.querySelectorAll('a[href^="#"]').forEach(function (elo) {
    elo.addEventListener('click', function (e) {
      var alvo = document.querySelector(elo.getAttribute('href'));
      if (!alvo) { return; }
      e.preventDefault();
      fecharMenu();
      // as quatro acoes moram dentro do palco preso: o lugar delas nao e uma
      // altura na pagina, e um ponto da linha do tempo
      if (alvo.id === 'acoes') { irNoPalco(.5); return; }
      lenis.scrollTo(alvo, { offset: 0, duration: 1.4 });
    });
  });

  /* =======================================================
     7. Quebra o texto em letras, mantendo as palavras inteiras
     ======================================================= */
  function quebrarEmLetras(el) {
    var texto = el.textContent.trim();
    var letras = [];
    el.textContent = '';
    el.setAttribute('aria-hidden', 'true');

    texto.split(' ').forEach(function (palavra, i, todas) {
      var spanPalavra = document.createElement('span');
      spanPalavra.className = 'palavra';
      palavra.split('').forEach(function (caractere) {
        var spanLetra = document.createElement('span');
        spanLetra.className = 'letra';
        spanLetra.textContent = caractere;
        spanPalavra.appendChild(spanLetra);
        letras.push(spanLetra);
      });
      el.appendChild(spanPalavra);
      if (i < todas.length - 1) {
        // espaco de verdade, nao um bloco: como bloco ele abria a segunda
        // linha do titulo e a deixava recuada
        el.appendChild(document.createTextNode(' '));
      }
    });
    return letras;
  }

  var divididos = {};
  document.querySelectorAll('[data-split]').forEach(function (el, i) {
    el.dataset.splitId = 's' + i;
    divididos[el.dataset.splitId] = quebrarEmLetras(el);
  });
  function letrasDe(el) { return divididos[el.dataset.splitId] || []; }

  /* =======================================================
     8. O palco: a pizza em quadros, o sabor e a rolagem

     A pizza e uma sequencia de imagens feita no Blender (assets/img/seq).
     O quadro na tela e funcao do progresso do scroll e de mais nada: por
     isso descer avanca, subir volta, e parar para.
     ======================================================= */
  var palco = document.getElementById('hero');
  var cena = document.getElementById('palcoCena');
  var tela = document.getElementById('produtoTela');
  var parado = document.getElementById('produtoParado');
  var tctx = tela.getContext('2d');
  var estado = { p: 0 };
  var saborVivo = 'calabresa';

  var SABORES = {
    calabresa:  { quadros: 60, '--mundo': '#d0121f', '--mundo-2': '#8d0713', '--palavra': '#ffc420', '--sobre': '#fff6e3' },
    marguerita: { quadros: 44, '--mundo': '#12603a', '--mundo-2': '#0a3a22', '--palavra': '#ffe9b8', '--sobre': '#fff6e3' },
    portuguesa: { quadros: 44, '--mundo': '#ffb400', '--mundo-2': '#c98100', '--palavra': '#b40a1a', '--sobre': '#3b060c' },
    sensacao:   { quadros: 44, '--mundo': '#4d1b10', '--mundo-2': '#2c0d07', '--palavra': '#ff8296', '--sobre': '#fff0e6' }
  };
  // no telefone vai metade dos quadros, e da pasta leve; em rede fraca, um a
  // cada quatro
  var rede = navigator.connection || {};
  var passo = window.innerWidth < 700 ? (rede.saveData || /2g|3g/.test(rede.effectiveType || '') ? 4 : 2) : 1;
  var SEQ = 'assets/img/' + (passo > 1 ? 'm/' : '') + 'seq/';

  function endereco(k, i) {
    var u = SEQ + k + '/' + String(i).padStart(2, '0') + '.webp';
    return u;
  }
  function pedir(k, i) {
    var S = SABORES[k];
    S.im = S.im || [];
    if (S.im[i]) { return S.im[i].feito; }
    var im = new Image(), u = endereco(k, i);
    S.im[i] = im;
    im.feito = new Promise(function (ok) {
      im.onload = function () { im.pronto = true; ok(); if (k === saborVivo) { desenhar(); } };
      im.onerror = ok;
      if (u) { im.src = u; } else { ok(); }
    });
    return im.feito;
  }
  // do grosso para o fino: com um quadro a cada oito a rotacao ja existe
  function pedirTodos(k) {
    var S = SABORES[k], fila = [];
    if (S.pedido) { return; }
    S.pedido = true;
    [8, 4, 2, 1].forEach(function (d) {
      for (var i = 0; i < S.quadros; i += d) { if (i % passo === 0 && fila.indexOf(i) < 0) { fila.push(i); } }
    });
    fila.push(S.quadros - 1);
    (function proximo() {
      var lote = fila.splice(0, 6);
      if (lote.length) { Promise.all(lote.map(function (i) { return pedir(k, i); })).then(proximo); }
    })();
  }
  function quadroDe(k) { return Math.round(estado.p * (SABORES[k].quadros - 1)); }

  var ultimo = null;
  function desenhar() {
    var S = SABORES[saborVivo], q = quadroDe(saborVivo), melhor = null;
    for (var d = 0; d < S.quadros && !melhor; d++) {
      [q - d, q + d].forEach(function (i) { if (!melhor && S.im && S.im[i] && S.im[i].pronto) { melhor = S.im[i]; } });
    }
    if (!melhor || melhor === ultimo) { return; }
    ultimo = melhor;
    tctx.clearRect(0, 0, tela.width, tela.height);
    tctx.drawImage(melhor, 0, 0, tela.width, tela.height);
    if (parado) { parado.style.visibility = 'hidden'; }
  }

  /* A pizza que a abertura monta (#feitura) e plana e nitida; a do 3D e a
     mesma, com a mesma receita. Parado no alto fica a plana; nos primeiros
     passos da rolagem a 3D toma o lugar, com as duas girando juntas. Sai do
     progresso e de mais nada, como o resto do palco. */
  var feitura = document.getElementById('feitura');
  var plana = false, montada = false;
  function cruzar() {
    var p = plana ? estado.p : 1;
    tela.style.opacity = parado.style.opacity = Math.min(1, p / .012);
    feitura.style.opacity = 1 - Math.max(0, Math.min(1, (p - .012) / .028));
    if (plana && p > 0 && p < .06) { gsap.set(feitura, { rotation: -giroEm(p) }); }
  }
  // o giro da pizza em 3D, igual ao de ferramentas/pizza_blender.py: mexeu
  // la, mexa aqui, senao as duas se desencontram e a troca vira fantasma
  function giroEm(p) { var x = Math.min(1, p / .58); return 464 * x * x * (3 - 2 * x); }
  function quadro() { desenhar(); cruzar(); }

  pedir('calabresa', 0);
  window.addEventListener('load', function () { pedirTodos('calabresa'); });

  /* ---- a troca de sabor repinta o mundo ---- */
  var trocando = null;
  function trocar(k) {
    if (k === palco.dataset.sabor) { return; }
    var S = SABORES[k], sai = cena.querySelector('.soltos[data-so="' + palco.dataset.sabor + '"]');
    var entra = cena.querySelector('.soltos[data-so="' + k + '"]');
    palco.dataset.sabor = k;
    cena.querySelectorAll('[data-trocar]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.trocar === k));
    });
    if (trocando) { trocando.progress(1); }
    trocando = gsap.timeline()
      .to(document.documentElement, {
        '--mundo': S['--mundo'], '--mundo-2': S['--mundo-2'], '--palavra': S['--palavra'], '--sobre': S['--sobre'],
        duration: 1, ease: 'power3.inOut'
      }, 0)
      .to([tela, feitura], { rotation: 120, scale: .72, duration: .6, ease: 'power3.in' }, 0)
      .to(sai, { yPercent: -40, opacity: 0, duration: .6, ease: 'power3.in' }, 0)
      .add(function () {
        sai.hidden = true; entra.hidden = false;
        pedir(k, quadroDe(k)).then(function () {
          if (palco.dataset.sabor !== k) { return; }
          saborVivo = k; ultimo = null; plana = k === 'calabresa' && montada; quadro(); pedirTodos(k);
        });
      }, .6)
      .fromTo([tela, feitura], { rotation: -120, scale: .72 }, { rotation: 0, scale: 1, duration: 1.1, ease: 'expo.out', immediateRender: false }, .62)
      .fromTo(entra, { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1.1, ease: 'expo.out', immediateRender: false }, .62);
  }
  cena.querySelectorAll('[data-trocar]').forEach(function (b) {
    b.addEventListener('click', function () { trocar(b.dataset.trocar); });
    // quem chega perto ja paga o primeiro quadro
    b.addEventListener('pointerenter', function () { pedir(b.dataset.trocar, quadroDe(b.dataset.trocar)); });
  });

  /* ---- a rolagem ----
     Dez unidades de tempo ao longo do palco:
       0–3,5   a palavra sobe, a pizza vai para o lado
       2,6–5   as quatro acoes entram e ficam
       6–7,5   elas saem, a pizza volta ao meio e sobe o MIA
       6,6–9,4 a fatia sai puxando queijo                       */
  var estreito = window.matchMedia('(max-width: 820px)');
  var acoes = cena.querySelectorAll('.acao');
  var rolagem = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: palco, start: 'top top', end: 'bottom bottom', scrub: .6, invalidateOnRefresh: true,
      onUpdate: function (s) {
        palco.classList.toggle('saiu', s.progress > .12);
        palco.classList.toggle('no-meio', s.progress > .3 && s.progress < .66);
      }
    }
  });
  function alturas(n) { return function () { return window.innerHeight * n; }; }

  gsap.set('.palavrao--2', { y: alturas(1.15) });
  gsap.set(acoes, { x: 90, opacity: 0 });
  rolagem
    .to(estado, { p: .56, duration: 6.4, onUpdate: quadro }, 0)
    .to(estado, { p: 1, duration: 2.8, onUpdate: quadro }, 6.6)
    .to('.palavrao--1', { y: alturas(-1.05), duration: 3.4 }, 0)
    .to('.palco__texto', { y: alturas(-.35), opacity: 0, duration: 1.4 }, .15)
    .to('.troca', { y: alturas(-.25), opacity: 0, duration: 1.2 }, .15)
    .to('#produto', {
      x: function () { return estreito.matches ? 0 : window.innerWidth * -.26; },
      y: function () { return window.innerHeight * (estreito.matches ? -.17 : -.12); },
      scale: function () { return estreito.matches ? .82 : .98; }, duration: 3
    }, .5)
    .to(acoes, { x: 0, opacity: 1, duration: 1, stagger: .35 }, 2.5)
    .to(acoes, { x: -70, opacity: 0, duration: .8, stagger: .12 }, 6)
    .to('#produto', { x: 0, y: function () { return window.innerHeight * (estreito.matches ? .12 : -.04); },
      scale: function () { return estreito.matches ? 1.12 : 1.14; }, duration: 1.8 }, 6)
    .to('.palavrao--2', { y: 0, duration: 2 }, 6)
    .to({}, { duration: .6 }, 9.4);
  // cada ingrediente sobe na sua velocidade: quem esta perto passa rapido
  [1, 1.15, .8, .6, 2.1, 1.7].forEach(function (v, i) {
    rolagem.to('.solto--' + (i + 1), { y: alturas(-v), rotation: (i % 2 ? -1 : 1) * 130, duration: 3.6 }, 0);
  });

  function irNoPalco(p) {
    var r = palco.getBoundingClientRect();
    lenis.scrollTo(r.top + window.scrollY + (palco.offsetHeight - window.innerHeight) * p, { duration: 1.4 });
  }
  // no teclado, o foco leva a pagina ate o ponto em que aquilo esta visivel
  palco.addEventListener('focusin', function (e) {
    if (!e.target.matches(':focus-visible')) { return; }
    var p = rolagem.scrollTrigger.progress;
    if (e.target.closest('.acoes')) { if (p < .42 || p > .58) { irNoPalco(.5); } }
    else if (p > .1) { irNoPalco(0); }
  });

  // o botao fixo de ligar so entra depois do palco, que ja tem o seu
  gsap.set('.ligar-fixo', { autoAlpha: 0, y: 30 });
  ScrollTrigger.create({
    trigger: palco, start: 'bottom 60%', end: 'max',
    onToggle: function (st) {
      gsap.to('.ligar-fixo', { autoAlpha: st.isActive ? 1 : 0, y: st.isActive ? 0 : 30, duration: .7, ease: 'expo.out', overwrite: true });
    }
  });

  // sobre o cardapio ele encolhe para so o telefone: aberto, tapava precos
  ScrollTrigger.create({ trigger: '#cardapio', start: 'top 80%', end: 'bottom 90%', toggleClass: { targets: '.ligar-fixo', className: 'curto' } });

  /* ---- o ponteiro inclina a pizza e empurra os ingredientes ---- */
  if (window.matchMedia('(hover:hover)').matches) {
    gsap.set('.produto__inclina', { transformPerspective: 1300 });
    var rx = gsap.quickTo('.produto__inclina', 'rotationX', { duration: .9, ease: 'power3.out' });
    var ry = gsap.quickTo('.produto__inclina', 'rotationY', { duration: .9, ease: 'power3.out' });
    var sx = gsap.quickTo('.soltos', 'x', { duration: 1.2, ease: 'power3.out' });
    palco.addEventListener('pointermove', function (e) {
      var mx = e.clientX / window.innerWidth * 2 - 1, my = e.clientY / window.innerHeight * 2 - 1;
      ry(mx * 9); rx(my * -7); sx(mx * -26);
    });
  }

  /* =======================================================
     9. Abertura: a pizza e feita na frente de quem chega

     O balcao e amarelo e a palavra esta escrita em molho. A bola de massa
     cai e abre, o molho entra, transborda da borda e toma a tela: a cor do
     palco E esse molho, e a palavra vira amarela por onde ele passa. O
     queijo derrete, a calabresa cai, e a pizza pronta fica: ela e a mesma
     do 3D, que a substitui quando a rolagem comeca (cruzar, na §8).

     Nada aqui sai de cena para o site entrar: tudo que se ve fica.
     ======================================================= */
  var logoTopo = document.querySelector('.marca__logo');
  var abre = document.getElementById('abre');
  var fctx = feitura.getContext('2d');
  var amarela = cena.querySelector('.palavrao--1');
  var poca = document.querySelectorAll('#abrePoca path');
  // tudo de 0 a 1; quem move e a linha do tempo, quem desenha e pintarFeitura
  var feito = { bola: 0, abre: 0, torto: 1, dedos: 0, po: 0, pe: 0, giro: 0, molho: 0, queijo: 0, pecas: 0, poca: 0 };
  var ing = {};

  // contorno mole: raios em volta de um centro, ligados por curvas
  function mole(raios, cx, cy) {
    var n = raios.length, d = '', p = raios.map(function (r, i) {
      var a = i / n * Math.PI * 2;
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    });
    function f(v) { return v.toFixed(1); }
    for (var i = 0; i < n; i++) {
      var a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n], e = p[(i + 2) % n];
      if (!i) { d = 'M' + f(b[0]) + ' ' + f(b[1]); }
      d += 'C' + f(b[0] + (c[0] - a[0]) / 6) + ' ' + f(b[1] + (c[1] - a[1]) / 6) + ' ' +
        f(c[0] - (e[0] - b[0]) / 6) + ' ' + f(c[1] - (e[1] - b[1]) / 6) + ' ' + f(c[0]) + ' ' + f(c[1]);
    }
    return d + 'Z';
  }
  // o molho nao anda por igual: a beirada ondula, sem virar estrela
  function onda(raio, quanto) {
    var r = [];
    for (var i = 0; i < 36; i++) {
      var a = i / 36 * Math.PI * 2;
      r.push(raio * (1 + quanto * (.09 * Math.sin(3 * a + 1) + .06 * Math.sin(5 * a + 2.4) + .045 * Math.sin(8 * a + .6))));
    }
    return r;
  }
  // os pingos que saltam na frente da poca: [angulo, distancia, tamanho]
  var PINGOS = [[.35, 1.3, .05], [1.25, 1.24, .03], [2.5, 1.34, .045], [3.3, 1.22, .06], [3.75, 1.4, .025], [4.5, 1.26, .04], [5.5, 1.32, .055], [5.9, 1.2, .025]];
  function pingos(raio, cx, cy, folga) {
    return PINGOS.map(function (p) {
      var r = raio * p[2] + folga, x = cx + Math.cos(p[0]) * raio * p[1], y = cy + Math.sin(p[0]) * raio * p[1];
      return 'M' + (x - r).toFixed(1) + ' ' + y.toFixed(1) + 'a' + r.toFixed(1) + ' ' + r.toFixed(1) + ' 0 1 0 ' + (2 * r).toFixed(1) + ' 0a' +
        r.toFixed(1) + ' ' + r.toFixed(1) + ' 0 1 0 ' + (-2 * r).toFixed(1) + ' 0Z';
    }).join('');
  }

  /* A massa no balcao. Deitada, ela e vista de lado: o disco achata para
     .36 da altura e ganha corpo com fatias empilhadas, da base escura ao topo
     claro. `abre` e o raio, `torto` a beirada irregular de quem ainda esta
     sendo aberta, `dedos` a marca do ultimo aperto, `pe` o quanto ja levantou. */
  var DEITADA = .37;
  function pintarMassa(g, L) {
    var R = L / 2, angulo = DEITADA + (Math.PI / 2 - DEITADA) * feito.pe;
    var visto = Math.sin(angulo), lado = Math.cos(angulo) / Math.cos(DEITADA);
    var chao = R + L * .17 * (1 - feito.pe) - L * .05 * Math.sin(Math.PI * feito.pe);
    var raio = L * (.17 + .33 * feito.abre), gordo = Math.pow(1 - feito.abre, 1.4);
    var alto = L * (.02 + .15 * gordo) * lado, aperto = Math.min(1, feito.abre / .3), i, h, k, a, x, y;

    // sombra no balcao, que some quando ela levanta
    if (feito.pe < 1) {
      // a tela acaba em R: sombra maior que isso apareceria cortada
      k = Math.min(R, raio * (feito.abre > 0 ? 1.16 : .4 + .5 * feito.bola));
      g.save();
      g.globalAlpha = (1 - feito.pe) * feito.bola;
      g.translate(R, chao + L * .03); g.scale(1, visto);
      var s = g.createRadialGradient(0, 0, k * .5, 0, 0, k);
      s.addColorStop(0, 'rgba(90,40,0,.5)'); s.addColorStop(1, 'rgba(90,40,0,0)');
      g.fillStyle = s; g.fillRect(-k, -k, k * 2, k * 2);
      g.restore();
    }

    if (feito.abre > 0) {
      var raios = [];
      for (i = 0; i < 36; i++) {
        a = i / 36 * Math.PI * 2;
        raios.push(raio * (1 + feito.torto * aperto * (.055 * Math.sin(2 * a + .8) + .05 * Math.sin(3 * a + feito.abre * 5) + .03 * Math.sin(5 * a + 1.7))));
      }
      var beira = new Path2D(mole(raios, 0, 0)), n = Math.max(2, Math.ceil(alto / 3));
      g.save();
      g.globalAlpha = Math.min(1, aperto * 1.5);
      function assentar3d(h) {
        // a massa gorda e uma cupula; aberta, um disco de lado reto
        k = (1 - gordo * (1 - Math.sqrt(1 - .82 * h * h))) * .975;
        g.translate(R, chao - alto * h); g.scale(k, k * visto); g.rotate(feito.giro * Math.PI / 180);
      }
      if (lado > .01) {
        for (i = 0; i <= n; i++) {
          h = i / n;
          g.save(); assentar3d(h);
          g.fillStyle = 'rgb(' + Math.round(186 + 58 * h) + ',' + Math.round(142 + 78 * h) + ',' + Math.round(88 + 92 * h) + ')';
          g.fill(beira); g.restore();
        }
      }
      // o topo: a borda so aparece quando a massa ja esta aberta
      g.save(); assentar3d(1); g.scale(1 / .975, 1 / .975);
      if (feito.torto > .002) { g.clip(beira); }
      g.globalAlpha *= Math.min(1, Math.max(0, (feito.abre - .4) / .45));
      a = raio * 1.02 + raio * .06 * feito.torto;
      if (feito.torto <= .002) { a = raio; }
      g.rotate(42 * Math.PI / 180);
      g.drawImage(ing.crua, -a, -a, a * 2, a * 2);
      g.restore();
      // luz no alto da massa gorda, e as marcas de quem esta apertando
      if (feito.pe < 1) {
        g.save(); assentar3d(1); g.clip(beira);
        k = g.createRadialGradient(-raio * .2, -raio * .35, 0, 0, 0, raio);
        k.addColorStop(0, 'rgba(255,252,240,' + (.15 + .5 * gordo) * (1 - feito.pe) + ')'); k.addColorStop(1, 'rgba(255,236,205,0)');
        g.fillStyle = k; g.fillRect(-raio * 1.2, -raio * 1.2, raio * 2.4, raio * 2.4);
        for (i = 0; i < 8 && feito.dedos > .01; i++) {
          a = i * .785 + feito.abre * 4; x = Math.cos(a) * raio * .58; y = Math.sin(a) * raio * .58; h = raio * .2;
          k = g.createRadialGradient(x, y, 0, x, y, h);
          k.addColorStop(0, 'rgba(120,72,24,' + .5 * feito.dedos + ')'); k.addColorStop(.7, 'rgba(120,72,24,' + .2 * feito.dedos + ')'); k.addColorStop(1, 'rgba(120,72,24,0)');
          g.fillStyle = k; g.fillRect(x - h, y - h, h * 2, h * 2);
        }
        g.restore();
      }
      g.restore();
    }

    // a bola: cai inteira, achata no primeiro aperto e vira o corpo acima
    if (feito.bola > 0 && aperto < 1) {
      g.save();
      g.globalAlpha = 1 - Math.max(0, (aperto - .55) / .45);
      x = L * .33 * (1 + .42 * aperto); y = L * .33 * (1 - .38 * aperto);
      g.drawImage(ing.pecas, 224, 0, 224, 224, R - x / 2, chao + L * .055 - y, x, y);
      g.restore();
    }

    // a farinha que sobe quando a bola bate
    if (feito.po > 0 && feito.po < 1) {
      g.save(); g.fillStyle = '#fffaf0';
      for (i = 0; i < 34; i++) {
        a = i * 2.39996; h = .35 + (i * 37 % 65) / 100; k = .34 + .66 * feito.po;
        x = R + Math.cos(a) * L * .47 * (.5 + h / 2) * k;
        y = chao + Math.sin(a) * L * .15 * (.5 + h / 2) * k - Math.sin(Math.PI * feito.po) * L * .13 * h;
        g.globalAlpha = .85 * (1 - feito.po);
        g.beginPath(); g.arc(x, y, L * (.003 + .007 * (i * 53 % 100) / 100) * (1 + feito.po), 0, 7); g.fill();
      }
      g.restore();
    }
  }

  function pintarFeitura() {
    var L = feitura.width, R = L / 2, g = fctx;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.clearRect(0, 0, L, L);
    if (!ing.pronto) { return; }
    // com o molho por cima inteiro, a massa crua ja nao se ve
    if (feito.molho < 1) { pintarMassa(g, L); }
    if (feito.molho <= 0) { return; }
    // 42 graus: a posicao em que a pizza esta no quadro 00 do 3D
    g.translate(R, R); g.rotate((42 + feito.giro) * Math.PI / 180); g.translate(-R, -R);
    // molho e queijo crescem do meio; no fim a borda ja assou junto
    [['molho', feito.molho], ['mussa', feito.queijo]].forEach(function (c) {
      if (!ing[c[0]] || c[1] <= 0) { return; }
      g.save();
      if (c[1] < 1) { g.clip(new Path2D(mole(onda(R * 1.25 * c[1], 1), R, R))); }
      g.drawImage(ing[c[0]], 0, 0, L, L);
      g.restore();
    });
    if (feito.pecas > 0 && ing.pizza) {
      PizzaMia.pintar(ing.camada.getContext('2d'), ing.pizza, feito.pecas);
      g.drawImage(ing.camada, 0, 0);
    }
  }

  var meio = null;
  function pintarPoca() {
    var k = feito.poca;
    if (!meio) {
      var c = cena.getBoundingClientRect(), t = feitura.getBoundingClientRect(), w = amarela.getBoundingClientRect();
      var x = t.left + t.width / 2 - c.left, y = t.top + t.height / 2 - c.top;
      meio = { x: x, y: y, dx: w.left - c.left, dy: w.top - c.top,
        // sai debaixo da pizza, e o ponto mais raso da onda (.8) ainda tem de
        // passar do canto mais longe
        perto: t.width * .36, longe: Math.hypot(Math.max(x, c.width - x), Math.max(y, c.height - y)) / .8 };
    }
    var raio = meio.perto + (meio.longe - meio.perto) * k, raios = onda(raio, 1), sobra = raio * .035;
    poca[1].setAttribute('d', mole(raios, meio.x, meio.y) + pingos(raio, meio.x, meio.y, 0));
    poca[0].setAttribute('d', mole(raios.map(function (r) { return r + sobra; }), meio.x, meio.y) + pingos(raio, meio.x, meio.y, sobra * .3));
    // a mesma beirada recorta a palavra amarela: ela aparece onde o molho chega
    var px = meio.x - meio.dx, py = meio.y - meio.dy;
    amarela.style.clipPath = "path('" + mole(raios, px, py) + pingos(raio, px, py, 0) + "')";
  }

  var pulou = false, comecou = false;
  // parada de proposito: quem a move e andar(), logo abaixo
  var abertura = gsap.timeline({ paused: true, defaults: { ease: 'expo.out' }, onComplete: assentar });
  // o fim de verdade: sobra so o palco
  function assentar() {
    abre.style.display = 'none';
    amarela.style.clipPath = '';
    plana = montada = !!ing.pronto;
    cruzar();
  }

  plana = true;
  cruzar();
  gsap.set(amarela, { clipPath: "path('M0 0Z')" });
  abertura
    .from('.palavrao--molho span', { yPercent: 130, rotation: 14, duration: 1, stagger: .06 }, 0)
    // a bola cai no balcao
    .to(feito, { bola: 1, duration: .7, ease: 'power3.in' }, .32)
    .from(feitura, { y: function () { return -window.innerHeight * .85; }, duration: .7, ease: 'power3.in' }, .32)
    .to(feito, { po: 1, duration: 1.2 }, 1.02)
    // tres apertos abrem a massa, com um quarto de volta entre um e outro
    .to(feito, { abre: .36, duration: .6, ease: 'power3.out' }, 1.02)
    .to(feito, { abre: .7, duration: .6, ease: 'power3.out' }, 1.56)
    .to(feito, { abre: 1, duration: .7, ease: 'power3.out' }, 2.1)
    .fromTo(feito, { giro: -270 }, { giro: -200, duration: .6, ease: 'power3.inOut' }, 1.3)
    .to(feito, { giro: -130, duration: .6, ease: 'power3.inOut' }, 1.9)
    .fromTo(feito, { dedos: 1 }, { dedos: 0, duration: .6, ease: 'power3.in', immediateRender: false }, 1.02)
    .fromTo(feito, { dedos: 1 }, { dedos: 0, duration: .6, ease: 'power3.in', immediateRender: false }, 1.63)
    .fromTo(feito, { dedos: 1 }, { dedos: 0, duration: .6, ease: 'power3.in', immediateRender: false }, 2.24)
    .to(feito, { torto: 0, duration: .9, ease: 'power3.inOut' }, 1.95)
    // aberta, ela se levanta e fica de frente
    .to(feito, { pe: 1, duration: .95, ease: 'power3.inOut' }, 2.7)
    .to(feito, { giro: 0, duration: 2.6, ease: 'power3.out' }, 2.75)
    .from('.produto__sombra', { scale: .3, opacity: 0, duration: 1, ease: 'power3.out' }, 3.1)
    .to(feito, { molho: 1, duration: 1, ease: 'power3.inOut' }, 3.2)
    // o molho passa da borda e vira o palco
    .to(feito, { poca: 1, duration: 2, ease: 'power3.inOut', onUpdate: pintarPoca }, 3.5)
    .to(feito, { queijo: 1, duration: 1, ease: 'power3.inOut' }, 3.9)
    .to(feito, { pecas: 1, duration: 1.3, ease: 'power3.out' }, 4.35)
    .from('.soltos[data-so="calabresa"]', { scale: .1, opacity: 0, transformOrigin: '50% 62%', duration: 1.4 }, 4.45)
    .from('.palco__texto > *', { y: 30, opacity: 0, duration: 1, stagger: .1 }, 4.85)
    .from('.troca__sabor', { y: 40, opacity: 0, duration: 1, stagger: .08 }, 4.95);
  abertura.eventCallback('onUpdate', pintarFeitura);
  cena.classList.add('pronta');

  /* O relogio da abertura e proprio. No do GSAP (lagSmoothing 0), um celular
     que engasga montando o cardapio "gastava" os 4 segundos parado e a
     abertura terminava sem ter sido vista. Aqui cada quadro anda no maximo
     1/12 s: engasgou, ela espera. Em .3 ela tambem espera a massa chegar. */
  function andar(tempo, delta) {
    if (!comecou || document.hidden) { return; }
    var t = abertura.time() + Math.min(delta / 1000, 1 / 12);
    if (!ing.pronto) { t = Math.min(t, .3); }
    abertura.time(t);
    if (t >= abertura.duration()) { gsap.ticker.remove(andar); }
  }
  gsap.ticker.add(andar);
  // comeca com a pagina assentada; numa rede lenta, nao espera por tudo
  function comecar() { comecou = true; }
  if (document.readyState === 'complete') { comecar(); }
  else { window.addEventListener('load', comecar); setTimeout(comecar, 1500); }

  // Se a pessoa rolar, clicar ou teclar antes do fim, a abertura termina na
  // hora — senao a chegada vira armadilha.
  function pularAbertura() {
    pulou = true;
    gsap.ticker.remove(andar);
    if (abertura.progress() < 1) { abertura.progress(1); }
  }
  ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (evt) {
    // o toque de quem ainda espera a pagina abrir nao conta: nao ha o que pular
    window.addEventListener(evt, function () { if (abertura.time() > .3) { pularAbertura(); } }, { passive: true });
  });
  // Chegando fora do topo (F5 no meio, /#cardapio) a abertura nao tem
  // sentido. Repete no load: o navegador as vezes so restaura o scroll ali.
  function conferirEntrada() {
    if (window.scrollY > 40 || location.hash) { pularAbertura(); }
  }
  conferirEntrada();
  window.addEventListener('load', conferirEntrada);
  // Um resize move o centro de onde o molho sai: mede de novo e segue. Nao
  // pular aqui: no celular a barra do navegador dispara resize na chegada, e a
  // abertura sumia inteira.
  window.addEventListener('resize', function () { meio = null; });

  if (!pulou) {
    var desiste = setTimeout(pularAbertura, 6000);
    Promise.all(['base-crua', 'base-molho', 'base-mussa', 'pecas-abertura'].map(function (n) {
      return PizzaMia.imagem(n + '.webp');
    })).then(function (r) {
      clearTimeout(desiste);
      if (pulou) { return; }
      ing = { crua: r[0], molho: r[1], mussa: r[2], pecas: r[3], pronto: true };
      // a mesma receita que virou textura no Blender: por isso as rodelas
      // caem exatamente onde estao na pizza em 3D
      ing.pizza = PizzaMia.montar('Calabresa II', 'calabresa coberta com mussarela');
      ing.camada = document.createElement('canvas');
      ing.camada.width = ing.camada.height = feitura.width;
      ing.pizza.folha = r[3];
      ing.pizza.fundo = document.createElement('canvas');
      ing.pizza.fundo.width = ing.pizza.fundo.height = 1;
    }).catch(pularAbertura);
  }

  /* =======================================================
     10. Letreiro em movimento contínuo
     ======================================================= */
  var trilho = document.getElementById('marqueeTrilho');
  if (trilho) {
    var grupo = trilho.querySelector('.marquee__grupo');
    while (trilho.offsetWidth < window.innerWidth * 2) {
      trilho.appendChild(grupo.cloneNode(true));
    }
    var umGrupo = grupo.offsetWidth;
    gsap.to(trilho, { x: -umGrupo, duration: umGrupo / 90, ease: 'none', repeat: -1 });
  }

  /* =======================================================
     11. Entradas das seções
     ======================================================= */
  document.querySelectorAll('.titulo [data-split]').forEach(function (linha) {
    gsap.from(letrasDe(linha), {
      yPercent: 110, opacity: 0, duration: 1, ease: 'expo.out', stagger: .04,
      scrollTrigger: { trigger: linha, start: 'top 88%' }
    });
  });

  document.querySelectorAll('.cabecalho__texto').forEach(function (el) {
    gsap.from(el, {
      opacity: 0, y: 18, duration: 1, ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 90%' }
    });
  });

  // clearProps no fim e obrigatorio: o GSAP escreve transform inline, e
  // style inline ganha da folha. Sem limpar, todo hover que move (o carimbo
  // que levanta, a linha do cupom que rasga) ficaria preso no transform da
  // entrada e nao aconteceria nunca.
  function entrarEmGrupo(pai, filho, desloca, passo) {
    document.querySelectorAll(pai).forEach(function (p) {
      gsap.from(p.querySelectorAll(filho), {
        y: desloca, opacity: 0, duration: 1, ease: 'power3.out',
        stagger: passo === undefined ? .07 : passo,
        clearProps: 'transform',
        scrollTrigger: { trigger: p, start: 'top 84%' }
      });
    });
  }
  // cada dia sobe, e a comida dele cai em cima logo depois
  document.querySelectorAll('.carimbo').forEach(function (dia, i) {
    var tl = gsap.timeline({ scrollTrigger: { trigger: dia, start: 'top 94%' } });
    tl.from(dia, { y: 70, opacity: 0, duration: 1, ease: 'expo.out', delay: (i % 4) * .08, clearProps: 'transform,opacity' }, 0);
    tl.from(dia.querySelectorAll('.carimbo__fotos img'), {
      y: -150, rotation: -22, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: .12,
      clearProps: 'transform,opacity'
    }, .25 + (i % 4) * .08);
  });

  // o queijo estica conforme a secao chega
  gsap.fromTo('#queijo', { scaleY: .3 }, {
    scaleY: 1.06, duration: 1, ease: 'none',
    scrollTrigger: { trigger: '#sabores', start: 'top bottom', end: 'top -10%', scrub: true }
  });
  document.querySelectorAll('.escorre').forEach(function (e) {
    gsap.fromTo(e, { scaleY: .25 }, {
      scaleY: 1.1, duration: 1, ease: 'none',
      scrollTrigger: { trigger: e, start: 'top bottom', end: 'top 10%', scrub: true }
    });
  });
  gsap.fromTo('.local__foto img', { yPercent: -10 }, {
    yPercent: 0, duration: 1, ease: 'none',
    scrollTrigger: { trigger: '.local__foto', start: 'top bottom', end: 'bottom top', scrub: true }
  });
  gsap.from('.wordmark img', {
    yPercent: 45, opacity: 0, duration: 1.2, ease: 'expo.out',
    scrollTrigger: { trigger: '.wordmark', start: 'top 96%' }
  });

    entrarEmGrupo('.ticket__lista', '.ticket__item', 18, .022);
  entrarEmGrupo('.local__info', '.dado', 22);

  gsap.from('.local__mapa', {
    opacity: 0, y: 28, duration: 1.2, ease: 'power3.out',
    scrollTrigger: { trigger: '.local__mapa', start: 'top 86%' }
  });

  /* =======================================================
     12. "Uma noite aqui" — seção presa na tela

     O scrub é o que dá a sensação de câmera: cada pixel rolado
     move um pedaço da linha do tempo, e o atraso faz a cena
     chegar amaciando. Com o Lenis no scroll, isso vale também
     no celular, por isso o pin agora roda em qualquer largura.
     ======================================================= */
  var secaoNoite = document.getElementById('noite');
  var cenas = gsap.utils.toArray('#noitePalco .noite__cena');
  var contador = document.getElementById('cenaAtual');
  var contadorTotal = document.getElementById('cenaTotal');
  var barra = document.getElementById('cenaBarra');

  if (contadorTotal) {
    contadorTotal.textContent = String(cenas.length).padStart(2, '0');
  }

  if (secaoNoite && cenas.length) {
    secaoNoite.classList.add('pin-ativo');

    // a cena 01 ja chega sendo a de cima: sem isso ela fica sem ponteiro
    // ate o primeiro onUpdate, e o hover do titulo nao responde na chegada.
    cenas[0].classList.add('cena-ativa');

    var linha = gsap.timeline();
    var marcos = [];   // em que ponto da linha do tempo cada cena entra

    cenas.forEach(function (cena, i) {
      var entram = cena.querySelectorAll('[data-entra]');
      var foto = cena.querySelector('.noite__foto img');

      // A cena 01 entra ANTES do pin, enquanto a seção ainda sobe.
      // Sem isso, quem chega na seção encontra ela vazia e só vê
      // alguma coisa depois de rolar mais um pouco.
      if (i === 0) {
        marcos.push(0);
        gsap.fromTo(entram,
          { autoAlpha: 0, y: 54 },
          {
            autoAlpha: 1, y: 0, duration: 1.1, ease: 'power3.out', stagger: 0.2,
            scrollTrigger: { trigger: secaoNoite, start: 'top 62%' }
          });
        return;
      }

      var pos = (i - 1) * 1.5 + 0.9;
      marcos.push(pos);

      linha.to(cenas[i - 1], {
        autoAlpha: 0, y: -36, scale: .97, duration: .7, ease: 'power3.in'
      }, pos - 0.85);

      linha.fromTo(entram,
        { autoAlpha: 0, y: 54 },
        { autoAlpha: 1, y: 0, duration: 1.1, ease: 'power3.out', stagger: 0.2 },
        pos);

      if (foto) {
        linha.fromTo(foto, { scale: 1.07 }, { scale: 1, duration: 1.4, ease: 'power3.out' }, pos);
      }
    });

    linha.to({}, { duration: 1, ease: 'none' });  // respiro no fim, antes de soltar o pin

    ScrollTrigger.create({
      animation: linha,
      trigger: secaoNoite,
      start: 'top top',
      end: function () { return '+=' + (window.innerHeight * cenas.length * 0.95); },
      pin: true,
      scrub: 1,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate: function (self) {
        var t = self.progress * linha.duration();
        var i = 0;
        for (var k = 0; k < marcos.length; k++) {
          if (t >= marcos[k] - 0.25) { i = k; }
        }
        for (var c = 0; c < cenas.length; c++) {
          cenas[c].classList.toggle('cena-ativa', c === i);
        }
        if (contador) { contador.textContent = String(i + 1).padStart(2, '0'); }
        if (barra) { barra.style.transform = 'scaleX(' + self.progress.toFixed(3) + ')'; }
      }
    });
  }

  /* =======================================================
     12b. O cardapio: a capa que abre e o livro de paginas

     Fechado, e uma capa de couro. Tocar em qualquer parte dela gira a
     capa pela lombada e descobre o miolo.

     Aberto, os 111 itens viram paginas. Uma folha NUNCA mistura
     secoes: cada uma pertence a uma e leva o nome dela no alto, senao
     a pessoa perde o fio em catorze paginas. As abas pulam direto para
     uma secao, e a passagem sequencial continua inteira — da para
     percorrer tudo de ponta a ponta sem tocar numa aba.

     Encostar num sabor NAO vira a pagina. A virada mora so nas duas
     faixas de margem, que ficam fora do alcance de qualquer item: o
     recuo lateral da folha (--faixa, no CSS) e o que garante isso.

     Tudo isto e montado em JS de proposito. Sem JS, sem GSAP ou sob
     movimento reduzido, o que fica na tela e a lista inteira de uma
     vez, que e o conteudo de verdade. Capa e paginacao sao conforto,
     nao suporte.
     ======================================================= */
  // nomes curtos para as abas: "Pizzas com borda" nao cabe numa pilula
  var ROTULO_ABA = {
    salgadas: 'Salgadas', doces: 'Doces', bordas: 'Bordas',
    esfihas: 'Esfihas', pacotes: 'Pacotes', bebidas: 'Bebidas'
  };

  var livro = document.getElementById('livro');
  var miolo = document.getElementById('livroMiolo');
  var capa = document.getElementById('livroCapa');
  var papel = document.getElementById('livroPapel');

  if (livro && miolo && capa && papel && gsap.matchMedia) {
    // Duas condicoes, nao uma sempre verdadeira: e a troca entre elas que
    // remonta o livro quando a janela cruza os 720px. Com uma condicao so,
    // o numero de itens por folha ficaria congelado na largura da chegada.
    gsap.matchMedia().add({
      estreito: '(max-width: 719px)',
      largo: '(min-width: 720px)'
    }, function (contexto) {
      // Acima de 720px o livro abre em DUAS paginas, com a dobradica na
      // lombada do meio: 12 itens de cada lado, os mesmos 24 de antes.
      // Quantos itens cabem numa pagina e o que decide a PROPORCAO da capa:
      // a capa e uma folha do livro, entao ela e tao alta quanto a pagina
      // mais alta. Com 12 por pagina ela saia 1:2,45 — uma tira de couro,
      // nao um cardapio. Nestes numeros a capa fica perto de 1:1,5.
      var espalhado = !!contexto.conditions.largo;
      var porPagina = espalhado ? 9 : 8;

      var blocos = Array.prototype.slice.call(miolo.querySelectorAll('.secao-card'));
      if (!blocos.length) { return; }

      // a entrada em grupo prendeu esses <li> num tween com opacity 0;
      // sem soltar antes de mover, o cardapio some
      var todos = miolo.querySelectorAll('.ticket__item');
      gsap.killTweensOf(todos);
      gsap.set(todos, { clearProps: 'all' });

      var abas = document.createElement('nav');
      abas.className = 'livro__abas';
      abas.setAttribute('aria-label', 'Seções do cardápio');

      var caderno = document.createElement('div');
      caderno.className = 'ticket__caderno' + (espalhado ? ' ticket__caderno--espalhado' : '');
      var areaLivro = document.createElement('div');
      areaLivro.className = 'ticket__livro';
      caderno.appendChild(areaLivro);

      // 1. as paginas. Nenhuma mistura secoes: cada uma pertence a uma e
      //    leva o nome dela no alto.
      var paginas = [];
      function ilustrar(quadro, s) {
        PizzaMia.carregar(PizzaMia.montar(s.nome, s.ing)).then(function (z) {
          PizzaMia.pintar(quadro.getContext('2d'), z, 1);
        }).catch(function () {});
      }

      blocos.forEach(function (bloco) {
        var chave = bloco.dataset.secao;
        var nome = bloco.dataset.nome;
        var itens = Array.prototype.slice.call(bloco.querySelectorAll('.ticket__item'));
        var nota = bloco.querySelector('.secao-card__nota');
        var primeira = paginas.length;

        for (var i = 0; i < itens.length; i += porPagina) {
          var pag = document.createElement('div');
          pag.className = 'ticket__pag';
          pag.dataset.secao = chave;

          var cabeca = document.createElement('p');
          cabeca.className = 'ticket__folha__cabeca';
          // A pagina que so continua a secao diz de que sabor a que sabor
          // vai: a lista e alfabetica, e isso acha mais rapido que repetir
          // o nome. Espalhado, o nome volta em toda pagina da esquerda.
          var fim = Math.min(i + porPagina, itens.length);
          if (i === 0 || (espalhado && paginas.length % 2 === 0)) {
            cabeca.textContent = ROTULO_ABA[chave] || nome;
          } else {
            var nomeDo = function (li) { return li.querySelector('.ticket__nome').textContent.trim(); };
            cabeca.classList.add('ticket__folha__cabeca--segue');
            cabeca.textContent = nomeDo(itens[i]) + (fim - i > 1 ? ' a ' + nomeDo(itens[fim - 1]) : '');
          }
          pag.appendChild(cabeca);

          if (i === 0 && nota) { pag.appendChild(nota.cloneNode(true)); }

          var ol = document.createElement('ol');
          ol.className = 'ticket__lista';
          for (var k = i; k < Math.min(i + porPagina, itens.length); k++) {
            ol.appendChild(itens[k]);
          }
          pag.appendChild(ol);
          if (fim - i <= 4 && window.PizzaMia) {
            // sobrou papel: uma pizza grande sangrando pela borda de baixo
            pag.classList.add('ticket__pag--curta');
            var figura = document.createElement('div'), quadro = document.createElement('canvas');
            figura.className = 'ticket__figura'; figura.setAttribute('aria-hidden', 'true');
            quadro.width = quadro.height = 900; figura.appendChild(quadro); pag.appendChild(figura);
            ilustrar(quadro, sabores.find(function (s) { return s.li === itens[i]; }) || { nome: 'Mussarela', ing: 'mussarela' });
          }
          paginas.push(pag);
        }

        var aba = document.createElement('button');
        aba.type = 'button';
        aba.className = 'livro__aba';
        aba.textContent = ROTULO_ABA[chave] || nome;
        aba.dataset.pag = String(primeira);
        aba.dataset.secao = chave;
        abas.appendChild(aba);
      });

      // 2. as folhas. Espalhado, cada folha tem duas faces: a frente e a
      //    pagina da direita e o verso a da esquerda depois que ela vira.
      //    A face 0 e o lado de dentro da capa, em branco — e por causa
      //    dela que o livro ja abre com as duas paginas cheias, e ela
      //    nunca chega a aparecer, porque nao se volta aquem da primeira.
      var folhas = [];
      var faces = null;

      function montarFace(pag, qual) {
        var f = document.createElement('div');
        f.className = 'ticket__face ticket__face--' + qual;
        if (pag) { f.appendChild(pag); }
        return f;
      }

      // A CAPA E A FRENTE DA PRIMEIRA FOLHA. Ela nao sai de cena por fora
      // do livro: vira na mesma lombada que as paginas e pousa como pagina
      // da esquerda, como um cardapio na mao. Fechado o livro e so ela.
      var faceCapa = document.createElement('div');
      faceCapa.className = 'ticket__face ticket__face--frente ticket__face--capa';
      faceCapa.appendChild(capa);

      if (espalhado) {
        faces = [null].concat(paginas);
        if (faces.length % 2) { faces.push(null); }
        for (var f = 0; f < faces.length; f += 2) {
          var folha = document.createElement('div');
          folha.className = 'ticket__folha';
          folha.appendChild(f === 0 ? faceCapa : montarFace(faces[f], 'frente'));
          folha.appendChild(montarFace(faces[f + 1], 'verso'));
          areaLivro.appendChild(folha);
          folhas.push(folha);
        }
      } else {
        var folhaCapa = document.createElement('div');
        folhaCapa.className = 'ticket__folha';
        folhaCapa.appendChild(faceCapa);
        areaLivro.appendChild(folhaCapa);
        folhas.push(folhaCapa);
        paginas.forEach(function (pag) {
          var folha = document.createElement('div');
          folha.className = 'ticket__folha';
          folha.dataset.secao = pag.dataset.secao;
          folha.appendChild(montarFace(pag, 'frente'));
          areaLivro.appendChild(folha);
          folhas.push(folha);
        });
      }

      // O estado 0 e o livro FECHADO, com a capa por cima. Dali para a
      // frente, espalhado a pagina p esta na abertura ceil((p+1)/2);
      // solta, ela e a folha p+1, porque a folha 0 e a capa.
      var primeiro = 0;
      var ultimo = espalhado ? Math.ceil(paginas.length / 2) : paginas.length;
      function aberturaDa(p) { return espalhado ? Math.ceil((p + 1) / 2) : p + 1; }
      function visiveis(i) {
        if (i < 1) { return []; }
        if (!espalhado) { return [paginas[i - 1]]; }
        return [faces[2 * i - 1], faces[2 * i]].filter(Boolean);
      }

      var seta = function (dir) {
        return '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="' +
          (dir > 0 ? 'M9 5l7 7-7 7' : 'M15 5l-7 7 7 7') +
          '" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      };

      // as duas faixas de margem: e so aqui que se vira a pagina por toque
      var faixaAnt = document.createElement('button');
      faixaAnt.type = 'button';
      faixaAnt.className = 'folha-virar folha-virar--ant';
      faixaAnt.setAttribute('aria-label', 'Página anterior do cardápio');
      faixaAnt.innerHTML = seta(-1);
      var faixaProx = document.createElement('button');
      faixaProx.type = 'button';
      faixaProx.className = 'folha-virar folha-virar--prox';
      faixaProx.setAttribute('aria-label', 'Próxima página do cardápio');
      faixaProx.innerHTML = seta(1);
      // as sombras que a folha no ar deita sobre as paginas paradas, e o
      // lombo: onde as paginas mergulham e o couro aparece
      var chao = [-1, 1].map(function (l) {
        var d = document.createElement('div');
        d.className = 'ticket__chao ticket__chao--' + (l < 0 ? 'esq' : 'dir');
        caderno.appendChild(d);
        return d;
      });
      var lombo = document.createElement('div');
      lombo.className = 'ticket__lombo'; lombo.setAttribute('aria-hidden', 'true');
      caderno.appendChild(lombo);
      caderno.appendChild(faixaAnt);
      caderno.appendChild(faixaProx);

      var nav = document.createElement('div');
      nav.className = 'ticket__nav';
      nav.innerHTML =
        '<button type="button" class="ticket__virar" data-dir="-1" aria-label="Página anterior do cardápio">' + seta(-1) + '</button>' +
        '<p class="ticket__folio" aria-live="polite">Página <span></span> de ' + ultimo + '</p>' +
        '<button type="button" class="ticket__virar" data-dir="1" aria-label="Próxima página do cardápio">' + seta(1) + '</button>';

      blocos.forEach(function (b) { b.hidden = true; });
      var pe = miolo.querySelector('.ticket__pe');
      miolo.insertBefore(abas, pe);
      miolo.insertBefore(caderno, pe);
      miolo.insertBefore(nav, pe);

      // A altura do caderno e a da folha mais alta. Medir so depois de
      // soltar as folhas do empilhamento: enquanto sao absolutas com
      // inset dentro de um pai sem altura, todas medem zero.
      caderno.classList.add('medindo');
      var alta = 0;
      var todasFaces = Array.prototype.slice.call(caderno.querySelectorAll('.ticket__face'));
      todasFaces.forEach(function (f) { alta = Math.max(alta, f.offsetHeight); });
      caderno.classList.remove('medindo');
      caderno.style.height = alta + 'px';

      // As abas, a navegacao e o pe guardam o lugar mesmo com o livro
      // fechado, so que apagados: assim a capa nao pula quando abre e nada
      // reflui no giro. O couro em volta das paginas usa estas medidas.
      // no estreito a fala fica em cima das abas; se ela for mais alta que
      // elas (letra grande no aparelho), a capa desce e nao corta a frase
      function abrirLugar() {
        var frase = document.getElementById('livroFala');
        abas.style.marginTop = '';
        if (window.innerWidth < 1000 && getComputedStyle(frase).position === 'absolute') {
          var falta = frase.getBoundingClientRect().bottom + 14 - caderno.getBoundingClientRect().top;
          if (falta > 0) { abas.style.marginTop = Math.ceil(falta) + 'px'; }
        }
        livro.style.setProperty('--livro-topo', caderno.offsetTop + 'px');
      }
      abrirLugar();
      if (document.fonts && document.fonts.ready) { document.fonts.ready.then(abrirLugar); }
      livro.style.setProperty('--livro-alto', alta + 'px');
      var emVolta = [abas, nav, pe, lombo];
      var fala = document.getElementById('livroFala');
      var soltos = gsap.utils.toArray('.livro__solto');
      var palavra = document.querySelector('.cabecalho--cardapio .titulo');
      var falaAoLado = getComputedStyle(fala).position === 'absolute';

      // 0 = fechado, 1 = aberto. Tudo que nao e folha obedece a isto.
      function revelar(k) {
        gsap.set(emVolta, { autoAlpha: k });
        // a palavra recua para o fundo: vermelha, ela brigava com as abas
        gsap.set(palavra, { opacity: 1 - .86 * k });
        // O couro do livro anda junto com as paginas. A metade esquerda dele
        // e a propria capa deitada: so aparece depois que ela passa da
        // vertical, na largura que a capa projeta.
        if (espalhado) {
          var desloca = -25 * (1 - k), deitada = Math.max(0, -Math.cos(k * Math.PI));
          gsap.set(areaLivro, { xPercent: desloca });
          gsap.set(papel, { x: areaLivro.offsetWidth * desloca / 100, autoAlpha: 1,
            clipPath: 'inset(-80px -80px -80px ' + (deitada >= 1 ? -80 : 50 * (1 - deitada)) + (deitada >= 1 ? 'px)' : '%)') });
        }
        if (falaAoLado) { gsap.set(fala, { autoAlpha: Math.max(0, 1 - k * 2.4), x: -60 * k }); }
        soltos.forEach(function (e, i) {
          var lado = i % 3 === 0 ? -1 : 1;
          gsap.set(e, { x: lado * k * window.innerWidth * .4, rotation: lado * k * 160, autoAlpha: Math.max(0, 1 - k * 1.5) });
        });
      }

      var atual = primeiro, virando = false;
      var folio = nav.querySelector('.ticket__folio span');
      var botoes = Array.prototype.slice.call(nav.querySelectorAll('.ticket__virar'));
      var listaAbas = Array.prototype.slice.call(abas.querySelectorAll('.livro__aba'));

      // o livro fechado ou aberto, em estado parado. Quem abre e fecha de
      // verdade e a folha 0 virando; isto so assenta o resultado.
      function vestir() {
        // o miolo de folhas: cada virada tira uma da pilha da direita e poe
        // na da esquerda, e a espessura dos dois lados conta onde se esta
        var fio = espalhado ? 1.7 : .55;
        livro.style.setProperty('--folhas-esq', (Math.max(0, atual) * fio).toFixed(1) + 'px');
        livro.style.setProperty('--folhas-dir', ((ultimo - atual + 1) * fio).toFixed(1) + 'px');
        var aberto = atual > 0;
        livro.classList.toggle('aberto', aberto);
        capa.setAttribute('aria-expanded', aberto ? 'true' : 'false');
        revelar(aberto ? 1 : 0);
      }

      function pintar() {
        if (espalhado) {
          // A pilha e que decide o que se ve: as folhas ja viradas ficam
          // a esquerda, com a ultima por cima; as que faltam ficam a
          // direita, com a da vez por cima. Nenhuma precisa sumir.
          folhas.forEach(function (f, k) {
            var virada = k < atual;
            gsap.set(f, {
              rotationY: virada ? -180 : 0,
              zIndex: virada ? k + 1 : folhas.length - k
            });
            sombra(f, 0);
          });
        } else {
          folhas.forEach(function (f, k) {
            f.classList.toggle('e-a-folha', k === atual);
          });
        }
        var aberta = visiveis(atual);
        paginas.forEach(function (p) {
          p.setAttribute('aria-hidden', aberta.indexOf(p) < 0 ? 'true' : 'false');
          // cada item tem um botao: fora da pagina aberta o Tab nao entra
          p.inert = aberta.indexOf(p) < 0;
        });
        folio.textContent = String(Math.max(1, atual));
        botoes[0].disabled = faixaAnt.disabled = atual === primeiro;
        botoes[1].disabled = faixaProx.disabled = atual === ultimo;
        var secoes = aberta.map(function (p) { return p.dataset.secao; });
        listaAbas.forEach(function (a) {
          a.setAttribute('aria-current',
            secoes.indexOf(a.dataset.secao) >= 0 ? 'true' : 'false');
        });
        perto(atual, atual || 1);
        vestir();
      }

      // A virada e de folha, nao de cartao. Tres coisas fazem a diferenca:
      //
      // 1. NADA de opacidade. Papel nao desbota ao virar. A folha gira ate
      //    -180 e, com backface-visibility:hidden, some sozinha ao passar
      //    da vertical — que e exatamente o que uma folha faz.
      // 2. A perspectiva mora no conteiner (CSS), entao a folha afunila
      //    para a lombada em vez de inclinar como imagem plana.
      // 3. A sombra do ::after corre junto do giro: cresce ate a vertical
      //    e e o que da volume ao papel.
      //
      // Quem conduz o angulo muda: pelas faixas, setas e abas conduz o
      // relogio; pelo arrasto conduz o dedo. O montar() abaixo so sabe
      // desenhar a folha num angulo, e serve aos dois.
      function sombra(el, g) {
        // maxima na vertical, zero nas duas pontas
        el.style.setProperty('--sombra-folha',
          (Math.sin(Math.abs(g) * Math.PI / 180) * 0.9).toFixed(3));
      }

      // ---- a dobra: papel curva, chapa nao ----
      //
      // Durante a virada a folha e trocada por TIRAS verticais encadeadas:
      // cada uma e filha da anterior e gira um pouco mais que ela. A soma
      // e uma curva. A ponta vai na frente e a lombada atras, que e o que
      // acontece quando se puxa uma pagina pela beirada.
      //
      // Cada tira traz um recorte da frente e um do verso, e escurece
      // conforme o proprio angulo — e a luz, mais que a geometria, que faz
      // ler como curva. No fim as tiras somem e a folha de verdade volta.
      var TIRAS = espalhado ? 12 : 9;
      function copia(pag) {
        var c = pag.cloneNode(true), de = pag.querySelectorAll('canvas');
        // clonar um canvas nao copia a pintura dele
        c.querySelectorAll('canvas').forEach(function (x, i) {
          if (de[i].width) { x.getContext('2d').drawImage(de[i], 0, 0); }
        });
        return c;
      }
      function dobrar(folha) {
        var frente = folha.querySelector('.ticket__face--frente .ticket__pag');
        var verso = folha.querySelector('.ticket__face--verso .ticket__pag');
        var W = folha.offsetWidth, w = W / TIRAS, tiras = [], pai;
        var raizDobra = document.createElement('div');
        raizDobra.className = 'ticket__dobra'; raizDobra.setAttribute('aria-hidden', 'true');
        pai = raizDobra;
        function lado(pag, qual, x) {
          var f = document.createElement('div');
          f.className = 'ticket__tira__lado ticket__tira__lado--' + qual;
          var dentro = document.createElement('div');
          // as classes da face dao a pagina o mesmo respiro que ela tem parada
          dentro.className = 'ticket__tira__pag ticket__face--' + qual;
          dentro.style.width = W + 'px'; dentro.style.left = -x + 'px';
          if (pag) { dentro.appendChild(copia(pag)); }
          else { f.style.background = getComputedStyle(frente).backgroundColor; }
          f.appendChild(dentro);
          var luz = document.createElement('i'); f.appendChild(luz);
          f.luz = luz;
          return f;
        }
        for (var i = 0; i < TIRAS; i++) {
          var t = document.createElement('div');
          t.className = 'ticket__tira';
          t.style.width = (w + 1) + 'px';
          t.style.left = i ? w + 'px' : '0';
          t.f = lado(frente, 'frente', i * w);
          t.v = lado(verso, 'verso', W - (i + 1) * w - 1);
          t.appendChild(t.f); t.appendChild(t.v);
          pai.appendChild(t); pai = t; tiras.push(t);
        }
        areaLivro.appendChild(raizDobra);
        folha.style.visibility = 'hidden';
        function luz(g) { return Math.abs(Math.sin(g * Math.PI / 180)); }
        function rampa(lado, a, b) {
          return 'linear-gradient(' + lado + 'deg,rgba(20,3,2,' + a.toFixed(3) + '),rgba(20,3,2,' + b.toFixed(3) + '))';
        }
        return {
          em: function (g) {
            var a = Math.abs(g), curva = Math.sin(a * Math.PI / 180) * 74;
            var soma = -(a - curva / 2), passo = -curva / (TIRAS - 1);
            tiras.forEach(function (t, i) {
              if (i) { soma += passo; }
              gsap.set(t, { rotationY: i ? passo : soma });
              // a tira em pe escurece. A sombra vai em rampa de uma tira
              // para a outra, senao a curva aparece em degraus.
              var a1 = luz(soma + (i ? -passo : 0) / 2), a2 = luz(soma + passo / 2);
              t.f.luz.style.background = rampa(90, a1 * .56, a2 * .56);
              t.v.luz.style.background = rampa(270, a1 * .36, a2 * .36);
            });
          },
          fim: function () { raizDobra.remove(); folha.style.visibility = ''; }
        };
      }

      // So as folhas que podem aparecer ficam no desenho. Com as oito em 3D
      // ao mesmo tempo o navegador compunha dezesseis paginas por quadro.
      function perto(a, b) {
        if (!espalhado) { return; }
        folhas.forEach(function (f, k) {
          var ve = (k >= a - 2 && k <= a + 1) || (k >= b - 2 && k <= b + 1) || (a * b === 0 && k < 5);
          f.classList.toggle('longe', !ve);
        });
      }

      function montar(destino) {
        perto(atual, destino);
        var frente = destino > atual;
        var movida;

        // Abrir e fechar NAO sao um efeito a parte: sao a folha 0 virando.
        // O que corre junto do giro e o resto do livro aparecendo — o
        // couro em volta acende, as abas aparecem e, espalhado, o livro desliza do
        // lugar onde so a capa aparecia para o lugar das duas paginas.
        var cruza = (atual === 0 || destino === 0);
        if (cruza) { livro.classList.add('aberto'); }

        if (espalhado) {
          // A folha que anima e a ULTIMA a virar, indo, e a PRIMEIRA a
          // desvirar, voltando. Num salto de aba as outras mudam de
          // estado na hora e so uma folha atravessa — um livro nao
          // folheia catorze paginas de uma vez.
          var alvo = frente ? destino - 1 : destino;
          movida = folhas[alvo];
          folhas.forEach(function (f, k) {
            if (k === alvo) { return; }
            var virada = k < destino;
            gsap.set(f, {
              rotationY: virada ? -180 : 0,
              zIndex: virada ? k + 1 : folhas.length - k
            });
          });
          gsap.set(movida, {
            zIndex: folhas.length + 10,
            rotationY: frente ? 0 : -180
          });
        } else {
          var sai = folhas[atual], entra = folhas[destino];
          // As duas folhas ficam visiveis durante a virada, e quem apaga a
          // que saiu e o pintar() no fim. Visibilidade so pela classe: posta
          // inline, ela sobrevive ao clearProps e a folha nunca mais some.
          entra.classList.add('e-a-folha');
          movida = frente ? sai : entra;
          gsap.set(frente ? entra : sai, { zIndex: 1, rotationY: 0 });
          gsap.set(movida, { zIndex: 2, rotationY: frente ? 0 : -180 });
        }

        // couro nao dobra: a capa gira inteira. O resto e papel.
        var dobra = movida === folhas[0] ? null : dobrar(movida);
        if (dobra) { dobra.em(frente ? 0 : -180); }

        return {
          frente: frente,
          de: frente ? 0 : -180,
          ate: frente ? -180 : 0,
          desenhar: function (g) {
            var pe = Math.sin(Math.abs(g) * Math.PI / 180);   // 1 = folha em pe
            if (dobra) { dobra.em(g); }
            else { gsap.set(movida, { rotationY: g }); sombra(movida, g); }
            // a folha deita sombra primeiro na direita, depois na esquerda
            var meio = Math.abs(g) / 180;
            // na abertura nao: ali as folhas estao no ar em leque, e a sombra
            // plana cortaria a pagina na diagonal
            var forca = cruza ? 0 : .85;
            chao[1].style.opacity = (pe * (1 - meio) * forca).toFixed(3);
            chao[0].style.opacity = (pe * meio * forca).toFixed(3);
            if (!cruza) { return; }
            // A capa pesa: o livro inclina e sobe um pouco com ela, e as
            // primeiras folhas vem junto num leque antes de assentar.
            gsap.set(areaLivro, { rotationX: 9 * pe, scale: 1 + .035 * pe });
            folhas.slice(1, 5).forEach(function (f, i) {
              if (espalhado || i === 0) { gsap.set(f, { rotationY: -pe * [30, 19, 11, 5][i] * (espalhado ? 1 : .5) }); }
              sombra(f, pe * 34);
            });
            var t = Math.abs(g - (frente ? 0 : -180)) / 180;
            var k = destino > 0 ? t : 1 - t;   // 0 = fechado, 1 = aberto
            revelar(k);
          },
          fim: function (chegou) {
            sombra(movida, 0);
            if (dobra) { dobra.fim(); }
            gsap.set(chao, { opacity: 0 });
            gsap.set(areaLivro, { rotationX: 0, scale: 1 });
            folhas.forEach(function (f) { sombra(f, 0); });
            if (!espalhado) { gsap.set(folhas, { rotationY: 0 }); }
            if (chegou) { atual = destino; }
            virando = false; pintar();
          }
        };
      }

      // power3.inOut e nao expo.inOut: a expo tem um talo quase reto no
      // meio e a folha parece saltar. A power3 sai, acelera e assenta —
      // o jeito de quem passa o dedo.
      function virar(destino) {
        if (virando || destino === atual || destino < primeiro || destino > ultimo) { return; }
        virando = true;
        var v = montar(destino);
        var g = { r: v.de };
        gsap.to(g, {
          r: v.ate,
          // a capa e pesada e leva o dobro de uma folha
          duration: atual === 0 || destino === 0 ? 1.9 : 1.15, ease: 'power3.inOut',
          onUpdate: function () { v.desenhar(g.r); },
          onComplete: function () { v.fim(true); }
        });
      }

      botoes.forEach(function (b) {
        b.addEventListener('click', function () { virar(atual + (+b.dataset.dir)); });
      });
      faixaProx.addEventListener('click', function () { virar(atual + 1); });
      faixaAnt.addEventListener('click', function () { virar(atual - 1); });
      listaAbas.forEach(function (a) {
        a.addEventListener('click', function () { virar(aberturaDa(+a.dataset.pag)); });
      });

      // ---- o arrasto: a folha SEGUE O DEDO ----
      //
      // O gesto nao e lido so no soltar. A cada pointermove a folha e
      // redesenhada no angulo que o deslocamento pede, quadro a quadro: e
      // isso, e nao a curva, que faz a virada parecer conduzida pela mao.
      // Uma animacao que comeca depois do gesto nunca vai parecer que foi
      // o gesto que a conduziu.
      //
      // Posicao vinda do dedo nao e tween — como no scroll, nao ha curva
      // nem duracao aqui. A curva so aparece no assentamento, quando o
      // dedo larga a folha no meio do caminho.
      //
      // A conducao so comeca quando o gesto se mostra horizontal. Um toque
      // parado tem dx pequeno e nao vira nada: e por isso que encostar num
      // sabor para ler nao tira a folha do lugar.
      var toque = null;

      // a distancia de um giro inteiro e a largura da FOLHA, nao a do
      // caderno: espalhado ela e a metade, e e essa metade que o dedo
      // tem de atravessar
      function largura() {
        var w = areaLivro.offsetWidth || caderno.offsetWidth || window.innerWidth || 1;
        return espalhado ? w / 2 : w;
      }
      function agora() { return window.performance ? performance.now() : Date.now(); }

      caderno.addEventListener('pointerdown', function (e) {
        if (virando || e.button) { return; }
        toque = {
          id: e.pointerId, x: e.clientX, y: e.clientY,
          ux: e.clientX, ut: agora(), v: 0, p: 0, virada: null, frente: false
        };
      });

      caderno.addEventListener('pointermove', function (e) {
        if (!toque) { return; }
        var dx = e.clientX - toque.x, dy = e.clientY - toque.y;

        if (!toque.virada) {
          // ainda nao e um arrasto horizontal: pode ser toque parado ou
          // rolagem vertical, e nenhum dos dois vira pagina
          if (Math.abs(dx) < 12 || Math.abs(dx) <= Math.abs(dy)) { return; }
          var destino = atual + (dx < 0 ? 1 : -1);
          if (destino < primeiro || destino > ultimo) { toque = null; return; }
          virando = true;
          toque.frente = dx < 0;
          toque.virada = montar(destino);
          caderno.classList.add('arrastando');
          // o arrasto nao se perde se o dedo sair da folha no meio
          if (caderno.setPointerCapture) {
            try { caderno.setPointerCapture(toque.id); } catch (erro) {}
          }
        }

        var t = agora(), dt = t - toque.ut;
        if (dt > 0) { toque.v = (e.clientX - toque.ux) / dt; }
        toque.ux = e.clientX; toque.ut = t;

        // o sinal tem de bater com o sentido em que a folha comecou:
        // arrastar de volta desfaz a virada, nao vira para o outro lado
        var p = (toque.frente ? -dx : dx) / largura();
        toque.p = Math.max(0, Math.min(1, p));
        toque.virada.desenhar(toque.virada.de +
          (toque.virada.ate - toque.virada.de) * toque.p);
      });

      // No soltar, a folha assenta a partir de onde o dedo a deixou — nao
      // do zero. Passou de um terco do caminho, ou veio rapido o bastante,
      // completa; senao volta.
      function soltar() {
        if (!toque) { return; }
        var t = toque;
        toque = null;
        if (!t.virada) { return; }
        caderno.classList.remove('arrastando');

        var rapido = (t.frente ? -t.v : t.v) > .5;
        var chegou = t.p > .35 || rapido;
        var de = t.virada.de + (t.virada.ate - t.virada.de) * t.p;
        var ate = chegou ? t.virada.ate : t.virada.de;
        var g = { r: de };
        gsap.to(g, {
          r: ate,
          // o assentamento nao desce de 0.6s (regra do projeto); com
          // power3.out quase todo o movimento sai no primeiro terco, de
          // modo que um resto curto ainda larga rapido
          duration: .6 + .3 * Math.abs(ate - de) / 180,
          ease: 'power3.out',
          onUpdate: function () { t.virada.desenhar(g.r); },
          onComplete: function () { t.virada.fim(chegou); }
        });
      }
      caderno.addEventListener('pointerup', soltar);
      caderno.addEventListener('pointercancel', soltar);

      pintar();

      // tocar na capa vira a primeira folha — e isso e abrir o cardapio
      capa.addEventListener('click', function () {
        virar(1);
        // e o livro aberto vem inteiro para a tela
        var r = caderno.getBoundingClientRect(), alto = topo ? topo.offsetHeight : 76;
        var sobe = r.top - alto - abas.offsetHeight;
        if (sobe < -4 || r.bottom > window.innerHeight) {
          lenis.scrollTo(window.scrollY + sobe, { duration: 1.2 });
        }
      });

      ScrollTrigger.refresh();

      // desmontagem: a largura mudou de faixa, o livro e remontado
      return function () {
        gsap.killTweensOf(folhas.concat([capa, miolo]));
        paginas.forEach(function (p) {
          var ol = p.querySelector('.ticket__lista');
          var dona = miolo.querySelector('.secao-card[data-secao="' + p.dataset.secao + '"] .ticket__lista');
          while (ol && ol.firstChild) { dona.appendChild(ol.firstChild); }
        });
        blocos.forEach(function (b) { b.hidden = false; });
        gsap.set(miolo.querySelectorAll('.ticket__item'), { clearProps: 'all' });
        gsap.set(miolo, { clearProps: 'height,opacity' });
        gsap.set([capa, papel, fala, pe, palavra].concat(soltos), { clearProps: 'all' });
        // a capa volta para o lugar dela no HTML, antes do miolo
        livro.insertBefore(capa, miolo);
        livro.classList.remove('aberto');
        capa.setAttribute('aria-expanded', 'false');
        abas.remove(); caderno.remove(); nav.remove();
        ScrollTrigger.refresh();
      };
    });
  }

  /* =======================================================
     12c. A prova: a pizza do sabor em que se encosta

     No mouse ela aparece ao lado, por cima da OUTRA pagina, para nao
     tapar o preco que a pessoa esta lendo. No dedo, um toque parado
     mostra e o proximo gesto tira. Nao vira pagina nem recebe ponteiro.
     ======================================================= */
  (function prova() {
    var caixa = document.getElementById('prova');
    if (!caixa || !livro || !window.PizzaMia) { return; }
    var ctx = document.getElementById('provaTela').getContext('2d');
    var vez = null, sai = null;
    gsap.set(caixa, { scale: .5, rotation: -40 });

    function mostrar(li) {
      if (vez === li) { return; }
      var s = sabores.find(function (x) { return x.li === li; });
      if (!s) { esconder(); return; }
      vez = li;
      PizzaMia.carregar(PizzaMia.montar(s.nome, s.ing)).then(function (z) {
        if (vez !== li) { return; }
        PizzaMia.pintar(ctx, z, 1);
        var r = li.getBoundingClientRect(), w = caixa.offsetWidth, L = livro.getBoundingClientRect();
        var naEsquerda = r.left + r.width / 2 < L.left + L.width / 2;
        var x = r.width > L.width * .6 ? L.right - w - 6 : (naEsquerda ? r.right + 14 : r.left - w - 14);
        var y = r.width > L.width * .6 ? r.top - w - 8 : r.top + r.height / 2 - w / 2;
        y = Math.max(84, Math.min(window.innerHeight - w - 12, y));
        gsap.to(caixa, { x: x, y: y, autoAlpha: 1, scale: 1, rotation: 0, duration: .7, ease: 'expo.out', overwrite: true });
      }).catch(function () {});
      clearTimeout(sai);
    }
    function esconder() {
      if (!vez) { return; }
      vez = null; clearTimeout(sai);
      gsap.to(caixa, { autoAlpha: 0, scale: .5, rotation: 40, duration: .6, ease: 'power3.out', overwrite: true });
    }
    livro.addEventListener('pointerover', function (e) {
      if (e.pointerType !== 'mouse') { return; }
      var li = e.target.closest('.ticket__item');
      if (li) { mostrar(li); } else { esconder(); }
    });
    livro.addEventListener('pointerleave', esconder);
    livro.addEventListener('pointerdown', esconder);
    livro.addEventListener('click', function (e) {
      var li = e.target.closest('.ticket__item');
      if (!li || window.matchMedia('(hover:hover)').matches) { return; }
      mostrar(li); sai = setTimeout(esconder, 2600);
    });
    lenis.on('scroll', function (e) { if (Math.abs(e.velocity) > 1.5) { esconder(); } });
  })();

  /* =======================================================
     13. A logo despencando — e pousando no rodape

     E a logo do cabecalho em pessoa, nao
     existe copia. Cai girando, presa ao scroll, e subir a pagina faz
     tudo voltar ate a vaga.

     Sao duas quedas e um POUSO: no fim da pagina ela para ao lado do
     wordmark do rodape, num tamanho tirado da altura dele. Ali e o fim
     do site, entao ela para ali.

     Queda, bamboleio e pouso moram numa linha do tempo SO. Em duas, o
     bamboleio e o pouso disputariam o `x` do mesmo elemento e a logo
     nunca chegaria no alvo.

     Tween preso ao scroll — por isso ease 'none' em todos (exceção 1).
     ======================================================= */
  if (logoTopo) {
    gsap.set(logoTopo, { transformOrigin: 'center center' });

    function balanco() { return Math.min(window.innerWidth * .2, 190); }

    // O centro NATURAL da logo: o retangulo ja vem com a transformacao,
    // entao desconta-se o x/y que o GSAP escreveu. Rotacao e escala giram
    // em torno do centro e nao o deslocam, entao so a translacao conta.
    function centroNatural() {
      var r = logoTopo.getBoundingClientRect();
      return {
        x: r.left + r.width / 2 - (parseFloat(gsap.getProperty(logoTopo, 'x')) || 0),
        y: r.top + r.height / 2 - (parseFloat(gsap.getProperty(logoTopo, 'y')) || 0)
      };
    }

    // Onde ela para, no fim da pagina. O wordmark e lido agora, mas o
    // alvo e calculado para o scroll MAXIMO: e la que a logo pousa, nao
    // onde o rodape esta neste instante.
    function pouso() {
      var wm = document.querySelector('.rodape .wordmark');
      var berco = centroNatural();
      if (!wm) { return { x: 0, y: window.innerHeight + 180, escala: 1 }; }
      var maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

      // O nome e uma imagem recortada rente as letras, entao o retangulo
      // dela E a caixa do nome. A entrada do letreiro escreve um y nela: o
      // que vale e onde ela assenta, por isso ele e descontado.
      var letra = wm.querySelector('img');
      var r = letra.getBoundingClientRect();
      var subiu = (parseFloat(gsap.getProperty(letra, 'yPercent')) || 0) / 100 * r.height;
      var texto = { top: r.top - subiu, right: r.right, height: r.height };
      var bloco = wm.getBoundingClientRect();

      var tamanho = Math.min(texto.height * .78, (bloco.right - texto.right) * .92);
      var centroX = texto.right + (bloco.right - texto.right) / 2;

            var topoNoFim = texto.top + window.scrollY - maxScroll;
      return {
        x: centroX - berco.x,
        y: (topoNoFim + texto.height / 2) - berco.y,
        escala: tamanho / (logoTopo.offsetWidth || 36)
      };
    }

    // Duas quedas e um pouso. A primeira parte da propria vaga do
    // cabecalho (y:0), porque quem cai e a logo de la — nao ha copia.
    // O `.topo` e sticky e nao tem overflow:hidden, entao ela sai da caixa
    // do cabecalho sem ser cortada, e a origem dela acompanha o alto da
    // janela, que e o que faz a queda ler como queda.
    //
    // immediateRender:false de 1 em diante. O `fromTo` do GSAP escreve o
    // estado inicial NA HORA EM QUE E CRIADO, nao quando chega a vez dele
    // na linha do tempo — sem isso vale o `from` do ultimo e a logo nasce
    // fora da tela, deixando o cabecalho sem logo nenhuma.
    var cair = gsap.timeline({
      scrollTrigger: { start: 'top top', end: 'max', scrub: .7, invalidateOnRefresh: true }
    });

    [0, 1].forEach(function (q) {
      cair.fromTo(logoTopo,
        { y: q === 0 ? 0 : -180 },
        { y: function () { return window.innerHeight + 180; },
          rotation: '+=760', duration: 1, ease: 'none', immediateRender: q === 0 }, q);
      // o bamboleio: sem ele a queda vira um elevador descendo. Um tween
      // por travessia, nunca `keyframes` — dentro de keyframes o GSAP
      // interpola com easeEach, que cai no power1.inOut por padrao e o
      // ease:'none' do tween nao alcanca.
      cair.fromTo(logoTopo,
        { x: q === 0 ? 0 : function () { return balanco(); } },
        { x: function () { return q === 0 ? balanco() : -balanco() * .7; },
          duration: 1, ease: 'none', immediateRender: q === 0 }, q);
    });

    cair.fromTo(logoTopo,
      { y: -180 },
      { y: function () { return pouso().y; },
        // 640 e nao um numero qualquer: as duas quedas somam 1520 graus, e
        // 1520+640 = 2160 = 6 voltas exatas. A logo pousa EM PE, que e o
        // que se espera de quem parou.
        rotation: '+=640', duration: 1, ease: 'none', immediateRender: false }, 2);
    cair.to(logoTopo,
      { x: function () { return pouso().x; },
        scale: function () { return pouso().escala; },
        duration: 1, ease: 'none' }, 2);

    // A vaga que a logo deixa no cabecalho se fecha por TRANSFORM no texto,
    // nunca animando largura, margem ou gap. Transform nao reflui: o texto
    // desliza os 36px da logo mais o espaco e para exatamente onde ela
    // estava. Animar layout faria o navegador recalcular a caixa a cada
    // quadro — e e dai que vem o tremor.
    var nomeMarca = document.querySelector('.marca__nome');
    if (nomeMarca) {
      gsap.to(nomeMarca, {
        x: function () {
          // offsetWidth, nunca getBoundingClientRect: o retangulo inclui a
          // ROTACAO da queda, e uma logo de 36px girada mede ate 49px de
          // caixa. A cada refresh do ScrollTrigger com a logo girada o
          // texto deslizava mais do que devia e ficava desalinhado para
          // sempre. offsetWidth e a largura de layout, imune ao transform.
          var pai = getComputedStyle(logoTopo.parentElement);
          return -(logoTopo.offsetWidth + (parseFloat(pai.columnGap || pai.gap) || 0) - 10);
        },
        duration: 1, ease: 'none',
        scrollTrigger: { start: 'top top', end: '+=420', scrub: .7, invalidateOnRefresh: true }
      });
      // a pilula encolhe junto, por clip-path: pinta de novo, nao reflui
      gsap.fromTo('.marca', { '--fecha': 0 }, {
        '--fecha': function () { return logoTopo.offsetWidth; },
        duration: 1, ease: 'none',
        scrollTrigger: { start: 'top top', end: '+=420', scrub: .7, invalidateOnRefresh: true }
      });
    }

  }

  /* =======================================================
     14. Barra de progresso da leitura
     ======================================================= */
  gsap.to('#progresso', {
    scaleX: 1, duration: 1, ease: 'none',
    scrollTrigger: { start: 'top top', end: 'max', scrub: .6 }
  });

  // o pin muda a altura da página; recalcula depois que tudo carregou
  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
