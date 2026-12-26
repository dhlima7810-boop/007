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
    const tab = TAB_OF[name];
    if (TABS.includes(name)) lastTab = name;
    dock.hidden = !tab; document.body.classList.toggle('has-dock', !!tab);
    $$('.dock button[data-go]').forEach((b) => { if (b.dataset.go === tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    window.scrollTo(0, 0);
    if (name !== 'exercise') stopDemo(); if (name !== 'run') stopRun(); if (name === 'run') renderRun(); if (name === 'plan') renderPlan(); if (name === 'central') renderCentral(); if (name === 'library') renderLibrary(); if (name === 'progress') renderProgress(); if (name === 'agent') renderAgent(); if (name === 'settings') renderSettings(); if (name === 'trainings') renderTrainings(); if (name === 'workout') renderWorkout(); if (name === 'exercise') renderExercise(); if (name === 'hq') renderHQ(); if (name === 'mission') renderMission(); if (name === 'report') renderReport();
    const h = v.querySelector('h1, h2'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
  }
  // navegação: durante a transição, o último destino pedido é o que vale
  let navTo = null, navBusy = false;
  function go(name) {
    if (navBusy) { navTo = name; return; }
    if (name === current) return;
    closeSheet(true);
    const wipe = $('#wipe');
    if (reduced || !wipe.animate) { reveal(name); return; }
    navBusy = true; navTo = name;
    const o = { duration: 420, easing: 'cubic-bezier(.76,0,.24,1)', fill: 'forwards' };
    wipe.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], o).onfinish = () => {
      if (navTo !== current) reveal(navTo);
      wipe.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 0 100%)' }], Object.assign({}, o, { duration: 520 })).onfinish = () => {
        wipe.getAnimations().forEach((a) => a.cancel()); wipe.style.clipPath = 'inset(0 100% 0 0)';
        navBusy = false;
        if (navTo !== current) go(navTo);
      };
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
  $('#startBtn').addEventListener('click', () => { Opening.stop(); if (st2().plan) go('central'); else startOnboard(); });

  /* ---------- recrutamento: perguntas, uma por tela ---------- */
  const KEY2 = 'p007.v2';
  let st = null;
  function st2() {
    if (st) return st;
    try { st = JSON.parse(localStorage.getItem(KEY2)) || {}; } catch (e) { st = {}; }
    return st;
  }
  function save2() { try { localStorage.setItem(KEY2, JSON.stringify(st)); } catch (e) { /* segue em memória */ } }

  const obForm = $('#obForm'), steps = $$('.ob-step', obForm);
  let obI = 0;
  function obShow(i, dir) {
    obI = Math.max(0, Math.min(steps.length - 1, i));
    steps.forEach((s, k) => { s.hidden = k !== obI; s.classList.remove('from-left', 'from-right'); });
    const cur = steps[obI];
    if (!reduced && dir) { void cur.offsetWidth; cur.classList.add(dir > 0 ? 'from-right' : 'from-left'); }
    $('#obFill').style.transform = `scaleX(${(obI + 1) / steps.length})`;
    $('#obCount').textContent = `${obI + 1} de ${steps.length}`;
    $('span', $('#obNext')).textContent = obI === steps.length - 1 ? 'Gerar meu plano' : 'Avançar';
    const f = cur.querySelector('input:checked, input:not([type=radio]):not([type=checkbox])') || cur.querySelector('input');
    if (f && dir) setTimeout(() => f.focus({ preventScroll: true }), 30);
  }
  function ageNotice() {
    const a = Number($('#fAge').value), n = $('#ageNotice');
    let msg = '';
    if (a >= 12 && a < 18) msg = 'Menor de 18: treine com a ciência de um responsável e sem exagerar.';
    else if (a >= 60 && a <= 90) msg = 'A partir de 60, o plano começa com versões mais suaves e aquecimento mais longo.';
    n.hidden = !msg; n.textContent = msg;
  }
  const num = (id) => { const v = parseInt($(id).value, 10); return Number.isFinite(v) ? v : null; };
  const err = (id, msg, field) => { $(id).textContent = msg; if (field) { field.setAttribute('aria-invalid', 'true'); field.focus(); } return false; };
  const clear = (id, ...fields) => { $(id).textContent = ''; fields.forEach((f) => f.removeAttribute('aria-invalid')); return true; };
  function validate(name) {
    if (name === 'age') {
      const a = num('#fAge'), f = $('#fAge');
      if (!a) return err('#eAge', 'Informe sua idade.', f);
      if (a < 12) return err('#eAge', 'O programa é para quem tem 12 anos ou mais.', f);
      if (a > 90) return err('#eAge', 'Confira a idade informada.', f);
      return clear('#eAge', f);
    }
    if (name === 'body') {
      const h = num('#fHeight'), w = num('#fWeight');
      if (h !== null && (h < 100 || h > 230)) return err('#eBody', 'Altura entre 100 e 230 cm, ou deixe em branco.', $('#fHeight'));
      if (w !== null && (w < 30 || w > 250)) return err('#eBody', 'Peso entre 30 e 250 kg, ou deixe em branco.', $('#fWeight'));
      return clear('#eBody', $('#fHeight'), $('#fWeight'));
    }
    if (name === 'days') {
      const n = dayVals().length;
      if (n < 2) return err('#eDays', 'Escolha pelo menos 2 dias.');
      if (n > 6) return err('#eDays', 'Deixe pelo menos 1 dia de descanso.');
      return clear('#eDays');
    }
    return true;
  }
  const dayVals = () => $$('#fDays input:checked').map((i) => +i.value);
  function daysCount() { const n = dayVals().length; $('#daysCount').textContent = n === 1 ? '1 dia escolhido' : `${n} dias escolhidos`; }
  $('#fDays').addEventListener('change', () => { daysCount(); if ($('#eDays').textContent) validate('days'); });
  $('#fAge').addEventListener('input', ageNotice);
  $$('[data-step-age]').forEach((b) => b.addEventListener('click', () => {
    const f = $('#fAge'); f.value = Math.max(12, Math.min(90, (num('#fAge') || 30) + Number(b.dataset.stepAge))); ageNotice(); clear('#eAge', f);
  }));
  $('#codeIdeas').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { $('#fCode').value = b.textContent; $('#fCode').focus(); } });
  $('#fCares').addEventListener('change', (e) => {
    const none = $('#careNone');
    if (e.target === none && none.checked) $$('#fCares input').forEach((i) => { if (i !== none) i.checked = false; });
    else if (e.target !== none) none.checked = !$$('#fCares input').some((i) => i !== none && i.checked);
  });
  $('#obBack').addEventListener('click', () => { if (obI === 0) go(st2().plan ? 'plan' : 'opening'); else obShow(obI - 1, -1); });
  obForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validate(steps[obI].dataset.step)) return;
    if (obI < steps.length - 1) { obShow(obI + 1, 1); return; }
    const val = (n) => obForm.elements[n].value;
    const profile = {
      code: ($('#fCode').value.trim() || 'Agente').slice(0, 14), age: num('#fAge'),
      height: num('#fHeight'), weight: num('#fWeight'),
      exp: +val('exp'), goal: val('goal'), days: dayVals(), minutes: +val('minutes'),
      cares: $$('#fCares input:checked').map((i) => i.value).filter((v) => v !== 'none'),
      space: val('space'), jump: val('jump') === '1'
    };
    const s = st2(); s.profile = profile; s.plan = Planner.generate(profile); save2();
    planTab = 0; go('plan');
  });
  function fillOnboard() {
    const p = st2().profile; if (!p) return;
    $('#fCode').value = p.code === 'Agente' ? '' : p.code; $('#fAge').value = p.age;
    $('#fHeight').value = p.height || ''; $('#fWeight').value = p.weight || '';
    ['exp', 'goal', 'minutes', 'space'].forEach((n) => { obForm.elements[n].value = String(p[n]); });
    obForm.elements.jump.value = p.jump ? '1' : '0';
    $$('#fDays input').forEach((i) => { i.checked = p.days.includes(+i.value); });
    $$('#fCares input').forEach((i) => { i.checked = i.value === 'none' ? !p.cares.length : p.cares.includes(i.value); });
    ageNotice();
  }
  function startOnboard() { fillOnboard(); daysCount(); obShow(0); go('onboard'); }
  obShow(0); daysCount();

  /* ---------- plano gerado ---------- */
  let planTab = 0;
  const ORDER = ['A', 'B', 'AB', 'C', 'D'];
  function renderPlan() {
    { const s0 = st2(); if (s0.plan && s0.plan.custom && s0.plan.v < 3) { s0.plan = Combinado.build(); save2(); } }
    const { profile: p, plan } = st2(); if (!plan) return;
    const keys = ORDER.filter((k) => plan.workouts[k]);
    const code = p && p.code ? `, Agente ${p.code}` : '';
    $('#planTitle').textContent = plan.custom ? `Plano completo${code}` : `Seu plano${code}`;
    const lvl = ['', 'leve', 'intermediário', 'avançado'][plan.level];
    $('#planLede').textContent = plan.custom
      ? `${keys.length} treinos: o seu treino com o melhor do plano gerado · cerca de ${plan.minutes} min cada.`
      : `${keys.length} treinos montados para você · nível ${lvl} · ${plan.minutes} min por treino · fase 1 de 3.`;
    $('#useCombined').hidden = !!plan.custom;
    $('#planWeek').innerHTML = Planner.DAY_SHORT.map((d, i) => {
      const x = plan.week.find((w) => w.day === i);
      return `<li class="${x ? 'on' : ''}"><span class="wd">${d}</span>${x ? x.keys.map((k) => `<b class="${k === 'D' ? 'opt' : ''}">${k === 'AB' ? 'A+B' : k}</b>`).join('') + `<small class="wt">${timeTxt()}</small>` : (plan.light && plan.light.includes(i) ? '<span class="rest">leve</span>' : '<span class="rest"><span aria-hidden="true">—</span><span class="sr-only">descanso</span></span>')}</li>`;
    }).join('');
    $('#planNotes').innerHTML = plan.notes.map((n) => `<li>${n}</li>`).join('');
    $('#planTabs').innerHTML = keys.map((k, i) => {
      const w = plan.workouts[k];
      return `<button type="button" role="tab" id="pt-${k}" aria-controls="pc-${k}" aria-selected="${i === planTab}" tabindex="${i === planTab ? 0 : -1}"><span class="lt">${k === 'AB' ? 'A+B' : k}</span><span class="nm">${w.name}</span></button>`;
    }).join('');
    $('#planCards').innerHTML = keys.map((k, i) => {
      const w = plan.workouts[k];
      const row = (it) => `<li><span class="nm">${it.name}</span><span class="dose">${Planner.doseText(it, w)}</span>${it.why ? `<span class="why">${it.why}</span>` : ''}<span class="mus">${it.muscles}</span></li>`;
      return `<article class="wcard" role="tabpanel" id="pc-${k}" aria-labelledby="pt-${k}" ${i === planTab ? '' : 'hidden'}>
        <header><p class="wk">Treino ${k === 'AB' ? 'A+B' : k}${w.optional ? ' · opcional' : ''}</p><h3>${w.name}</h3><p class="focus">${w.focus}</p>
          <p class="meta"><span>≈ ${w.minutes} min</span><span>${w.items.length} exercícios</span></p></header>
        <p class="fmt">${Planner.formatText(w)}</p>
        <p class="warm"><b>Aquecimento · ${w.warm} min</b> ${w.warmText || 'Marcha no lugar, círculos de ombros e de quadril, gato-e-vaca.'}</p>
        <ol class="wlist">${w.items.map(row).join('')}</ol>
        ${w.finisher ? `<p class="fin-t">${w.finisher.label} · 1 volta</p><ol class="wlist">${w.finisher.items.map(row).join('')}</ol>` : ''}
        <p class="warm"><b>Volta à calma · ${w.cool} min</b> ${w.coolText || 'Respiração lenta e alongamento das partes trabalhadas.'}</p>
        <button class="btn btn-gold" type="button" data-open-w="${k}"><span>Abrir treino ${k === 'AB' ? 'A+B' : k}</span><svg class="ic"><use href="#i-arrow"/></svg></button>
      </article>`;
    }).join('');
  }
  function setPlanTab(i, focus) {
    const tabs = $$('#planTabs button'); planTab = (i + tabs.length) % tabs.length;
    tabs.forEach((b, k) => { const on = k === planTab; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
    $$('#planCards .wcard').forEach((c, k) => { c.hidden = k !== planTab; });
    if (focus) tabs[planTab].focus();
  }
  $('#planTabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setPlanTab($$('#planTabs button').indexOf(b)); });
  $('#planTabs').addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); setPlanTab(planTab + 1, true); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); setPlanTab(planTab - 1, true); }
  });
  $('#redo').addEventListener('click', startOnboard);
  function useCombined() {
    const s = st2(); s.plan = Combinado.build(); planTab = 0;
    const code = $('#fCode').value.trim();
    if (code) s.profile = Object.assign({}, s.profile || {}, { code });
    save2();
    toast('Plano completo ativado.'); go('plan'); if (current === 'plan') renderPlan();
  }
  $('#useCombined').addEventListener('click', useCombined);
  $('#obCombined').addEventListener('click', useCombined);
  let wipe2 = false;
  $('#wipePlan').addEventListener('click', (e) => {
    const b = e.currentTarget;
    if (!wipe2) { wipe2 = true; b.textContent = 'Toque de novo para confirmar'; setTimeout(() => { wipe2 = false; b.textContent = 'Apagar meus dados'; }, 4000); return; }
    st = {}; try { localStorage.removeItem(KEY2); } catch (_) {}
    location.reload();
  });
  $('#editProfile').addEventListener('click', startOnboard);

  /* ---------- treinos, treino e exercício ---------- */
  const BANK_BY = Object.fromEntries(BANK.concat(EXTRA_BANK).map((e) => [e.id, e]));
  const label = (k) => (k === 'AB' ? 'A+B' : k);
  const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  function doneMap() {
    const s = st2();
    if (!s.done || s.done.day !== todayStr()) s.done = { day: todayStr(), items: {} };
    return s.done.items;
  }
  // monta qualquer treino (do plano ou extra) num formato único
  function getW(key) {
    const plan = st2().plan;
    if (plan && plan.workouts[key]) {
      const w = plan.workouts[key];
      const items = w.items.map((it) => ({ ...it }));
      if (w.finisher) w.finisher.items.forEach((it) => items.push({ ...it, finisher: true, sets: 1 }));
      return { key, title: `Treino ${label(key)} · ${w.name}`, warmText: w.warmText, coolText: w.coolText, short: w.name, letter: label(key), focus: w.focus, minutes: w.minutes, fmt: Planner.formatText(w), warm: w.warm, cool: w.cool, sets: w.sets, rest: w.rest, format: w.format, optional: w.optional, items, raw: w };
    }
    if (EXTRAS[key]) {
      const x = EXTRAS[key];
      return { key, title: x.name, short: x.name, letter: '', focus: x.focus, minutes: x.minutes, fmt: 'Uma vez cada, no seu ritmo', warm: 0, cool: 0, sets: 1, rest: 10, format: 'circuit', extra: true,
        items: x.items.map(([id, name, secs, side]) => ({ id, name, secs, side: !!side })) };
    }
    if (key === 'biblioteca') {
      return { key, title: 'Biblioteca', short: 'Biblioteca', letter: '', focus: '', minutes: 0, fmt: '', warm: 0, cool: 0, sets: 1, rest: 0, format: 'circuit', extra: true, library: true,
        items: libItems().map((x) => ({ id: x.id, name: x.name, muscles: x.muscles })) };
    }
    if (key === 'rapido' && plan) {
      const src = (k, n) => (plan.workouts[k] ? plan.workouts[k].items.slice(0, n) : []);
      const items = [].concat(src(plan.workouts.A ? 'A' : 'AB', 2), src(plan.workouts.B ? 'B' : 'AB', plan.workouts.B ? 2 : 0), src('C', 2))
        .filter((it, i, a) => a.findIndex((y) => y.id === it.id) === i)
        .map((it) => ({ ...it, reps: undefined, secs: 30 }));
      return { key, title: 'Treino rápido · 10 min', short: 'Treino rápido', letter: '', focus: 'Para os dias corridos: um pouco de tudo, em circuito', minutes: 10, fmt: 'Circuito · 2 voltas · 30 s por exercício · 15 s de descanso', warm: 1, cool: 1, sets: 2, rest: 15, format: 'circuit', extra: true, items };
    }
    return null;
  }
  function doseOf(it, w) {
    if (w.extra) return it.secs ? `${it.secs} s${it.side ? ' por lado' : ''}` : '';
    return Planner.doseText(it, w.raw || w);
  }
  const doneCount2 = (w) => w.items.filter((it) => doneMap()[`${w.key}:${it.id}`]).length;

  function tCard(w, letter) {
    const n = doneCount2(w);
    return `<li><button type="button" class="tcard" data-w="${w.key}">
      <span class="tl">${letter || '+'}</span>
      <span class="tb"><b>${w.short}${w.optional ? ' · opcional' : ''}</b><small>${w.focus}</small>
      <em>≈ ${w.minutes} min · ${w.items.length} exercícios${n ? ` · ${n} feito${n > 1 ? 's' : ''} hoje` : ''}</em></span>
      <svg class="ic"><use href="#i-right"/></svg></button></li>`;
  }
  function renderTrainings() {
    const plan = st2().plan; if (!plan) return;
    $('#tList').innerHTML = ORDER.filter((k) => plan.workouts[k]).map((k) => tCard(getW(k), label(k))).join('');
    $('#xList').innerHTML = ['aquecimento', 'alongamento', 'rapido'].map((k) => tCard(getW(k), '')).join('');
  }
  let curW = null, curI = 0, xPlayer = null;
  function openWorkout(key) { curW = key; go('workout'); }
  $('#trainings').addEventListener('click', (e) => { const b = e.target.closest('[data-w]'); if (b) openWorkout(b.dataset.w); });
  $('#planCards').addEventListener('click', (e) => { const b = e.target.closest('[data-open-w]'); if (b) openWorkout(b.dataset.openW); });

  function renderWorkout() {
    const w = getW(curW); if (!w) return;
    $('#wTitle').textContent = w.title;
    $('#wFocus').textContent = w.focus;
    $('#wMeta').textContent = `≈ ${w.minutes} min · ${w.items.length} exercícios${w.optional ? ' · opcional' : ''}`;
    $('#wFmt').textContent = w.fmt;
    const n = doneCount2(w);
    $('#wProgTxt').textContent = `${n} de ${w.items.length}`;
    $('#wProg').style.transform = `scaleX(${n / w.items.length})`;
    $('#wWarm').hidden = !w.warm; $('#wCool').hidden = !w.cool;
    $('#wWarm').innerHTML = `<b>Aquecimento · ${w.warm} min</b> <button type="button" class="link-btn" data-w="aquecimento">Ver aquecimento</button>`;
    $('#wCool').innerHTML = `<b>Volta à calma · ${w.cool} min</b> <button type="button" class="link-btn" data-w="alongamento">Ver alongamento</button>`;
    const row = (it, i) => {
      const d = !!doneMap()[`${w.key}:${it.id}`];
      return `<li><button type="button" class="xrow${d ? ' done' : ''}" data-i="${i}">
        <span class="nm">${it.name}</span><span class="dose">${doseOf(it, w)}</span>
        ${it.why ? `<span class="why">${it.why}</span>` : ''}<span class="xtick">${d ? "✓" : ""}</span></button></li>`;
    };
    const main = w.items.filter((it) => !it.finisher), fin = w.items.filter((it) => it.finisher);
    $('#wList').innerHTML = main.map((it) => row(it, w.items.indexOf(it))).join('');
    $('#wFinisher').innerHTML = fin.length ? `<p class="fin-t">Bloco final de condicionamento</p><ol class="xlist">${fin.map((it) => row(it, w.items.indexOf(it))).join('')}</ol>` : '';
  }
  $('#workout').addEventListener('click', (e) => {
    const r = e.target.closest('.xrow'); if (r) { curI = +r.dataset.i; go('exercise'); return; }
    const l = e.target.closest('[data-w]'); if (l) openWorkout(l.dataset.w);
  });
  $('#wStart').addEventListener('click', () => go('run'));

  function stopDemo() { if (xPlayer) { xPlayer.stop(); xPlayer = null; } }
  function renderExercise() {
    const w = getW(curW); if (!w) return;
    const it = w.items[curI], c = CONTENT[it.id] || {}, b = BANK_BY[it.id];
    $('#xCount').textContent = `${curI + 1} de ${w.items.length} · ${w.short}`;
    $('#xName').textContent = it.name;
    $('#xWhy').hidden = !it.why && !it.next; $('#xWhy').textContent = [it.why ? `Observação: ${it.why}.` : '', it.next ? `Próximo nível: ${it.next}, quando fizer as séries no topo da faixa com facilidade.` : ''].filter(Boolean).join(' ');
    // demonstração: vídeo real se houver, senão a figura animada
    stopDemo();
    const cv = $('#xDemo'), vid = $('#xVideo');
    if (c.video) { cv.hidden = true; $('#xCtl').hidden = true; vid.hidden = false; vid.src = c.video; }
    else {
      vid.hidden = true; vid.removeAttribute('src'); cv.hidden = false; $('#xCtl').hidden = false;
      xPlayer = Figure.player(cv, { a: c.a, b: c.b, tempo: c.tempo || 1300, focus: c.focus || [], hold: !!c.hold });
      const rate = +($('.seg-mini [aria-pressed="true"]').dataset.rate);
      xPlayer.setRate(rate);
      if (reduced) { xPlayer.still(1); xPlayer.toggle(); setPlay(false); } else { xPlayer.start(); setPlay(true); }
    }
    // dose
    const dose = [];
    if (w.extra) dose.push([it.secs ? `${it.secs} s` : '—', it.side ? 'por lado' : 'tempo']);
    else {
      if (w.format === 'circuit') dose.push([w.sets, 'voltas']); else dose.push([it.sets || w.sets, (it.sets || w.sets) > 1 ? 'séries' : 'série']);
      dose.push(it.secs ? [it.range || `${it.secs} s`, it.side ? 'por lado' : 'tempo'] : [it.range || it.reps, it.side ? 'repetições por lado' : 'repetições']);
      dose.push([`${w.rest} s`, 'descanso']);
    }
    $('#xDose').innerHTML = dose.map(([v, l]) => `<div><dt>${l}</dt><dd>${v}</dd></div>`).join('');
    $('#xMus').textContent = it.muscles || (b && b.muscles) || '';
    $('#xSteps').innerHTML = (c.steps || []).map((s) => `<li>${s}</li>`).join('');
    $('#xErrors').innerHTML = (c.errors || []).map((s) => `<li>${s}</li>`).join('');
    const care = [];
    if (b && b.tip) care.push(b.tip);
    care.push('Dor aguda, tontura ou falta de ar: pare e descanse.');
    $('#xCare').innerHTML = care.map((s) => `<li>${s}</li>`).join('');
    // versões
    let vers = '';
    if (b && Array.isArray(b.v)) vers = b.v.map((n, i) => `<li class="${n === it.name ? 'cur' : ''}"><span>${['Mais leve', 'Média', 'Mais difícil'][i]}</span>${n}${n === it.name ? ' <b>(sua versão)</b>' : ''}</li>`).join('');
    else if (b) vers = [['Sem impacto', b.v.low], ['Com impacto', b.v.high]].map(([l, n]) => `<li class="${n === it.name ? 'cur' : ''}"><span>${l}</span>${n}${n === it.name ? ' <b>(sua versão)</b>' : ''}</li>`).join('');
    $('#xVersSec').hidden = !vers; $('#xVers').innerHTML = vers;
    $('#xDone').hidden = !!w.library; $('#xDose').hidden = !!w.library;
    $('#xPrev').disabled = curI === 0; $('#xNext').disabled = curI === w.items.length - 1;
    syncDone2();
  }
  function setPlay(on) { const b = $('#xPlay'); b.setAttribute('aria-label', on ? 'Pausar demonstração' : 'Reproduzir demonstração'); $('use', b).setAttribute('href', on ? '#i-pause' : '#i-play'); }
  $('#xPlay').addEventListener('click', () => { if (!xPlayer) return; const on = xPlayer.toggle(); if (on) xPlayer.start(); setPlay(on); });
  $$('.seg-mini button').forEach((b) => b.addEventListener('click', () => {
    $$('.seg-mini button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    if (xPlayer) xPlayer.setRate(+b.dataset.rate);
  }));
  function syncDone2() {
    const w = getW(curW), it = w.items[curI], on = !!doneMap()[`${w.key}:${it.id}`];
    const b = $('#xDone'); b.setAttribute('aria-pressed', String(on));
    $('span', b).textContent = on ? 'Feito ✓' : 'Marcar como feito';
  }
  $('#xDone').addEventListener('click', () => {
    const w = getW(curW), k = `${w.key}:${w.items[curI].id}`, m = doneMap();
    if (m[k]) delete m[k]; else m[k] = true;
    save2(); syncDone2();
    if (m[k]) {
      const n = doneCount2(w);
      if (n === w.items.length) toast('Treino completo. Muito bem.');
      else if (curI < w.items.length - 1) { toast('Feito. Próximo exercício.'); stepX(1); }
    }
  });
  function stepX(d) { const w = getW(curW), i = curI + d; if (i < 0 || i >= w.items.length) return; curI = i; renderExercise(); window.scrollTo(0, 0); }
  $('#xPrev').addEventListener('click', () => stepX(-1));
  $('#xNext').addEventListener('click', () => stepX(1));
  $('#xBack').addEventListener('click', () => go(curW === 'biblioteca' ? 'library' : 'workout'));
  addEventListener('keydown', (e) => {
    if (current !== 'exercise' || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
    if (e.key === 'ArrowLeft') stepX(-1); if (e.key === 'ArrowRight') stepX(1);
  });
  (() => { // deslizar para trocar de exercício
    let sx = 0, sy = 0, on = false;
    const el = $('#exercise');
    el.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; on = true; }, { passive: true });
    el.addEventListener('touchend', (e) => { if (!on) return; on = false; const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6) stepX(dx < 0 ? 1 : -1); }, { passive: true });
  })();

  /* ---------- treino guiado (Etapa 3) ---------- */
  // passos: preparar (3-2-1) → exercício → descanso → … → relatório
  let R = null, rPlayer = null, rTick = 0, wake = null, exitArm = false;
  function buildSteps(w) {
    const steps = [], main = w.items.filter((it) => !it.finisher), fin = w.items.filter((it) => it.finisher);
    const work = (it, set, sets) => {
      if (it.secs && it.side) ['lado direito', 'lado esquerdo'].forEach((side) => steps.push({ type: 'work', it, set, sets, side }));
      else steps.push({ type: 'work', it, set, sets });
    };
    const rest = (secs) => steps.push({ type: 'rest', secs });
    if (w.format === 'circuit') {
      for (let r = 1; r <= w.sets; r++) main.forEach((it) => { work(it, r, w.sets); rest(w.rest); });
    } else {
      main.forEach((it) => { const n = it.sets || w.sets; for (let k = 1; k <= n; k++) { work(it, k, n); rest(w.rest); } });
    }
    fin.forEach((it) => { work(it, 1, 1); rest(15); });
    while (steps.length && steps[steps.length - 1].type === 'rest') steps.pop();
    // descanso entre os dois lados do mesmo exercício: curto
    steps.forEach((s, i) => { if (s.type === 'rest' && steps[i - 1] && steps[i - 1].side === 'lado direito') s.secs = 5; });
    return [{ type: 'ready', secs: 3 }].concat(steps);
  }
  const nextWork = (i) => R.steps.slice(i + 1).find((s) => s.type === 'work');
  function renderRun() {
    const w = getW(curW); if (!w) return;
    R = { w, steps: buildSteps(w), i: -1, start: 0, left: 0, paused: false, last: 0 };
    $('#rIntro').hidden = false; $('#rStage').hidden = true; $('#rDebrief').hidden = true;
    $('#rTitle').textContent = w.title;
    const works = R.steps.filter((s) => s.type === 'work').length;
    $('#rIntroTxt').textContent = `${w.items.length} exercícios · ${works} etapas de esforço · cerca de ${w.minutes} min. ${w.warm ? 'Faça o aquecimento antes de começar.' : ''}`;
    $('#rPlanList').innerHTML = w.items.map((it) => `<li><span>${it.name}</span><b>${doseOf(it, w)}</b></li>`).join('');
    $('#rCount').textContent = 'Pronto para começar';
    $('#rProg').style.transform = 'scaleX(0)';
    exitArm = false; $('#rExit').setAttribute('aria-label', 'Sair do treino');
  }
  // segurar para começar
  (() => {
    const b = $('#rHold'), fill = $('.r-fill', b); let t = 0;
    const cancel = () => { clearTimeout(t); fill.style.transition = 'transform .2s'; fill.style.transform = 'scaleX(0)'; };
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const ms = reduced ? 300 : 900;
      fill.style.transition = `transform ${ms}ms linear`; fill.style.transform = 'scaleX(1)';
      t = setTimeout(() => { cancel(); beginRun(); }, ms);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => b.addEventListener(ev, cancel));
    b.addEventListener('click', (e) => { if (e.detail === 0) beginRun(); }); // teclado
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  })();
  async function beginRun() {
    if (!R || R.i >= 0) return;
    $('#rIntro').hidden = true; $('#rStage').hidden = false;
    R.t0 = Date.now();
    try { if (navigator.wakeLock && prefs().wake) wake = await navigator.wakeLock.request('screen'); } catch (_) { wake = null; }
    stepTo(0);
  }
  function buzz(p) { if (!prefs().vib) return; try { if (navigator.vibrate) navigator.vibrate(p); } catch (_) {} }
  function stopTimers() { clearInterval(rTick); rTick = 0; if (rPlayer) { rPlayer.stop(); rPlayer = null; } }
  function demoFor(it, still) {
    const c = CONTENT[it.id] || {};
    if (!c.a) { $('#rDemo').hidden = true; return; }
    $('#rDemo').hidden = false;
    rPlayer = Figure.player($('#rDemo'), { a: c.a, b: c.b, tempo: c.tempo || 1300, focus: c.focus || [], hold: !!c.hold });
    if (still || reduced) rPlayer.still(1); else rPlayer.start();
  }
  function stepTo(i) {
    stopTimers();
    if (i >= R.steps.length) { finishRun(); return; }
    R.i = i; R.paused = false;
    const s = R.steps[i], works = R.steps.filter((x) => x.type === 'work'), done = R.steps.slice(0, i).filter((x) => x.type === 'work').length;
    $('#rProg').style.transform = `scaleX(${done / works.length})`;
    $('#rCount').textContent = `${Math.min(done + (s.type === 'work' ? 1 : 0), works.length)} de ${works.length}`;
    setPauseBtn(false);
    $('#rRing').hidden = true; $('#rWhy').textContent = ''; $('#rPlus').hidden = true; $('#rPause').hidden = false;
    const nx = nextWork(i);
    $('#rNext').textContent = !nx || s.type === 'rest' ? '' : nx.it === s.it ? `Depois: descanso e ${nx.side && nx.set === s.set ? nx.side : `série ${nx.set}`}` : `Depois: ${nx.it.name}`;
    if (s.type === 'ready') {
      $('#rKind').textContent = 'Prepare-se';
      const first = nextWork(i).it;
      $('#rName').textContent = first.name; $('#rSub').textContent = 'Primeiro exercício';
      demoFor(first, true);
      $('#rMain').hidden = true; $('#rPause').hidden = true;
      timed(s.secs, (left) => { $('#rBig').textContent = left > 0 ? String(left) : 'Já!'; if (left > 0) buzz(30); });
    } else if (s.type === 'work') {
      const it = s.it, w = R.w;
      $('#rKind').textContent = it.finisher ? 'Bloco final' : 'Exercício';
      $('#rName').textContent = it.name;
      const setTxt = s.sets > 1 ? `${w.format === 'circuit' ? 'Volta' : 'Série'} ${s.set} de ${s.sets}` : '';
      $('#rSub').textContent = [setTxt, s.side].filter(Boolean).join(' · ');
      $('#rWhy').textContent = it.why ? `Lembrete: ${it.why}.` : '';
      demoFor(it, false);
      $('#rMain').hidden = false;
      if (it.secs) {
        $('span', $('#rMain')).textContent = 'Terminei';
        timed(it.secs, (left) => { $('#rBig').textContent = `${left} s`; if (left <= 3 && left > 0) buzz(40); });
      } else {
        $('span', $('#rMain')).textContent = 'Feito';
        $('#rPause').hidden = true;
        const amt = it.range || it.reps;
        $('#rBig').textContent = `${amt} repetições${it.side ? ' por lado' : ''}`;
      }
      buzz(120);
    } else {
      $('#rKind').textContent = 'Descanso';
      const nw = nextWork(i);
      $('#rName').textContent = nw ? `Próximo: ${nw.it.name}` : 'Descanso';
      $('#rSub').textContent = nw && nw.sets > 1 ? `${R.w.format === 'circuit' ? 'Volta' : 'Série'} ${nw.set} de ${nw.sets}${nw.side ? ' · ' + nw.side : ''}` : (nw && nw.side) || '';
      if (nw) demoFor(nw.it, true);
      $('#rRing').hidden = false; $('#rPlus').hidden = false; $('#rMain').hidden = false;
      $('span', $('#rMain')).textContent = 'Pular descanso';
      R.total = s.secs;
      timed(s.secs, (left) => {
        $('#rBig').textContent = `${left} s`;
        $('#rArc').style.strokeDashoffset = String(100 - (left / R.total) * 100);
        if (left <= 3 && left > 0) buzz(40);
      });
    }
    const h = $('#rName'); h.focus({ preventScroll: true });
  }
  // contagem regressiva que respeita a pausa
  function timed(secs, onTick) {
    R.left = secs * 1000; R.last = performance.now();
    const shown = () => Math.ceil(R.left / 1000);
    let prev = -1;
    const tick = () => {
      const now = performance.now();
      if (!R.paused) R.left -= now - R.last;
      R.last = now;
      const v = Math.max(0, shown());
      if (v !== prev) { prev = v; onTick(v); }
      if (R.left <= 0) { clearInterval(rTick); rTick = 0; setTimeout(() => { if (R && R.i >= 0) stepTo(R.i + 1); }, R.steps[R.i].type === 'ready' ? 500 : 250); }
    };
    tick(); rTick = setInterval(tick, 100);
  }
  function setPauseBtn(p) { const b = $('#rPause'); b.setAttribute('aria-label', p ? 'Continuar' : 'Pausar'); $('use', b).setAttribute('href', p ? '#i-play' : '#i-pause'); }
  $('#rPause').addEventListener('click', () => {
    if (!R) return; R.paused = !R.paused; setPauseBtn(R.paused);
    if (rPlayer && rPlayer.isPlaying() === R.paused) rPlayer.toggle();
    $('#rKind').textContent = R.paused ? 'Pausado' : ({ work: 'Exercício', rest: 'Descanso', ready: 'Prepare-se' })[R.steps[R.i].type];
  });
  $('#rMain').addEventListener('click', () => { if (R && R.i >= 0) stepTo(R.i + 1); });
  $('#rPlus').addEventListener('click', () => { if (!R) return; R.left += 15000; R.total += 15; });
  $('#rExit').addEventListener('click', () => {
    if (!R || R.i < 0 || !$('#rDebrief').hidden) { leaveRun(); return; }
    if (!exitArm) { exitArm = true; toast('Toque de novo para sair. O progresso deste treino não é salvo.'); $('#rExit').setAttribute('aria-label', 'Toque de novo para sair'); setTimeout(() => { exitArm = false; }, 3000); return; }
    leaveRun();
  });
  function leaveRun() { stopRun(); go('workout'); }
  function stopRun() { stopTimers(); if (wake) { try { wake.release(); } catch (_) {} wake = null; } }
  function finishRun() {
    stopRun();
    const secs = Math.round((Date.now() - R.t0) / 1000);
    R.secs = secs; R.feel = null;
    $('#rStage').hidden = true; $('#rDebrief').hidden = false;
    $('#rProg').style.transform = 'scaleX(1)'; $('#rCount').textContent = 'Concluído';
    const works = R.steps.filter((x) => x.type === 'work').length;
    $('#rStats').innerHTML = [[`${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, 'tempo'], [R.w.items.length, 'exercícios'], [works, 'etapas']]
      .map(([v, l]) => `<div><dt>${l}</dt><dd>${v}</dd></div>`).join('');
    $$('#rFeel button').forEach((b) => b.setAttribute('aria-pressed', 'false'));
    $('#rTip').textContent = '';
    const m = doneMap(); R.w.items.forEach((it) => { m[`${R.w.key}:${it.id}`] = true; }); save2();
    buzz([100, 80, 100]);
    $('#rDoneTitle').focus({ preventScroll: true });
  }
  const FEEL_TIP = {
    leve: 'Anotado. Na próxima, mire na ponta de cima da faixa de repetições ou segure um pouco mais.',
    medida: 'Ótimo. Mantenha assim por mais algumas semanas.',
    pesado: 'Anotado. Na próxima, use a ponta de baixo da faixa ou a versão mais leve, e descanse mais entre as séries.'
  };
  $('#rFeel').addEventListener('click', (e) => {
    const b = e.target.closest('[data-feel]'); if (!b || !R) return;
    $$('#rFeel button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    R.feel = b.dataset.feel; $('#rTip').textContent = FEEL_TIP[R.feel];
  });
  $('#rSave').addEventListener('click', () => {
    const s = st2(); s.history = s.history || [];
    s.history.push({ at: new Date().toISOString(), key: R.w.key, title: R.w.title, secs: R.secs, feel: R.feel });
    save2(); toast('Treino salvo no histórico.'); R = null; go('workout');
  });

  /* ---------- Etapa 4: Central, abas, biblioteca, progresso, agente, configurações ---------- */
  const TABS = ['central', 'trainings', 'library', 'progress', 'agent'];
  const TAB_OF = { central: 'central', trainings: 'trainings', library: 'library', progress: 'progress', agent: 'agent', plan: 'agent' };
  let lastTab = 'central';
  function prefs() { const s = st2(); s.prefs = Object.assign({ vib: true, wake: true, skip: false, time: '15:00' }, s.prefs || {}); return s.prefs; }
  const timeTxt = () => { const [h, m] = prefs().time.split(':'); return m === '00' ? `${+h}h` : `${+h}h${m}`; };
  const dayIdx = (d = new Date()) => (d.getDay() + 6) % 7;
  const ymd = (d) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  function weekStart(d = new Date()) { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - dayIdx(x)); return x; }
  const hist = () => st2().history || [];
  function doneDays(start) { // dias (0-6) com treino na semana que começa em start
    const end = new Date(start); end.setDate(end.getDate() + 7);
    const out = {};
    hist().forEach((h) => { const t = new Date(h.at); if (t >= start && t < end) (out[dayIdx(t)] = out[dayIdx(t)] || []).push(h.key); });
    return out;
  }
  function streakWeeks() {
    const plan = st2().plan; if (!plan) return 0;
    const need = plan.week.length; let n = 0; const ws = weekStart();
    for (let k = 0; k < 104; k++) {
      const s = new Date(ws); s.setDate(s.getDate() - 7 * k);
      const c = Object.keys(doneDays(s)).length;
      if (c >= need) n++; else if (k > 0) break;
    }
    return n;
  }
  const RANKS = [[0, 'Recruta'], [3, 'Operador'], [10, 'Agente de campo'], [25, 'Agente especial'], [50, 'Comandante']];
  function rank() {
    const t = hist().length; let i = 0;
    RANKS.forEach((r, k) => { if (t >= r[0]) i = k; });
    const nx = RANKS[i + 1];
    return { name: RANKS[i][1], total: t, next: nx ? `${nx[0] - t} treino${nx[0] - t > 1 ? 's' : ''} para ${nx[1]}` : 'patente máxima' };
  }
  function todayInfo() {
    const plan = st2().plan; if (!plan) return null;
    const d = dayIdx(), slot = plan.week.find((w) => w.day === d);
    const done = (doneDays(weekStart())[d] || []);
    let next = null;
    for (let k = 1; k <= 7 && !next; k++) { const s = plan.week.find((w) => w.day === (d + k) % 7); if (s) next = { slot: s, inDays: k }; }
    return { plan, slot, done, next };
  }
  const wName = (k) => { const w = st2().plan.workouts[k]; return `Treino ${label(k)} · ${w.name}`; };

  function renderCentral() {
    const s = st2(), p = s.profile, ti = todayInfo(); if (!ti) return;
    const h = new Date().getHours();
    $('#cGreet').textContent = `${h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'}${p && p.code ? `, Agente ${p.code}` : ''}`;
    // treino de hoje
    let html;
    if (ti.slot) {
      const main = ti.slot.keys[0], w = ti.plan.workouts[main], ok = ti.done.includes(main);
      const extra = ti.slot.keys.slice(1).map((k) => `${wName(k)} (opcional)`).join(', ');
      html = `<p class="r-kind">Hoje · ${timeTxt()}</p><h3>${wName(main)}</h3>
        <p class="lede">${ok ? 'Concluído hoje. Missão cumprida.' : `≈ ${w.minutes} min · ${w.items.length} exercícios`}${extra ? ` · depois: ${extra}` : ''}</p>
        <div class="plan-actions">${ok ? '' : `<button class="btn btn-gold" type="button" data-run="${main}"><span>Começar</span><svg class="ic"><use href="#i-arrow"/></svg></button>`}
        <button class="btn btn-ghost" type="button" data-open-w="${main}">Ver treino</button></div>`;
    } else {
      const n = ti.next;
      html = `<p class="r-kind">Hoje</p><h3>Dia de descanso</h3>
        <p class="lede">O músculo se recupera no descanso.${n ? ` Próximo: ${wName(n.slot.keys[0])}, ${n.inDays === 1 ? 'amanhã' : Planner.DAY_NAMES[n.slot.day].toLowerCase()} às ${timeTxt()}.` : ''}</p>
        <div class="plan-actions"><button class="btn btn-ghost" type="button" data-open-w="alongamento">Alongamento leve</button></div>`;
    }
    $('#cToday').innerHTML = html;
    // mapa de operações
    const keys = ORDER.filter((k) => ti.plan.workouts[k]);
    const weekDone = Object.values(doneDays(weekStart())).flat();
    const POS = [[18, 26], [50, 14], [82, 30], [64, 52]];
    const nodes = keys.map((k, i) => ({ x: POS[i][0], y: POS[i][1], go: `w:${k}`, t: `Treino ${label(k)}`, sub: ti.plan.workouts[k].name,
      today: ti.slot && ti.slot.keys[0] === k && !ti.done.includes(k), done: weekDone.includes(k) }));
    nodes.push({ x: 22, y: 78, go: 'progress', t: 'Progresso', sub: 'Como você está indo' });
    nodes.push({ x: 50, y: 92, go: 'library', t: 'Biblioteca', sub: 'Todos os exercícios' });
    nodes.push({ x: 82, y: 78, go: 'locked', t: 'Missão especial', sub: 'Em breve', locked: true });
    const hub = { x: 50, y: 52 };
    $('#cMap').innerHTML = `<svg class="c-routes" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      ${nodes.map((n) => `<line x1="${hub.x}" y1="${hub.y}" x2="${n.x}" y2="${n.y}"/>`).join('')}
      ${keys.slice(1).map((k, i) => `<line class="seq" x1="${nodes[i].x}" y1="${nodes[i].y}" x2="${nodes[i + 1].x}" y2="${nodes[i + 1].y}"/>`).join('')}</svg>
      <span class="c-hub" style="left:${hub.x}%;top:${hub.y}%" aria-hidden="true">007</span>
      ${nodes.map((n) => `<button type="button" class="c-node${n.today ? ' today' : ''}${n.done ? ' done' : ''}${n.locked ? ' locked' : ''}" style="left:${n.x}%;top:${n.y}%" data-map="${n.go}"
        aria-label="${n.t}, ${n.sub}${n.today ? ', treino de hoje' : ''}${n.done ? ', feito nesta semana' : ''}">
        <i aria-hidden="true">${n.done ? '✓' : ''}</i><b>${n.t}</b><small>${n.today ? 'Hoje' : n.sub}</small></button>`).join('')}`;
    // semana
    const dd = doneDays(weekStart()), today = dayIdx();
    $('#cWeek').innerHTML = Planner.DAY_SHORT.map((d, i) => {
      const slot = ti.plan.week.find((w) => w.day === i), did = dd[i];
      return `<li class="${slot ? 'on' : ''}${i === today ? ' now' : ''}${did ? ' did' : ''}"><span class="wd">${d}</span>${slot ? slot.keys.map((k) => `<b class="${k === 'D' ? 'opt' : ''}">${label(k)}</b>`).join('') : '<span class="rest"><span aria-hidden="true">—</span><span class="sr-only">descanso</span></span>'}${did ? '<small class="wt">feito ✓</small>' : ''}</li>`;
    }).join('');
    const r = rank(), sw = streakWeeks(), doneN = Object.keys(dd).length;
    $('#cStats').textContent = `${doneN} de ${ti.plan.week.length} treinos nesta semana · ${sw} semana${sw === 1 ? '' : 's'} seguida${sw === 1 ? '' : 's'} · patente: ${r.name} (${r.next})`;
    // mensagem da equipe
    let msg;
    if (!hist().length) msg = 'Bem-vindo à Central. A primeira missão é a mais importante: faça o aquecimento e priorize a técnica.';
    else if (ti.slot && ti.done.length) msg = 'Missão de hoje cumprida. Agora a parte que ninguém vê: comer bem e dormir bem.';
    else if (ti.slot) msg = 'Operação de hoje confirmada. Técnica antes de velocidade; descanse entre as séries.';
    else msg = sw ? `${sw} semana${sw > 1 ? 's' : ''} seguida${sw > 1 ? 's' : ''} cumprindo o plano. Mantenha o ritmo.` : 'Dia de recuperação. Beba água, coma bem e prepare-se para a próxima operação.';
    $('#cMsg').innerHTML = `<p class="r-kind">Mensagem da equipe</p><p>${msg}</p><p class="c-sign">Dir. Vale · Operações</p>`;
  }
  $('#central').addEventListener('click', (e) => {
    const r = e.target.closest('[data-run]'); if (r) { curW = r.dataset.run; go('run'); return; }
    const o = e.target.closest('[data-open-w]'); if (o) { openWorkout(o.dataset.openW); return; }
    const m = e.target.closest('[data-map]'); if (!m) return;
    const g = m.dataset.map;
    if (g.startsWith('w:')) openWorkout(g.slice(2));
    else if (g === 'locked') toast('Missão especial: chega numa próxima etapa.');
    else go(g);
  });

  /* biblioteca */
  const GROUP_NAME = { A: 'Superiores', B: 'Inferiores', C: 'Condicionamento', D: 'Abdômen', X: 'Do Plano completo' };
  function libItems() {
    const list = BANK.map((b) => ({ id: b.id, g: b.g, name: Array.isArray(b.v) ? b.v[1] : b.v.low, muscles: b.muscles }))
      .concat(EXTRA_BANK.map((b) => ({ id: b.id, g: 'X', name: b.v[1], muscles: b.muscles })));
    return list;
  }
  function renderLibrary() {
    const items = libItems();
    $('#libList').innerHTML = Object.keys(GROUP_NAME).map((g) => {
      const rows = items.map((it, i) => [it, i]).filter(([it]) => it.g === g);
      return `<h3 class="sec-t">${GROUP_NAME[g]}</h3><ol class="xlist">${rows.map(([it, i]) => `<li><button type="button" class="xrow" data-lib="${i}"><span class="nm">${it.name}</span><span class="dose"></span><span class="why">${it.muscles}</span></button></li>`).join('')}</ol>`;
    }).join('');
  }
  $('#library').addEventListener('click', (e) => { const b = e.target.closest('[data-lib]'); if (!b) return; curW = 'biblioteca'; curI = +b.dataset.lib; go('exercise'); });

  /* progresso */
  const FEEL_NAME = { leve: 'leve', medida: 'na medida', pesado: 'pesado' };
  const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  function renderProgress() {
    const H = hist(), plan = st2().plan, r = rank();
    const total = H.reduce((a, h) => a + (h.secs || 0), 0);
    $('#pgStats').innerHTML = [[H.length, 'treinos'], [Object.keys(doneDays(weekStart())).length + (plan ? `/${plan.week.length}` : ''), 'esta semana'], [streakWeeks(), 'semanas seguidas'], [Math.round(total / 60), 'minutos']]
      .map(([v, l]) => `<div><dt>${l}</dt><dd>${v}</dd></div>`).join('');
    const keys = plan ? ORDER.filter((k) => plan.workouts[k]) : [];
    $('#pgByW').innerHTML = keys.map((k) => {
      const hs = H.filter((h) => h.key === k), last = hs[hs.length - 1];
      return `<li><button type="button" class="tcard" data-w="${k}"><span class="tl">${label(k)}</span><span class="tb"><b>${plan.workouts[k].name}</b>
        <small>${hs.length} vez${hs.length === 1 ? '' : 'es'}${last ? ` · último: ${new Date(last.at).toLocaleDateString('pt-BR')}${last.feel ? `, ${FEEL_NAME[last.feel]}` : ''}` : ' · ainda não feito'}</small></span><svg class="ic"><use href="#i-right"/></svg></button></li>`;
    }).join('');
    $('#pgHist').innerHTML = H.length ? H.slice(-30).reverse().map((h) => `<li><b>${h.title}</b><span>${new Date(h.at).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' })} · ${mmss(h.secs || 0)}${h.feel ? ` · ${FEEL_NAME[h.feel]}` : ''}</span></li>`).join('')
      : '<li class="empty">Nenhum treino ainda. Quando você terminar um treino guiado, ele aparece aqui.</li>';
    $('#pgTitle').dataset.rank = r.name;
  }
  $('#progress').addEventListener('click', (e) => { const b = e.target.closest('[data-w]'); if (b) openWorkout(b.dataset.w); });

  /* agente: credencial */
  function renderAgent() {
    const s = st2(), p = s.profile || {}, r = rank(), plan = s.plan;
    const since = new Date((hist()[0] && hist()[0].at) || (plan && plan.created) || Date.now());
    const id = String((plan && plan.created) || 7).slice(-6);
    $('#cred').innerHTML = `<p class="r-kind">Credencial de agente · Nº ${id}</p>
      <h3>${p.code ? `Agente ${p.code}` : 'Agente'}</h3>
      <dl class="cred-dl">
        <div><dt>Patente</dt><dd>${r.name}</dd></div>
        <div><dt>Treinos</dt><dd>${r.total}</dd></div>
        <div><dt>Plano</dt><dd>${plan ? (plan.custom ? 'Plano completo' : 'Plano gerado') : '—'}</dd></div>
        <div><dt>Desde</dt><dd>${since.toLocaleDateString('pt-BR')}</dd></div>
        ${p.age ? `<div><dt>Idade</dt><dd>${p.age} anos</dd></div>` : ''}
      </dl>
      <p class="c-sign">${r.next}</p>`;
  }

  /* configurações */
  function renderSettings() {
    const s = st2(), plan = s.plan, pr = prefs();
    $('#stPlan').textContent = plan ? `Em uso: ${plan.custom ? 'Plano completo (o seu treino com o melhor do plano gerado)' : 'Plano gerado pelas suas respostas'}.` : 'Nenhum plano ainda.';
    $('#stDays').textContent = plan ? `Treinos: ${plan.week.map((w) => `${Planner.DAY_NAMES[w.day]} (${w.keys.map(label).join(' + ')})`).join(', ')}.${plan.custom ? '' : ' Para mudar os dias, refaça as perguntas.'}` : '';
    $('#stTime').value = pr.time; $('#stVib').checked = pr.vib; $('#stWake').checked = pr.wake; $('#stSkip').checked = pr.skip;
  }
  $('#stTime').addEventListener('change', (e) => { if (e.target.value) { prefs().time = e.target.value; save2(); toast(`Horário: ${timeTxt()}.`); } });
  [['#stVib', 'vib'], ['#stWake', 'wake'], ['#stSkip', 'skip']].forEach(([sel, k]) => $(sel).addEventListener('change', (e) => { prefs()[k] = e.target.checked; save2(); }));
  $('#stCombined').addEventListener('click', useCombined);
  $('#stRedo').addEventListener('click', startOnboard);
  $('#stBack').addEventListener('click', () => go(lastTab));
  let stWipe2 = false;
  $('#stWipe').addEventListener('click', (e) => {
    const b = e.currentTarget;
    if (!stWipe2) { stWipe2 = true; b.textContent = 'Toque de novo para confirmar'; setTimeout(() => { stWipe2 = false; b.textContent = 'Apagar meus dados'; }, 4000); return; }
    try { localStorage.removeItem(KEY2); } catch (_) {}
    location.reload();
  });

  // abrir o app direto na Central, se a pessoa preferir pular a abertura
  if (prefs().skip && st2().plan) { Opening.stop(); reveal('central'); }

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
  window.__p007 = { go, S, st2, Planner, Opening, Figure, openSheet };
  // dados já existentes: a abertura continua sendo a porta de entrada
})();
