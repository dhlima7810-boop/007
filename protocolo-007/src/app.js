/* ===== Aplicação ===== */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const KEY = 'p007.v1';

  /* ---------- estado ---------- */
  let mem = null;
  const blank = () => ({ profile: null, done: { A: {}, B: {}, C: {} }, history: [] });
  function load() {
    if (mem) return mem;
    try { const raw = localStorage.getItem(KEY); mem = raw ? Object.assign(blank(), JSON.parse(raw)) : blank(); } catch (e) { mem = blank(); }
    return mem;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* sem persistência: segue em memória */ } }
  const S = () => load();

  /* ---------- perfil → prescrição ---------- */
  function level() {
    const p = S().profile; if (!p) return 0;
    let l = p.exp;
    if (p.age < 18 || p.age >= 60 || (p.limits && p.limits.length)) l = Math.max(0, l - 1);
    return l;
  }
  function rxText(ex) {
    const l = level(), r = ex.rx;
    const sets = r.sets[l];
    const unit = r.secs ? `${r.secs[l]} s` : `${r.reps[l]}${r.note && r.note.startsWith('por') ? '' : ''}`;
    return { sets, amount: r.secs ? r.secs[l] : r.reps[l], unit: r.secs ? 'segundos' : 'repetições', rest: r.rest, note: r.note, label: r.secs ? `${sets} × ${unit}` : `${sets} × ${r.reps[l]}${r.note === 'por perna' ? ' por perna' : ''}` };
  }
  const flagged = (ex) => { const p = S().profile; if (!p) return false; return (p.limits || []).some((x) => ex.limits.includes(x)) || (ex.ageCare && p.age >= 60); };

  /* ---------- navegação e transição ---------- */
  let current = 'opening';
  const dock = $('#dock');
  function reveal(name) {
    $$('.view').forEach((v) => { v.classList.remove('is-active', 'enter'); });
    const v = $('#' + name); v.classList.add('is-active', 'enter');
    current = name;
    const inApp = ['hq', 'mission', 'report'].includes(name);
    dock.hidden = !inApp; document.body.classList.toggle('has-dock', inApp);
    $$('.dock button[data-go]').forEach((b) => { if (b.dataset.go === name) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    window.scrollTo(0, 0);
    if (name === 'hq') renderHQ(); if (name === 'mission') renderMission(); if (name === 'report') renderReport();
    const h = v.querySelector('h1, h2'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
  }
  function go(name) {
    if (name === current) return;
    closeSheet(true);
    const wipe = $('#wipe');
    if (reduced || !wipe.animate) { reveal(name); return; }
    const o = { duration: 420, easing: 'cubic-bezier(.76,0,.24,1)', fill: 'forwards' };
    wipe.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], o).onfinish = () => {
      reveal(name);
      wipe.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 0 100%)' }], Object.assign({}, o, { duration: 520 })).onfinish = () => { wipe.getAnimations().forEach((a) => a.cancel()); wipe.style.clipPath = 'inset(0 100% 0 0)'; };
    };
  }
  $$('[data-go]').forEach((b) => b.addEventListener('click', () => go(b.dataset.go)));

  let toastT = 0;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600); }

  /* ---------- abertura ---------- */
  const card = $('#titleCard'), skipBtn = $('#skipBtn');
  function showTitle() { card.classList.add('show'); skipBtn.hidden = true; $('#startBtn').focus({ preventScroll: true }); }
  Opening.init($('#stage'), (skipped) => { showTitle(); });
  if (reduced) { Opening.still(Opening.T.title + 1); showTitle(); } else { Opening.play(); }
  skipBtn.addEventListener('click', () => Opening.skip());
  addEventListener('keydown', (e) => { if (current === 'opening' && !Opening.isDone() && (e.key === 'Escape' || e.key === 'Enter')) Opening.skip(); });
  $('#startBtn').addEventListener('click', () => { Opening.stop(); go(S().profile ? 'hq' : 'profile'); });

  /* ---------- identificação ---------- */
  const form = $('#profileForm');
  function ageNotice() {
    const a = Number($('#fAge').value), n = $('#ageNotice');
    let msg = '';
    if (a && a < 18) msg = 'Menor de 18: treine com a ciência de um responsável e sem exagerar na carga.';
    else if (a >= 60) msg = 'Aos 60 ou mais, o programa reduz o volume e destaca as versões mais suaves.';
    n.hidden = !msg; n.textContent = msg;
  }
  $('#fAge').addEventListener('input', ageNotice);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const age = parseInt($('#fAge').value, 10), err = $('#eAge');
    if (!age || age < 12 || age > 90) {
      err.textContent = !age ? 'Informe sua idade.' : age < 12 ? 'O programa é para quem tem 12 anos ou mais.' : 'Confira a idade informada.';
      $('#fAge').setAttribute('aria-invalid', 'true'); $('#fAge').focus(); return;
    }
    err.textContent = ''; $('#fAge').removeAttribute('aria-invalid');
    const val = (id) => { const v = parseInt($(id).value, 10); return Number.isFinite(v) ? v : null; };
    S().profile = {
      code: ($('#fCode').value.trim() || 'Agente').slice(0, 14), age,
      height: val('#fHeight'), weight: val('#fWeight'),
      exp: parseInt(form.elements.exp.value, 10),
      limits: $$('input[name="limit"]:checked').map((i) => i.value)
    };
    save(); go('hq');
  });
  $('#editProfile').addEventListener('click', () => {
    const p = S().profile; if (p) { $('#fCode').value = p.code === 'Agente' ? '' : p.code; $('#fAge').value = p.age; $('#fHeight').value = p.height || ''; $('#fWeight').value = p.weight || ''; form.elements.exp.value = String(p.exp); $$('input[name="limit"]').forEach((i) => { i.checked = (p.limits || []).includes(i.value); }); ageNotice(); }
    go('profile');
  });

  /* ---------- progresso ---------- */
  const dossierById = (id) => DOSSIERS.find((d) => d.id === id);
  const doneCount = (d) => d.ex.filter((k) => S().done[d.id][k]).length;
  function lastWeek() { const cut = Date.now() - 7 * 864e5; return S().history.filter((h) => new Date(h.d).getTime() >= cut); }
  function nextDossier() {
    const hist = S().history;
    const last = {}; hist.forEach((h) => { last[h.dossier] = new Date(h.d).getTime(); });
    // continuar um dossiê já iniciado, senão o menos recente
    const started = DOSSIERS.find((d) => doneCount(d) > 0 && doneCount(d) < d.ex.length);
    if (started) return started;
    return DOSSIERS.slice().sort((a, b) => (last[a.id] || 0) - (last[b.id] || 0))[0];
  }
  const fmtDay = (iso) => { const d = new Date(iso); return { day: String(d.getDate()).padStart(2, '0'), text: d.toLocaleDateString('pt-BR', { weekday: 'long' }) + ', ' + d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '') }; };

  function weekBar(el, n) {
    el.innerHTML = [0, 1, 2].map((i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('');
    el.setAttribute('aria-label', `${Math.min(n, 3)} de 3 missões na semana`);
  }

  /* ---------- central ---------- */
  function renderHQ() {
    const p = S().profile, wk = lastWeek().length, nd = nextDossier(), dn = doneCount(nd);
    $('#hqWho').textContent = `Agente ${p.code} · credencial ativa`;
    const nm = $('#nextMission');
    nm.dataset.letter = nd.id;
    nm.innerHTML = `
      <h3>Dossiê ${nd.id}<br>${nd.name}</h3>
      <p class="sub">${nd.sub}</p>
      <p class="meta"><span>${nd.ex.length} exercícios</span><span>≈ ${nd.min} min</span><span>${dn ? dn + ' concluído' + (dn > 1 ? 's' : '') : 'sem equipamento'}</span></p>
      <button class="btn btn-gold" type="button" data-open="${nd.id}"><span>${dn ? 'Continuar missão' : 'Iniciar missão'}</span><svg class="ic"><use href="#i-arrow"/></svg></button>`;
    $('[data-open]', nm).addEventListener('click', () => { carouselIndex = DOSSIERS.indexOf(nd); go('mission'); });
    const seed = (S().history.length + p.age) % 4;
    const lvlNote = level() < p.exp ? ' Volume ajustado ao seu perfil.' : '';
    $('#briefVale').innerHTML = `<div class="insignia" data-letter="V"></div><div><strong>Dir. Vale · Operações</strong><p>${DIRECTOR[seed]}${lvlNote}</p></div>`;
    $('#briefLira').innerHTML = `<div class="insignia" data-letter="L"></div><div><strong>Ag. Lira · Inteligência</strong><p>${INTEL[(seed + 1) % 4]}</p></div>`;
    $('#weekText').textContent = wk ? `${wk} de 3 missões nos últimos 7 dias` : 'Nenhuma missão nos últimos 7 dias. A primeira é a mais importante.';
    weekBar($('#weekBar'), wk);
  }

  /* ---------- missão: carrossel ---------- */
  let carouselIndex = 0;
  const track = $('#track'), carousel = $('#carousel');
  function exRow(d, key) {
    const ex = EXERCISES[key], r = rxText(ex), done = !!S().done[d.id][key];
    return `<li><button class="ex-row${done ? ' done' : ''}" type="button" data-d="${d.id}" data-k="${key}" aria-label="${ex.name}, ${r.label}${done ? ', concluído' : ''}. Abrir ficha">
      <span><span class="nm">${ex.name}</span><span class="rx">${r.label} · descanso ${r.rest} s${flagged(ex) ? ' · versão ajustada sugerida' : ''}</span></span>
      <span class="tick"><svg class="ic"><use href="#i-check"/></svg></span></button></li>`;
  }
  function panel(d) {
    const n = doneCount(d), tot = d.ex.length;
    return `<section class="panel" role="tabpanel" id="panel-${d.id}" aria-label="Dossiê ${d.id}" data-d="${d.id}">
      <div class="panel-split">
        <div class="panel-head"><h3>Dossiê ${d.id}<br>${d.name}</h3><p>${d.sub}</p><p class="warm"><b>Aquecimento · 3 min.</b> ${d.warm}</p></div>
        <div>
          <ul class="ex-list">${d.ex.map((k) => exRow(d, k)).join('')}</ul>
          <div class="panel-foot">
            <div class="progress"><div class="lbl"><span>Progresso do dossiê</span><span>${n} de ${tot}</span></div><div class="bar"><i style="transform:scaleX(${n / tot})"></i></div></div>
            <button class="btn ${n ? 'btn-gold' : 'btn-ghost'} end-btn" type="button" data-end="${d.id}" ${n ? '' : 'disabled'}><span>Encerrar missão</span></button>
          </div>
        </div>
      </div></section>`;
  }
  function renderMission() {
    track.innerHTML = DOSSIERS.map(panel).join('');
    $('#dTabs').innerHTML = DOSSIERS.map((d, i) => `<button type="button" role="tab" aria-selected="${i === carouselIndex}" data-i="${i}" aria-controls="panel-${d.id}">Dossiê ${d.id}</button>`).join('');
    $('#dDots').innerHTML = DOSSIERS.map(() => '<i></i>').join('');
    setIndex(carouselIndex, true);
  }
  function setIndex(i, instant) {
    carouselIndex = Math.max(0, Math.min(DOSSIERS.length - 1, i));
    track.classList.toggle('no-anim', !!instant || reduced);
    track.style.transform = `translateX(${-carouselIndex * 100}%)`;
    $$('#dTabs button').forEach((b, k) => b.setAttribute('aria-selected', String(k === carouselIndex)));
    $$('#dDots i').forEach((d, k) => d.classList.toggle('on', k === carouselIndex));
    $$('.panel', track).forEach((p, k) => { p.inert = k !== carouselIndex; p.setAttribute('aria-hidden', String(k !== carouselIndex)); });
    $('#prevD').disabled = carouselIndex === 0; $('#nextD').disabled = carouselIndex === DOSSIERS.length - 1;
  }
  $('#dTabs').addEventListener('click', (e) => { const b = e.target.closest('button[data-i]'); if (b) setIndex(+b.dataset.i); });
  $('#prevD').addEventListener('click', () => setIndex(carouselIndex - 1));
  $('#nextD').addEventListener('click', () => setIndex(carouselIndex + 1));
  addEventListener('keydown', (e) => {
    if (current !== 'mission' || sheetOpen || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
    if (e.key === 'ArrowLeft') setIndex(carouselIndex - 1); if (e.key === 'ArrowRight') setIndex(carouselIndex + 1);
  });
  // deslizar com o dedo (ou arrastar com o mouse)
  (() => {
    let sx = 0, sy = 0, dx = 0, id = null, lock = null, moved = false;
    carousel.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && e.button !== 0) return; id = e.pointerId; sx = e.clientX; sy = e.clientY; dx = 0; lock = null; moved = false; });
    carousel.addEventListener('pointermove', (e) => {
      if (e.pointerId !== id) return;
      const mx = e.clientX - sx, my = e.clientY - sy;
      if (!lock) { if (Math.abs(mx) > 8 || Math.abs(my) > 8) lock = Math.abs(mx) > Math.abs(my) ? 'x' : 'y'; else return; }
      if (lock !== 'x') return;
      if (!moved) { moved = true; try { carousel.setPointerCapture(id); } catch (_) {} carousel.classList.add('dragging'); track.classList.add('no-anim'); }
      dx = mx;
      const edge = (carouselIndex === 0 && dx > 0) || (carouselIndex === DOSSIERS.length - 1 && dx < 0);
      const pct = (edge ? dx * 0.3 : dx) / carousel.clientWidth * 100;
      track.style.transform = `translateX(${-carouselIndex * 100 + pct}%)`;
    });
    const end = (e) => {
      if (e.pointerId !== id) return; id = null;
      carousel.classList.remove('dragging'); track.classList.remove('no-anim');
      if (moved) { const th = Math.min(90, carousel.clientWidth * 0.18); setIndex(carouselIndex + (dx < -th ? 1 : dx > th ? -1 : 0)); suppressClick = true; setTimeout(() => { suppressClick = false; }, 60); }
      moved = false;
    };
    carousel.addEventListener('pointerup', end); carousel.addEventListener('pointercancel', end);
  })();
  let suppressClick = false;
  track.addEventListener('click', (e) => {
    if (suppressClick) { e.preventDefault(); return; }
    const row = e.target.closest('.ex-row'); if (row) { openSheet(row.dataset.d, row.dataset.k, row); return; }
    const end = e.target.closest('[data-end]'); if (end) endMission(end.dataset.end);
  });

  function endMission(id) {
    const d = dossierById(id), n = doneCount(d);
    if (!n) return;
    S().history.unshift({ d: new Date().toISOString(), dossier: id, done: n, total: d.ex.length });
    S().history = S().history.slice(0, 60);
    S().done[id] = {}; save();
    lastDebrief = { id, n, total: d.ex.length };
    go('report');
  }
  let lastDebrief = null;

  /* ---------- ficha do exercício ---------- */
  const sheet = $('#sheet'), scrim = $('#scrim');
  let sheetOpen = false, cur = { d: null, k: null }, player = null, lastFocus = null;
  function openSheet(did, key, from) {
    cur = { d: did, k: key }; lastFocus = from || document.activeElement;
    fillSheet();
    sheet.hidden = false; scrim.hidden = false; void sheet.offsetWidth;
    sheet.classList.add('show'); scrim.classList.add('show'); sheetOpen = true;
    document.body.style.overflow = 'hidden';
    $('#sheetClose').focus({ preventScroll: true });
    startDemo();
  }
  function closeSheet(instant) {
    if (!sheetOpen) return; sheetOpen = false;
    if (player) { player.stop(); player = null; }
    sheet.classList.remove('show'); scrim.classList.remove('show');
    document.body.style.overflow = '';
    const fin = () => { sheet.hidden = true; scrim.hidden = true; };
    if (instant || reduced) fin(); else setTimeout(fin, 520);
    if (lastFocus && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
  }
  function fillSheet() {
    const d = dossierById(cur.d), ex = EXERCISES[cur.k], r = rxText(ex);
    $('#exName').textContent = ex.name; $('#exGoal').textContent = ex.goal;
    $('#exRx').innerHTML = `<div><b>${r.sets}</b><span>séries</span></div><div><b>${r.amount}</b><span>${r.unit}${r.note === 'por perna' ? ' por perna' : ''}</span></div><div><b>${r.rest} s</b><span>descanso</span></div>`;
    const af = $('#altFirst');
    if (flagged(ex)) { af.hidden = false; af.innerHTML = `<b>Recomendado para o seu perfil:</b> ${ex.alt}`; } else af.hidden = true;
    $('#exSteps').innerHTML = ex.steps.map((s) => `<li>${s}</li>`).join('');
    $('#exCautions').innerHTML = ex.cautions.map((s) => `<li>${s}</li>`).join('');
    $('#exAlt').innerHTML = `<b>Alternativa mais leve.</b> ${ex.alt} <br><span style="color:var(--ivory-dim);font-size:.85rem">${ex.muscles}. Dor aguda, tontura ou falta de ar: pare e descanse.</span>`;
    const idx = d.ex.indexOf(cur.k);
    $('#exPrev').disabled = idx === 0; $('#exNext').disabled = idx === d.ex.length - 1;
    syncDone();
    $('#sheetBody').scrollTop = 0;
  }
  function syncDone() {
    const done = !!S().done[cur.d][cur.k], b = $('#exDone');
    b.setAttribute('aria-pressed', String(done));
    $('span', b).textContent = done ? 'Concluído' : 'Marcar como concluído';
  }
  function startDemo() {
    const ex = EXERCISES[cur.k], cv = $('#demo'), vid = $('#demoVideo'), tg = $('#demoToggle');
    if (player) player.stop();
    if (ex.video) { cv.hidden = true; vid.hidden = false; vid.src = ex.video; tg.hidden = true; $('#demoNote').textContent = ''; return; }
    vid.hidden = true; vid.removeAttribute('src'); cv.hidden = false; tg.hidden = false;
    $('#demoNote').textContent = ex.fast ? 'Ritmo rápido' : ex.hold ? 'Posição mantida' : 'Ritmo controlado';
    player = Figure.player(cv, ex);
    if (reduced) { player.still(1); setToggle(false); player.toggle(); } else { player.start(); setToggle(true); }
  }
  function setToggle(playing) {
    const b = $('#demoToggle'); b.setAttribute('aria-label', playing ? 'Pausar demonstração' : 'Reproduzir demonstração');
    $('use', b).setAttribute('href', playing ? '#i-pause' : '#i-play');
  }
  $('#demoToggle').addEventListener('click', () => { if (player) setToggle(player.toggle()); });
  $('#sheetClose').addEventListener('click', () => closeSheet());
  scrim.addEventListener('click', () => closeSheet());
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && sheetOpen) closeSheet(); });
  $('#exDone').addEventListener('click', () => {
    const m = S().done[cur.d]; if (m[cur.k]) delete m[cur.k]; else m[cur.k] = true;
    save(); syncDone();
    const row = $(`.ex-row[data-d="${cur.d}"][data-k="${cur.k}"]`, track); if (row) row.classList.toggle('done', !!m[cur.k]);
    refreshPanel(cur.d);
    if (m[cur.k]) { const d = dossierById(cur.d); toast(doneCount(d) === d.ex.length ? 'Dossiê completo. Encerre a missão para registrar.' : 'Exercício registrado.'); }
  });
  function refreshPanel(id) {
    const d = dossierById(id), p = $(`.panel[data-d="${id}"]`, track); if (!p) return;
    const n = doneCount(d), tot = d.ex.length;
    $('.progress .lbl span:last-child', p).textContent = `${n} de ${tot}`;
    $('.bar i', p).style.transform = `scaleX(${n / tot})`;
    const eb = $('.end-btn', p); eb.disabled = !n; eb.classList.toggle('btn-gold', !!n); eb.classList.toggle('btn-ghost', !n);
  }
  function step(dir) {
    const d = dossierById(cur.d), i = d.ex.indexOf(cur.k) + dir; if (i < 0 || i >= d.ex.length) return;
    cur.k = d.ex[i]; fillSheet(); startDemo();
  }
  $('#exPrev').addEventListener('click', () => step(-1)); $('#exNext').addEventListener('click', () => step(1));
  // deslizar na ficha para trocar de exercício
  (() => {
    let sx = 0, sy = 0, on = false;
    const body = $('#sheetBody');
    body.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; on = true; }, { passive: true });
    body.addEventListener('touchend', (e) => { if (!on) return; on = false; const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6) step(dx < 0 ? 1 : -1); }, { passive: true });
  })();
  // prender o foco dentro da ficha
  sheet.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const f = $$('button:not([disabled]), [href], video[controls]', sheet).filter((x) => !x.hidden && x.offsetParent !== null); if (!f.length) return;
    const a = f[0], z = f[f.length - 1];
    if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  });

  /* ---------- relatório ---------- */
  function renderReport() {
    const p = S().profile, h = S().history, wk = lastWeek();
    $('#reportWho').textContent = `Agente ${p.code}`;
    const deb = $('#debrief');
    if (lastDebrief) {
      const full = lastDebrief.n === lastDebrief.total;
      deb.hidden = false;
      deb.innerHTML = `<strong>Dir. Vale · Relatório da missão</strong>${full ? `Dossiê ${lastDebrief.id} concluído por inteiro, Agente ${p.code}. Missão cumprida.` : `Dossiê ${lastDebrief.id} registrado com ${lastDebrief.n} de ${lastDebrief.total} exercícios. Completa o resto na próxima, sem pressa.`}`;
      lastDebrief = null;
    } else deb.hidden = true;
    $('#rBig').innerHTML = `${wk.length} <small>${wk.length === 1 ? 'missão encerrada' : 'missões encerradas'} nos últimos 7 dias. Meta: 3.</small>`;
    weekBar($('#rBar'), wk.length);
    $('#rProg').innerHTML = DOSSIERS.map((d) => { const n = doneCount(d); return `<li><div class="lbl"><b>Dossiê ${d.id} · ${d.name}</b><span>${n} de ${d.ex.length}</span></div><div class="bar"><i style="transform:scaleX(${n / d.ex.length})"></i></div></li>`; }).join('');
    $('#rHistory').innerHTML = h.length ? h.slice(0, 12).map((x) => { const f = fmtDay(x.d); return `<li><span class="d">${f.day}</span><span class="t">${f.text} · Dossiê ${x.dossier}</span><span class="n">${x.done}/${x.total}</span></li>`; }).join('') : '<li class="empty">Nenhuma missão registrada ainda. Quando você encerrar a primeira, ela aparece aqui.</li>';
  }
  let wipeArmed = false;
  $('#wipeData').addEventListener('click', (e) => {
    const b = e.currentTarget;
    if (!wipeArmed) { wipeArmed = true; b.textContent = 'Toque de novo para confirmar'; setTimeout(() => { wipeArmed = false; b.textContent = 'Apagar meus dados'; }, 4000); return; }
    wipeArmed = false; b.textContent = 'Apagar meus dados';
    mem = blank(); try { localStorage.removeItem(KEY); } catch (_) {}
    go('opening'); setTimeout(() => location.reload(), 900);
  });

  /* ---------- início ---------- */
  window.__p007 = { go, S, Opening, Figure, openSheet };
  // dados já existentes: a abertura continua sendo a porta de entrada
})();
