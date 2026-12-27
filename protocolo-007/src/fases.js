/* ===== Evolução por fases =====
   Ciclos de 4 semanas: Fase 1 adaptação · Fase 2 volume · Fase 3 intensidade.
   Na troca, 3 perguntas decidem se avança, repete ou recomeça um ciclo um nível acima. */
const Fases = (() => {
  const NAMES = ['', 'Adaptação', 'Volume', 'Intensidade'];
  const WHAT = ['', 'aprender os movimentos com calma', 'uma série a mais e um pouco mais de tempo nos exercícios por tempo', 'versões mais difíceis dos exercícios'];
  const DAYS = 28, DAY = 864e5;

  // "8–12" → "10–14" · "15–20 s" → "20–25 s" · sem números, fica igual
  function bumpRange(r, n) {
    if (!r || !n) return r;
    return String(r).replace(/\d+/g, (x) => String(Math.max(1, +x + n)));
  }

  function apply(plan0, phase, bank) {
    const plan = JSON.parse(JSON.stringify(plan0));
    plan.phase = phase;
    const byId = {}; (bank || []).forEach((b) => { byId[b.id] = b; });
    Object.values(plan.workouts).forEach((w) => {
      const all = w.items.concat(w.finisher ? w.finisher.items : []);
      if (phase >= 2) {
        w.sets = Math.min(w.sets + 1, 4);
        all.forEach((it) => {
          if (it.sets === 1) return; // blocos de 1 min ficam como estão
          if (it.secs) { it.secs += 5; if (it.range) it.range = bumpRange(it.range, 5); }
        });
      }
      if (phase >= 3) {
        all.forEach((it) => {
          if (it.next) { it.name = it.next; it.next = ''; it.why = 'fase 3: versão mais difícil'; return; }
          const b = byId[it.id];
          if (b && Array.isArray(b.v) && it.variant < 2) { it.variant += 1; it.name = b.v[it.variant]; it.why = 'fase 3: versão mais difícil'; }
        });
      }
      if (phase >= 2) w.minutes = Math.round(w.minutes * 1.25);
    });
    plan.notes = [`Fase ${phase} de 3 · ${NAMES[phase]}: ${WHAT[phase]}.`].concat((plan0.notes || []).filter((n) => !/^Fase \d de 3/.test(n)));
    return plan;
  }

  const start = (plan) => plan.phaseStart || plan.created || Date.now();
  const due = (plan, now = Date.now()) => now - start(plan) >= DAYS * DAY;
  const nextDate = (plan) => new Date(start(plan) + DAYS * DAY);

  // respostas → o que acontece com o plano
  function decide(ans, phase) {
    if (ans.pain === 'sim') return { phase, levelUp: false, stay: true,
      msg: 'Você continua na mesma fase. Use as versões mais leves no que doer e, se a dor continuar, converse com um médico ou profissional de educação física.' };
    if (ans.ease === 'dificil' || ans.freq === 'poucos') return { phase, levelUp: false, stay: true,
      msg: 'Você repete esta fase por mais 4 semanas. Constância primeiro, depois mais carga.' };
    if (phase < 3) return { phase: phase + 1, levelUp: false, stay: false, msg: `Subiu para a Fase ${phase + 1}: ${NAMES[phase + 1].toLowerCase()}, com ${WHAT[phase + 1]}.` };
    return { phase: 1, levelUp: true, stay: false, msg: 'Ciclo completo. Um novo ciclo começa na Fase 1, um nível acima.' };
  }

  return { NAMES, DAYS, apply, due, nextDate, decide, bumpRange };
})();

if (typeof module !== 'undefined') module.exports = { Fases };
