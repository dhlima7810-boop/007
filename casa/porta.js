/* =========================================================
   Pizza Mia — a porta das paginas da casa

   painel.html (atendente e dono) e entrega.html (motoboy) sao paginas
   separadas, cada uma no seu endereco. As duas passam por aqui: pede usuario e
   senha, ve o papel da pessoa e so entao abre a tela.

   Esconder botao nao protege nada. O que protege e o banco: as regras de
   supabase/migrations recusam quem nao pode, mesmo que alguem mexa nesta pagina.
   ========================================================= */
(function () {
  'use strict';

  var S = window.__pizzaMiaServidor, C = window.__pizzaMiaPorta, DOMINIO = '@equipe.pizzamia.com.br';
  var sb = supabase.createClient(S.url, S.chave, { auth: { storageKey: 'pizzamia.' + C.tela, detectSessionInUrl: false } });
  var caixa = document.getElementById('casa'), eu = null, abriu = null;
  window.__pizzaMiaBanco = new Promise(function (sim) { abriu = sim; });

  function el(tag, classe, texto) {
    var e = document.createElement(tag);
    if (classe) { e.className = classe; }
    if (texto != null) { e.textContent = texto; }
    return e;
  }
  function certo(r) { if (r.error) { throw r.error; } return r.data; }

  /* ---- o banco, para a Loja ---- */
  function traduz(p) { p.em = Date.parse(p.em); p.end = p.endereco; delete p.endereco; return p; }
  function banco() {
    var avisaLoja, avisaPedidos, avisaFalha, ultima = null, gravando = 0, vez = 0, fila = Promise.resolve();
    function ver() {
      var minha = ++vez, desde = new Date(Date.now() - 36 * 3600e3).toISOString();
      return Promise.all([
        sb.from('loja').select('dados,teste').single().then(certo),
        sb.from('pedidos').select('*').or('em.gte.' + desde + ',estado.in.(novo,preparo,pronto,saiu)').order('em', { ascending: false }).limit(1000).then(certo),
        sb.from('equipe').select('ativo,papel').eq('id', eu.id).maybeSingle().then(certo)
      ]).then(function (r) {
        // resposta velha, ou de antes de uma gravacao em curso: a proxima acerta
        if (minha !== vez || gravando) { return; }
        if (!r[2] || !r[2].ativo || r[2].papel !== eu.papel) { sair(); return; }
        S.teste = r[0].teste; ultima = r[0].dados;
        avisaLoja(r[0].dados); avisaPedidos(r[1].map(traduz));
      }).catch(function () { if (minha === vez) { avisaFalha(); } });
    }
    // grava em fila, e no fim olha o que ficou valendo
    function grava(faz) {
      gravando++;
      var p = fila.then(faz);
      fila = p.catch(function () {}).then(function () { gravando--; if (!gravando) { ver(); } });
      return p;
    }
    // so o que mudou, para um aparelho nao desfazer o outro
    function mudancas(de, para) {
      var m = [];
      Object.keys(para).forEach(function (a) {
        var x = de[a], y = para[a];
        if (y === null || typeof y !== 'object') { if (x !== y) { m.push({ c: [a], v: y }); } return; }
        x = x || {};
        Object.keys(x).concat(Object.keys(y)).forEach(function (b, i, todas) {
          if (todas.indexOf(b) === i && JSON.stringify(x[b]) !== JSON.stringify(y[b])) { m.push({ c: [a, b], v: b in y ? y[b] : null }); }
        });
      });
      return m;
    }
    var junta = null;
    function jaja() { clearTimeout(junta); junta = setTimeout(ver, 250); }
    return {
      ouvir: function (l, p, f) {
        avisaLoja = l; avisaPedidos = p; avisaFalha = f; ver();
        // o aviso na hora; e, se ele cair, uma olhada a cada 15 segundos
        sb.channel('casa').on('postgres_changes', { event: '*', schema: 'public', table: 'pedidos' }, jaja)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'loja' }, jaja).subscribe();
        setInterval(ver, 15000);
        document.addEventListener('visibilitychange', function () { if (!document.hidden) { ver(); } });
        window.addEventListener('online', ver);
      },
      gravarLoja: function (c) {
        var m = mudancas(ultima, c); ultima = c;
        return m.length ? grava(function () { return sb.rpc('mexer_loja', { p: m }).then(certo); }) : Promise.resolve();
      },
      andar: function (id, para) { return grava(function () { return sb.rpc('andar_pedido', { p_id: id, p_para: para }).then(certo); }); }
    };
  }

  /* "João Moto" vira joao.moto, ao criar e ao entrar. Igual em supabase/functions/equipe */
  function arruma(t) {
    return t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
      .replace(/@.*$/, '').replace(/[^a-z0-9._-]+/g, '.').replace(/\.{2,}/g, '.').replace(/^[._-]+|[._-]+$/g, '');
  }

  /* ---- a equipe, so para o dono ---- */
  var equipe = {
    arruma: arruma,
    lista: function () { return sb.from('equipe').select('id,nome,usuario,papel,ativo').order('ativo', { ascending: false }).order('nome').then(function (r) {
      return certo(r).map(function (g) { g.usuario = g.usuario.replace(DOMINIO, ''); return g; });
    }).catch(function () { throw new Error('A lista não carregou. Confira a internet.'); }); },
    mandar: function (o) {
      return sb.functions.invoke('equipe', { body: o }).then(function (r) {
        if (!r.error) { return r.data; }
        var c = r.error.context;
        return (c && c.json ? c.json().catch(function () { return {}; }) : Promise.resolve({})).then(function (j) { var e = new Error(j.erro || 'Não deu certo. Confira a internet e tente de novo.'); e.campo = j.campo; throw e; });
      });
    }
  };

  /* ---- entrar e sair ---- */
  function sair() { sb.auth.signOut({ scope: 'local' }).catch(function () {}).then(function () { location.reload(); }); }
  function pedirSenha(recado) {
    caixa.textContent = '';
    var d = el('div', 'porta'), img = new Image(); img.src = 'assets/img/logo.jpg'; img.alt = ''; img.width = img.height = 96;
    d.appendChild(img); d.appendChild(el('h1', '', C.titulo));
    var f = el('form'), erro = el('p', 'porta__erro', recado || ''), cs = [['Usuário', 'text', 'username'], ['Senha', 'password', 'current-password']].map(function (c) {
      var l = el('label', 'p-campo'), i = el('input'); i.type = c[1]; i.autocomplete = c[2]; i.name = c[2]; i.required = true; i.autocapitalize = 'none'; i.spellcheck = false;
      l.appendChild(el('span', '', c[0])); l.appendChild(i); f.appendChild(l); return i;
    });
    var b = el('button', 'p-botao', 'Entrar'); b.type = 'submit'; f.appendChild(b); erro.setAttribute('role', 'alert'); f.appendChild(erro);
    f.addEventListener('submit', function (e) {
      e.preventDefault(); b.disabled = true; erro.textContent = '';
      var u = cs[0].value.trim().toLowerCase(); if (u.indexOf('@') < 0) { u = arruma(u); }
      sb.auth.signInWithPassword({ email: u.indexOf('@') < 0 ? u + DOMINIO : u, password: cs[1].value }).then(function (r) {
        if (r.error) {
          b.disabled = false;
          erro.textContent = r.error.status === 400 ? 'Usuário ou senha não conferem. Você tentou entrar como ' + u + '.' : r.error.status === 429 ? 'Muitas tentativas. Espere um minuto.' : 'Sem resposta. Confira a internet e tente de novo.';
          return;
        }
        entrar();
      });
    });
    d.appendChild(f); caixa.appendChild(d); cs[0].focus();
  }
  function recusa(t) { sb.auth.signOut({ scope: 'local' }).catch(function () {}).then(function () { pedirSenha(t); }); }

  function entrar() {
    sb.auth.getSession().then(function (r) {
      var s = r.data.session;
      if (!s) { pedirSenha(); return; }
      return Promise.all([sb.rpc('entrar_na_equipe').then(certo), C.tela === 'painel' ? sb.from('cardapio').select('*').order('ordem').then(certo) : []]).then(function (v) {
        var g = v[0][0];
        if (!g) { recusa('Este acesso não está liberado.'); return; }
        if (C.papeis.indexOf(g.papel) < 0) { recusa(g.papel === 'entregador' ? 'Este é o painel da pizzaria. O seu acesso é o da página de entregas.' : 'Esta página é só do motoboy. O seu acesso é o do painel.'); return; }
        eu = { id: s.user.id, papel: g.papel, nome: g.nome };
        caixa.textContent = ''; abriu(banco());
        window[C.dona].abrir(caixa, {
          servidor: true, eu: eu.id, nome: eu.nome, semana: C.semana || {}, fechar: sair, equipe: g.papel === 'dono' ? equipe : null,
          anima: !!window.gsap && !matchMedia('(prefers-reduced-motion: reduce)').matches,
          itens: v[1].map(function (i) { return { k: i.k, nome: i.nome, secao: i.secao, base: i.base, ings: i.ings, escolha: i.escolha }; })
        });
      });
    }).catch(function () {
      caixa.textContent = ''; var d = el('div', 'porta'), b = el('button', 'p-botao', 'Tentar de novo');
      d.appendChild(el('p', '', 'Sem resposta do servidor. Confira a internet.')); b.addEventListener('click', function () { location.reload(); }); d.appendChild(b); caixa.appendChild(d);
    });
  }
  window.addEventListener('load', entrar);
})();
