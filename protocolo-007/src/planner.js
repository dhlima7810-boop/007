/* ===== Motor do gerador de treino =====
   Planner.generate(perfil) → plano. Função pura: não usa a página, só os dados de bank.js. */
const Planner = (() => {
  const _BANK = typeof BANK !== 'undefined' ? BANK : require('./bank.js').BANK;
  const _GROUPS = typeof GROUPS !== 'undefined' ? GROUPS : require('./bank.js').GROUPS;

  const DAY_NAMES = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
  const DAY_SHORT = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
  const DEFAULT_DAYS = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4], 6: [0, 1, 2, 3, 4, 5] };
  const SEQ = { 2: ['AB', 'C'], 3: ['A', 'B', 'C'], 4: ['A', 'B', 'C', 'A'], 5: ['A', 'B', 'C', 'A', 'B'], 6: ['A', 'B', 'C', 'A', 'B', 'C'] };
  const CARE_NAME = { joelho: 'do joelho', ombro: 'do ombro', lombar: 'da lombar', punho: 'do punho' };
  const PENALTY = 6; // exercícios que pedem cuidado vão para o fim da fila (menos o principal do grupo)
  const SIZE = { 15: 4, 25: 5, 40: 6 };

  /* ---------- leitura do perfil ---------- */
  function analyze(p) {
    const notes = [];
    let level = (p.exp | 0) + 1;
    const cares = p.cares || [];
    const drop = [];
    if (p.age < 18) drop.push('idade abaixo de 18');
    if (p.age >= 60) drop.push('idade a partir de 60');
    if (cares.length) drop.push('área que pede cuidado');
    if (drop.length && level > 1) { level -= 1; notes.push(`Começamos um nível abaixo da sua experiência (${drop.join(' e ')}). Ele sobe conforme você evolui.`); }

    const bmi = p.height && p.weight ? p.weight / Math.pow(p.height / 100, 2) : null;
    const why = [];
    if (p.jump === false) why.push('você preferiu sem impacto');
    if (p.age >= 55) why.push('idade a partir de 55');
    if (cares.includes('joelho')) why.push('cuidado com o joelho');
    if (bmi && bmi >= 30) why.push('proteção das articulações');
    const noImpact = why.length > 0;
    if (noImpact) notes.push(`Sem saltos: ${why.filter((x, i, a) => a.indexOf(x) === i).join(', ')}.`);
    if (p.space === 'small') notes.push('Espaço pequeno: nenhum exercício precisa de deslocamento.');
    if (bmi && bmi < 18.5) notes.push(p.goal === 'peso'
      ? 'Seu peso já está no lado baixo para a sua altura: em vez de perder peso, o melhor é ganhar força e comer bem. Vale conversar com um médico ou nutricionista.'
      : 'Seu peso está no lado baixo para a sua altura: priorize ganhar força, coma bem e durma bem. Se puder, converse com um médico ou nutricionista.');
    if (p.age < 18) notes.push('Menor de 18: treine com a ciência de um responsável e sem exagerar.');
    if (p.age >= 60) notes.push('A partir de 60: aquecimento mais longo e versões mais suaves por padrão.');
    return { level, noImpact, cares, notes, bmi };
  }

  /* ---------- prescrição ---------- */
  const GOAL = {
    forca: { label: 'Ganhar força', format: 'sets', tempo: 'descida em 3 s' },
    cond: { label: 'Condicionamento', format: 'circuit' },
    peso: { label: 'Emagrecer com saúde', format: 'circuit' },
    mob: { label: 'Mobilidade e postura', format: 'sets', tempo: 'amplitude máxima, ritmo lento' }
  };
  function restFor(goal, l) {
    if (goal === 'forca') return l === 3 ? 90 : 75;
    if (goal === 'cond') return l === 1 ? 30 : 20;
    if (goal === 'peso') return [45, 40, 30][l - 1];
    return 30;
  }
  function setsFor(l, minutes) { return l === 1 ? 2 : l === 3 && minutes === 40 ? 4 : 3; }
  function dose(ex, goal, l) {
    const b = ex.base[l - 1];
    if (ex.dose === 'secs') {
      if (goal === 'cond') return { secs: Math.max(b, [30, 40, 45][l - 1]) };
      if (goal === 'peso') return { secs: b + 5 };
      if (goal === 'mob') return { secs: b + 10 };
      return { secs: b };
    }
    if (goal === 'cond') return { secs: [30, 40, 45][l - 1] };
    if (goal === 'peso') return { reps: l === 1 ? Math.min(10, Math.max(8, b)) : Math.min(15, b + 3) };
    if (goal === 'mob') return { reps: Math.max(6, b - 2) };
    return { reps: b };
  }

  /* ---------- escolha dos exercícios ---------- */
  function pick(group, a, p, n) {
    const pool = _BANK.filter((e) => e.g === group && !(e.avoid || []).some((c) => a.cares.includes(c)));
    const lombar = a.cares.includes('lombar');
    const ranked = pool.map((e) => {
      const hit = e.cares.filter((c) => a.cares.includes(c));
      let score = e.prio;
      if (hit.length && e.prio !== 1) score += PENALTY;
      if (group === 'D' && lombar && e.safe) score -= 10;
      if (e.hard && (p.age >= 60 || p.age < 14)) score += PENALTY;
      return { e, hit, score };
    }).sort((x, y) => x.score - y.score);
    return ranked.slice(0, n).sort((x, y) => x.e.order - y.e.order);
  }
  function itemFor(r, a, p, group, extra) {
    const { e, hit } = r;
    const l = a.level;
    if (group === 'C') {
      let high = !a.noImpact && !hit.length;
      const why = [];
      if (!high) why.push(hit.length ? `versão adaptada por causa ${CARE_NAME[hit[0]]}` : 'versão sem impacto');
      if (high && e.move && p.space === 'small') { high = false; why.push('sem deslocamento: espaço pequeno'); }
      return { id: e.id, name: high ? e.v.high : e.v.low, muscles: e.muscles, tip: e.tip, impact: high, why: why.join(' · '), ...extra };
    }
    const idx = hit.length ? 0 : l - 1;
    const why = hit.length ? `versão leve por causa ${CARE_NAME[hit[0]]}` : '';
    return { id: e.id, name: e.v[idx], variant: idx, muscles: e.muscles, tip: e.tip, side: !!e.side, why, _ex: e };
  }

  function estimate(w, goal) {
    // segundos aproximados de trabalho + descanso
    const perRep = goal === 'forca' || goal === 'mob' ? 4 : 3;
    let t = 0;
    w.items.forEach((it) => { const work = (it.secs || it.reps * perRep) * (it.side ? 2 : 1); t += w.sets * (work + w.rest); });
    if (w.finisher) w.finisher.items.forEach((it) => { t += it.secs + 15; });
    return Math.round((t + (w.warm + w.cool) * 60) / 60);
  }

  function strength(group, a, p, n) {
    const l = a.level, goal = p.goal;
    const g = GOAL[goal];
    const w = {
      key: group, name: _GROUPS[group].name, focus: _GROUPS[group].focus,
      format: g.format, sets: setsFor(l, p.minutes), rest: restFor(goal, l), tempo: g.tempo || null,
      warm: p.age >= 60 ? 5 : 3, cool: goal === 'mob' ? 5 : 2, items: []
    };
    let list;
    if (group === 'AB') {
      const na = Math.ceil(n / 2);
      list = pick('A', a, p, na).concat(pick('B', a, p, n - na));
    } else list = pick(group, a, p, n);
    w.items = list.map((r) => { const it = itemFor(r, a, p, group); Object.assign(it, dose(it._ex, goal, l)); delete it._ex; return it; });
    if (goal === 'peso' && p.minutes >= 25) {
      w.finisher = { label: 'Bloco final de condicionamento', rounds: 1, items: pick('C', a, p, 2).map((r) => itemFor(r, a, p, 'C', { secs: 30 })) };
    }
    w.minutes = estimate(w, goal); w._goal = goal;
    return w;
  }

  function conditioning(a, p, n) {
    const l = a.level;
    const work = (p.goal === 'cond' ? [30, 40, 45] : [30, 35, 40])[l - 1];
    const w = {
      key: 'C', name: _GROUPS.C.name, focus: _GROUPS.C.focus, format: 'circuit',
      sets: l === 1 ? 2 : l === 3 && p.minutes === 40 ? 4 : 3, rest: l === 1 ? 30 : 20, tempo: null,
      warm: p.age >= 60 ? 5 : 3, cool: p.goal === 'mob' ? 5 : 2, items: []
    };
    w.items = pick('C', a, p, n).map((r) => itemFor(r, a, p, 'C', { secs: work }));
    w.minutes = estimate(w, p.goal); w._goal = p.goal;
    return w;
  }

  function abs(a, p) {
    const l = a.level, n = p.minutes === 15 ? 3 : 4;
    const w = {
      key: 'D', name: _GROUPS.D.name, focus: _GROUPS.D.focus, format: 'circuit', optional: true,
      sets: l === 1 ? 2 : 3, rest: 20, tempo: null, warm: 1, cool: 1, items: []
    };
    w.items = pick('D', a, p, n).map((r) => { const it = itemFor(r, a, p, 'D'); const e = it._ex; delete it._ex; it[e.dose] = e.base[l - 1]; return it; });
    w.minutes = estimate(w, 'cond');
    return w;
  }

  // ajusta para caber no tempo escolhido: primeiro tira exercícios (mínimo 3), depois séries (mínimo 2), depois encurta o descanso
  function fit(build, minutes, n0, minRest) {
    const limit = minutes * 1.2;
    let n = n0, w = build(n);
    while (w.minutes > limit && n > 3) { n -= 1; w = build(n); }
    while (w.minutes > limit && w.sets > 2) { w.sets -= 1; w.minutes = estimate(w, w._goal); }
    while (w.minutes > limit && w.rest > minRest) { w.rest = Math.max(minRest, w.rest - 15); w.minutes = estimate(w, w._goal); }
    delete w._goal;
    return w;
  }

  /* ---------- semana ---------- */
  function week(days, p) {
    const d = days.slice().sort((x, y) => x - y);
    const base = SEQ[d.length];
    // gira a sequência até o mesmo treino não cair em dias seguidos (inclusive domingo → segunda)
    let seq = base;
    for (let r = 0; r < base.length; r++) {
      const s = base.slice(r).concat(base.slice(0, r));
      let ok = true;
      for (let i = 0; i < d.length; i++) {
        const j = (i + 1) % d.length;
        const gap = j === 0 ? d[0] + 7 - d[i] : d[j] - d[i];
        if (gap === 1 && s[i] === s[j]) ok = false;
      }
      if (ok) { seq = s; break; }
    }
    const plan = d.map((day, i) => ({ day, keys: [seq[i]] }));
    // treino D: depois de A e C (ou do corpo todo e C); 1 vez para quem está começando, até 3 para os demais
    const want = (p.exp | 0) === 0 ? 1 : 3;
    let placed = 0;
    ['A', 'C', 'AB'].forEach((k) => plan.forEach((x) => { if (placed < want && x.keys[0] === k && x.keys.length === 1) { x.keys.push('D'); placed++; } }));
    return plan;
  }

  /* ---------- plano completo ---------- */
  function generate(p) {
    const a = analyze(p);
    const n0 = SIZE[p.minutes] || 5;
    const days = p.days && p.days.length >= 2 ? p.days : DEFAULT_DAYS[3];
    const workouts = {};
    const keys = days.length === 2 ? ['AB', 'C'] : ['A', 'B', 'C'];
    keys.forEach((k) => {
      workouts[k] = k === 'C' ? fit((n) => conditioning(a, p, n), p.minutes, n0, 15) : fit((n) => strength(k, a, p, n), p.minutes, n0, p.goal === 'forca' ? 45 : 20);
    });
    workouts.D = abs(a, p);
    const notes = a.notes.slice();
    notes.unshift(`Objetivo: ${GOAL[p.goal].label.toLowerCase()}. ${GOAL[p.goal].format === 'circuit' ? 'Treinos em circuito, um exercício atrás do outro.' : 'Série por série, com descanso entre elas.'}`);
    return {
      v: 1, created: new Date().toISOString(),
      level: a.level, noImpact: a.noImpact, goal: p.goal, minutes: p.minutes,
      notes, workouts, week: week(days, p), phase: 1
    };
  }

  /* ---------- textos ---------- */
  function doseText(it, w) {
    const amt = it.range || (it.secs ? `${it.secs} s` : `${it.reps}`);
    const side = it.side ? ' por lado' : '';
    if (w.format === 'circuit') return `${amt}${side}`;
    return `${it.sets || w.sets} × ${amt}${side}`;
  }
  function formatText(w) {
    if (w.format === 'circuit') return `Circuito · ${w.sets} voltas · ${w.rest} s de descanso entre exercícios`;
    return `${w.sets} ${w.sets === 1 ? 'série' : 'séries'} · ${w.rest} s de descanso${w.tempo ? ' · ' + w.tempo : ''}`;
  }

  return { generate, analyze, doseText, formatText, DAY_NAMES, DAY_SHORT, DEFAULT_DAYS, GOAL };
})();

if (typeof module !== 'undefined') module.exports = { Planner };
