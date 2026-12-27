/* ===== O vilão: LETARGO =====
   O inimigo é o que faz a pessoa desistir de treinar. Três tenentes, um por treino do plano.
   Cada treino feito derruba a influência do tenente ligado a ele; dias parados fazem ela voltar
   a subir devagar, sem punir. Com os três vencidos, abre o confronto final contra Viktor Torpor. */
const Vilao = (() => {
  const DAY = 864e5;
  const BOSS = { name: 'Viktor Torpor', org: 'LETARGO',
    about: 'Organização que vive da desistência alheia. Não ataca de frente: espera você adiar, cansar e se acomodar.' };
  const LTS = [
    { id: 'hesitacao', name: 'A Hesitação', alias: 'Codinome: AMANHÃ', power: 'Faz você adiar o começo.',
      dossier: [['Especialidade', 'Convencer o agente de que hoje não é um bom dia.'], ['Método', 'Sussurra "começo segunda" e "só mais cinco minutos".'],
        ['Ponto fraco', 'Os primeiros cinco minutos. Depois do aquecimento ela perde a força.'], ['Ordem', 'Enfrente-a começando, mesmo sem vontade.']] },
    { id: 'cansaco', name: 'O Cansaço', alias: 'Codinome: CHUMBO', power: 'Faz você parar no meio.',
      dossier: [['Especialidade', 'Pesar braços e pernas na metade do treino.'], ['Método', 'Transforma descanso de 60 s em desistência.'],
        ['Ponto fraco', 'Respiração controlada e uma série de cada vez.'], ['Ordem', 'Termine o treino, mesmo que seja na versão mais leve.']] },
    { id: 'rotina', name: 'A Rotina', alias: 'Codinome: SOFÁ', power: 'Faz você trocar o treino pelo sofá.',
      dossier: [['Especialidade', 'Encher o horário do treino com qualquer outra coisa.'], ['Método', 'Celular, série, "depois eu faço".'],
        ['Ponto fraco', 'Horário fixo e lembrete na agenda.'], ['Ordem', 'Apareça no horário marcado, semana após semana.']] }
  ];
  const HIT = [20, 15, 12];   // quanto cada treino derruba, por temporada (vai ficando mais difícil)
  const RISE = [3, 4, 5];     // quanto sobe por dia parado, depois de 3 dias sem treinar
  const GRACE = 3;

  // liga cada tenente a um treino do plano (sem os opcionais)
  function links(plan) {
    const keys = ['A', 'B', 'AB', 'C'].filter((k) => plan && plan.workouts[k] && !plan.workouts[k].optional);
    return LTS.map((l, i) => Object.assign({}, l, { key: keys[i] || null })); // null = qualquer treino conta
  }

  const dayOf = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };

  function state(plan, history, season0, now = Date.now()) {
    const season = Object.assign({ n: 1, start: (plan && plan.created) || now }, season0 || {});
    const lv = Math.min(season.n, 3) - 1, hit = HIT[lv], rise = RISE[lv];
    const L = links(plan).map((l) => Object.assign(l, { infl: 100, wins: 0, defeated: false, defeatedAt: null }));
    const H = (history || []).filter((h) => new Date(h.at).getTime() >= season.start && h.key !== 'confronto').sort((a, b) => new Date(a.at) - new Date(b.at));
    const byDay = {};
    H.forEach((h) => { (byDay[dayOf(h.at)] = byDay[dayOf(h.at)] || []).push(h); });
    let idle = 0;
    for (let d = dayOf(season.start); d <= dayOf(now); d += DAY) {
      const today = byDay[d] || [];
      if (today.length) idle = 0; else idle++;
      today.forEach((h) => {
        const l = L.find((x) => !x.defeated && x.key === h.key) || L.find((x) => !x.defeated && x.key === null);
        if (!l) return;
        l.wins++; l.infl = Math.max(0, l.infl - hit);
        if (l.infl === 0) { l.defeated = true; l.defeatedAt = d; }
      });
      if (idle > GRACE) L.forEach((l) => { if (!l.defeated) l.infl = Math.min(100, l.infl + rise); });
    }
    const last = H.length ? new Date(H[H.length - 1].at).getTime() : season.start;
    const idleDays = Math.floor((dayOf(now) - dayOf(last)) / DAY);
    const overall = Math.round(L.reduce((a, l) => a + l.infl, 0) / L.length);
    const confrontReady = L.every((l) => l.defeated);
    const won = (history || []).some((h) => h.key === 'confronto' && new Date(h.at).getTime() >= season.start);
    return { season, lts: L, overall, idleDays, confrontReady, won, hit, toWin: Math.ceil(100 / hit), interception: interception(L, idleDays, H.length, now) };
  }

  // mensagens interceptadas: aparecem quando você some, ou na primeira vez
  const MSGS = {
    intro: ['Então a agência mandou mais um. Vamos ver quanto tempo você dura.', 'Ignore. Ele conta com a sua dúvida. Comece pelo primeiro treino.'],
    hesitacao: ['Hoje não é um bom dia, agente. Amanhã você começa. Ou depois.', 'É ela falando. Cinco minutos de aquecimento e ela some.'],
    cansaco: ['Você parou no meio da última vez. Por que voltar agora?', 'Não precisa ser perfeito. Versão leve conta. Volte.'],
    rotina: ['Sentimos sua falta, agente. Fique mais um dia no sofá.', 'Horário marcado, roupa separada. Responda com um treino.'],
    sumido: ['Uma semana inteira. A LETARGO agradece a sua colaboração.', 'Recomeçar não é falhar. Um treino curto já vira o jogo.']
  };
  function interception(L, idleDays, total, now) {
    let k = null;
    if (!total) k = 'intro';
    else if (idleDays >= 7) k = 'sumido';
    else if (idleDays >= GRACE) { const alive = L.filter((l) => !l.defeated); k = alive.length ? alive.sort((a, b) => b.infl - a.infl)[0].id : null; }
    if (!k) return null;
    const [from, reply] = MSGS[k];
    return { id: `${k}-${dayOf(now)}`, kind: k, from: k === 'intro' || k === 'sumido' ? BOSS.name : (LTS.find((l) => l.id === k) || {}).name, text: from, reply };
  }

  // confronto final: mistura dois exercícios de cada treino, em circuito
  function confront(plan) {
    const keys = ['A', 'B', 'AB', 'C'].filter((k) => plan.workouts[k]);
    const items = [];
    keys.forEach((k) => {
      plan.workouts[k].items.filter((it) => it.sets !== 1 && !items.some((x) => x.id === it.id)).slice(0, 2)
        .forEach((it) => items.push(Object.assign({}, it, { why: `vem do Treino ${k === 'AB' ? 'A+B' : k}` })));
    });
    return { name: 'Confronto final', focus: `Contra ${BOSS.name}: o melhor de cada treino, em circuito`, minutes: 25, warm: 4, cool: 3, sets: 3, rest: 30, format: 'circuit', items };
  }

  return { BOSS, LTS, state, links, confront, GRACE };
})();

if (typeof module !== 'undefined') module.exports = { Vilao };
