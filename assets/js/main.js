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
  var sabores = [];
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
    var tela = document.getElementById('fornoTela');
    var esteira = document.getElementById('esteira');
    var nome = document.getElementById('fornoNome');
    var ing = document.getElementById('fornoIng');
    var preco = document.getElementById('fornoPreco');
    var soltos = document.getElementById('fornoSoltos');
    var filtros = mesa.querySelectorAll('[data-tipo]');
    var atual = -1, corre = null, ctx;

    if (window.innerWidth < 700) { tela.width = tela.height = 680; }
    ctx = tela.getContext('2d');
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

    function mostrar(i, leva) {
      if (i === atual) { return; }
      var s = sabores[i];
      if (atual >= 0) { sabores[atual].botao.setAttribute('aria-pressed', 'false'); }
      atual = i;
      s.botao.setAttribute('aria-pressed', 'true');
      if (s.botao.hidden) { filtrar(s.tipo); }
      if (leva) { centralizar(s.botao); }
      nome.textContent = s.nome;
      nome.style.setProperty('--letras', Math.max.apply(null, s.nome.split(' ').map(function (w) { return w.length; })));
      ing.textContent = s.ing || s.nome;
      preco.textContent = s.preco;
      tela.setAttribute('aria-label', 'Pizza ' + s.nome + (s.ing ? ': ' + s.ing : ''));

      var pizza = PizzaMia.montar(s.nome, s.ing);
      var fichas = pizza.ingredientes.slice();
      COBERTURA.forEach(function (c) { if (c[0].test(s.ing) && fichas.indexOf(c[1]) < 0) { fichas.push(c[1]); } });
      soltos.textContent = '';
      fichas.forEach(function (id) {
        var li = document.createElement('li'), c = document.createElement('canvas');
        c.width = c.height = 150; li.appendChild(c); soltos.appendChild(li);
        PizzaMia.soltar(c.getContext('2d'), id).catch(function () {});
      });

      PizzaMia.carregar(pizza).then(function () {
        if (atual !== i) { return; }
        if (!anima) { PizzaMia.pintar(ctx, pizza, 1); return; }
        if (corre) { corre.kill(); }
        var g = { t: 0 };
        corre = gsap.timeline()
          .fromTo(tela, { rotation: -46, scale: .9 }, { rotation: 0, scale: 1, duration: 1.8, ease: 'expo.out' }, 0)
          .to(g, { t: 1, duration: 2.2, ease: 'power3.out', onUpdate: function () { PizzaMia.pintar(ctx, pizza, g.t); } }, 0)
          .from(nome, { yPercent: 40, opacity: 0, duration: .8, ease: 'expo.out' }, 0)
          .from([ing, preco], { y: 16, opacity: 0, duration: .8, ease: 'expo.out', stagger: .08 }, .1)
          .from(soltos.children, { y: -40, rotation: -50, opacity: 0, duration: .9, ease: 'expo.out', stagger: .07 }, .15);
      }).catch(function () {});
    }

    esteira.addEventListener('click', function (e) {
      var b = e.target.closest('.esteira__sabor');
      if (b) { mostrar(+b.dataset.i, true); }
    });
    filtros.forEach(function (f) {
      f.addEventListener('click', function () {
        filtrar(f.dataset.tipo);
        esteira.scrollLeft = 0;
        mostrar(sabores.findIndex(function (s) { return s.tipo === f.dataset.tipo; }), false);
      });
    });
    document.getElementById('fornoSorte').addEventListener('click', function () {
      var i; do { i = Math.floor(Math.random() * sabores.length); } while (i === atual);
      mostrar(i, true);
    });

    // a primeira so monta quando a secao chega: e ali que se ve montar
    var primeira = sabores.findIndex(function (s) { return s.nome === 'Portuguesa'; });
    if (primeira < 0) { primeira = 0; }
    if ('IntersectionObserver' in window) {
      var chegada = new IntersectionObserver(function (v) {
        if (v[0].isIntersecting) { chegada.disconnect(); if (atual < 0) { mostrar(primeira, true); } }
      }, { threshold: .25 });
      chegada.observe(tela);
    } else { mostrar(primeira, true); }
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
  // no telefone vai metade dos quadros: a tela e pequena e a rede e do 4G
  var passo = window.innerWidth < 700 ? 2 : 1;

  function endereco(k, i) {
    var u = 'assets/img/seq/' + k + '/' + String(i).padStart(2, '0') + '.webp';
    return window.__embutidos ? window.__embutidos[u] : u;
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
      .to(tela, { rotation: 120, scale: .72, duration: .6, ease: 'power3.in' }, 0)
      .to(sai, { yPercent: -40, opacity: 0, duration: .6, ease: 'power3.in' }, 0)
      .add(function () {
        sai.hidden = true; entra.hidden = false;
        pedir(k, quadroDe(k)).then(function () {
          if (palco.dataset.sabor !== k) { return; }
          saborVivo = k; ultimo = null; desenhar(); pedirTodos(k);
        });
      }, .6)
      .fromTo(tela, { rotation: -120, scale: .72 }, { rotation: 0, scale: 1, duration: 1.1, ease: 'expo.out', immediateRender: false }, .62)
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
    .to(estado, { p: .56, duration: 6.4, onUpdate: desenhar }, 0)
    .to(estado, { p: 1, duration: 2.8, onUpdate: desenhar }, 6.6)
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
     9. Abertura: a lua vira a logo, e a cor nasce de tras dela

     A noite na esquina, a camera subindo, a lua. Ela troca de pele com a
     logo e, no mesmo instante, um circulo de cor abre de tras dela e toma
     a tela: e o palco inteiro, recortado por clip-path. A logo voa para o
     cabecalho e a pizza sobe de baixo, como a lua desceu de cima.

     Nunca ha duas logos em lugares diferentes: e sempre a mesma bola.
     ======================================================= */
  var lua = document.getElementById('lua');
  var logoTopo = document.querySelector('.marca__logo');
  var temLua = !!(lua && logoTopo);

  function centroDe(el) {
    var r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width };
  }
  function circulo(raio) {
    return function () {
      var x = lua.offsetLeft + lua.offsetWidth / 2, y = lua.offsetTop + lua.offsetHeight / 2;
      return 'circle(' + Math.round(raio * Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))) + 'px at ' + Math.round(x) + 'px ' + Math.round(y) + 'px)';
    };
  }

  gsap.set(logoTopo, { autoAlpha: 0 });
  gsap.set(lua, { y: -320, scale: .84 });

  var letras = cena.querySelectorAll('.palavrao--1 span');
  var abertura = gsap.timeline({ defaults: { ease: 'expo.out' } });
  abertura
    // a camera subindo: o enquadramento vai da calcada para o ceu
    .fromTo('.palco__noite img', { yPercent: -15, scale: 1.36 },
      { yPercent: 15, scale: 1.36, duration: 2.8, ease: 'expo.inOut' }, 0)
    .to('.lua__disco', { opacity: 1, duration: 1.2 }, .7)
    .to(lua, { y: 0, scale: 1, duration: 1.7 }, .7)
    // a troca de pele: as duas bolas no mesmo lugar
    .to('.lua__disco', { opacity: 0, duration: .9, ease: 'expo.inOut' }, 2)
    .to('.lua__logo', { opacity: 1, duration: .9, ease: 'expo.inOut' }, 2)
    // a cor
    .fromTo(cena, { clipPath: circulo(0) }, { clipPath: circulo(1.02), duration: 1.5, ease: 'power3.inOut' }, 2.5)
    .set(cena, { clipPath: 'none' }, 4)
    .set('#palcoNoite', { display: 'none' }, 4)
    // o voo ate a vaga. Os retangulos sao lidos no instante do tween.
    .to(lua, {
      x: function () { return gsap.getProperty(lua, 'x') + centroDe(logoTopo).x - centroDe(lua).x; },
      y: function () { return gsap.getProperty(lua, 'y') + centroDe(logoTopo).y - centroDe(lua).y; },
      scale: function () { return logoTopo.offsetWidth / (lua.offsetWidth || 1); },
      rotation: 360, duration: 1.3, ease: 'expo.inOut'
    }, 3)
    .to(lua, { autoAlpha: 0, duration: .6, ease: 'power3.inOut' }, 4.2)
    .to(logoTopo, { autoAlpha: 1, duration: .6, ease: 'power3.inOut' }, 4.2)
    .from(letras, { yPercent: 130, rotation: 14, duration: 1.2, stagger: .07 }, 3)
    .from('.produto__inclina', { yPercent: 120, scale: .7, duration: 1.7 }, 3.1)
    .from(tela, { rotation: -200, duration: 2 }, 3.1)
    .from('.soltos[data-so="calabresa"]', { scale: .3, opacity: 0, duration: 1.5 }, 3.5)
    .from('.palco__texto > *', { y: 30, opacity: 0, duration: 1, stagger: .1 }, 3.7)
    .from('.troca__sabor', { y: 40, opacity: 0, duration: 1, stagger: .08 }, 3.8);

  // Se a pessoa rolar, clicar ou teclar antes do fim, a abertura termina na
  // hora — senao a chegada vira armadilha.
  function pularAbertura() {
    if (abertura.progress() < 1) { abertura.progress(1); }
  }
  ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (evt) {
    window.addEventListener(evt, pularAbertura, { once: true, passive: true });
  });
  // Chegando fora do topo (F5 no meio, /#cardapio) a abertura nao tem
  // sentido. Repete no load: o navegador as vezes so restaura o scroll ali.
  function conferirEntrada() {
    if (window.scrollY > 40 || location.hash) { pularAbertura(); }
  }
  conferirEntrada();
  window.addEventListener('load', conferirEntrada);
  // e um resize no meio move a vaga que o voo ja mirou
  window.addEventListener('resize', pularAbertura);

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
          cabeca.textContent = nome;
          pag.appendChild(cabeca);

          if (i === 0 && nota) { pag.appendChild(nota.cloneNode(true)); }

          var ol = document.createElement('ol');
          ol.className = 'ticket__lista';
          for (var k = i; k < Math.min(i + porPagina, itens.length); k++) {
            ol.appendChild(itens[k]);
          }
          pag.appendChild(ol);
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

      // As duas alturas do livro. Fechado ele e so a capa: as abas, a
      // navegacao e o pe saem do fluxo (CSS), e a altura cai para a do
      // caderno. Ao abrir, a altura cresce no mesmo tempo da capa virando.
      // Animar altura reflui, mas aqui sai barato: o caderno ja tem altura
      // fixa em px e nada dentro dele reflui a cada quadro.
      livro.classList.add('aberto');
      var alturaAberta = miolo.offsetHeight;
      livro.classList.remove('aberto');
      var alturaFechada = miolo.offsetHeight;

      var atual = primeiro, virando = false;
      var folio = nav.querySelector('.ticket__folio span');
      var botoes = Array.prototype.slice.call(nav.querySelectorAll('.ticket__virar'));
      var listaAbas = Array.prototype.slice.call(abas.querySelectorAll('.livro__aba'));

      // o livro fechado ou aberto, em estado parado. Quem abre e fecha de
      // verdade e a folha 0 virando; isto so assenta o resultado.
      function vestir() {
        var aberto = atual > 0;
        livro.classList.toggle('aberto', aberto);
        capa.setAttribute('aria-expanded', aberto ? 'true' : 'false');
        gsap.set(papel, { autoAlpha: aberto ? 1 : 0 });
        if (espalhado) { gsap.set(areaLivro, { xPercent: aberto ? 0 : -25 }); }
        if (aberto) { gsap.set(miolo, { clearProps: 'height' }); }
        else { gsap.set(miolo, { height: alturaFechada }); }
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
        });
        folio.textContent = String(Math.max(1, atual));
        botoes[0].disabled = faixaAnt.disabled = atual === primeiro;
        botoes[1].disabled = faixaProx.disabled = atual === ultimo;
        var secoes = aberta.map(function (p) { return p.dataset.secao; });
        listaAbas.forEach(function (a) {
          a.setAttribute('aria-current',
            secoes.indexOf(a.dataset.secao) >= 0 ? 'true' : 'false');
        });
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

      function montar(destino) {
        var frente = destino > atual;
        var movida;

        // Abrir e fechar NAO sao um efeito a parte: sao a folha 0 virando.
        // O que corre junto do giro e o resto do livro aparecendo — o
        // papel acende, a altura cresce e, espalhado, o livro desliza do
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

        return {
          frente: frente,
          de: frente ? 0 : -180,
          ate: frente ? -180 : 0,
          desenhar: function (g) {
            gsap.set(movida, { rotationY: g });
            sombra(movida, g);
            if (!cruza) { return; }
            var t = Math.abs(g - (frente ? 0 : -180)) / 180;
            var k = destino > 0 ? t : 1 - t;   // 0 = fechado, 1 = aberto
            gsap.set(miolo, { height: alturaFechada + (alturaAberta - alturaFechada) * k });
            gsap.set(papel, { autoAlpha: k });
            if (espalhado) { gsap.set(areaLivro, { xPercent: -25 * (1 - k) }); }
          },
          fim: function (chegou) {
            sombra(movida, 0);
            if (chegou) { atual = destino; }
            virando = false; pintar();
            if (cruza) { ScrollTrigger.refresh(); }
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
          duration: .8, ease: 'power3.inOut',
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
      capa.addEventListener('click', function () { virar(1); });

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
        gsap.set([capa, papel], { clearProps: 'all' });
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

     E a logo do cabecalho em pessoa, a mesma que nasceu da lua: nao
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
  if (temLua) {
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
