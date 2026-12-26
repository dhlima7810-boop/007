/* Teste do gerador: node tests/gerador.test.js
   Gera milhares de perfis e confere as regras do GERADOR.md. */
const path = require('path');
const { BANK } = require(path.join(__dirname, '../src/bank.js'));
const { Planner } = require(path.join(__dirname, '../src/planner.js'));
const byId = Object.fromEntries(BANK.map((e) => [e.id, e]));

let fails = 0, count = 0, worst = 0;
const fail = (p, msg) => { fails++; if (fails <= 25) console.log('FALHA:', msg, JSON.stringify(p)); };

const AGES = [12, 15, 17, 25, 40, 55, 59, 60, 75, 90];
const CARES = [[], ['joelho'], ['ombro'], ['lombar'], ['punho'], ['joelho', 'lombar'], ['ombro', 'punho'], ['joelho', 'ombro', 'lombar', 'punho']];
const DAYSETS = [[0, 3], [5, 6], [0, 6], [0, 2, 4], [4, 5, 6], [0, 1, 3, 4], [0, 1, 5, 6], [0, 1, 2, 3, 4], [2, 3, 4, 5, 6], [0, 1, 2, 3, 4, 5], [1, 2, 3, 4, 5, 6]];
const BODIES = [[null, null], [170, 65], [160, 85], [180, 120]];

for (const age of AGES) for (const exp of [0, 1, 2]) for (const goal of ['forca', 'cond', 'peso', 'mob'])
for (const minutes of [15, 25, 40]) for (const cares of CARES) for (const days of DAYSETS)
for (const [height, weight] of BODIES) for (const space of ['ok', 'small']) for (const jump of [true, false]) {
  const p = { age, exp, goal, minutes, cares, days, height, weight, space, jump };
  let pl;
  try { pl = Planner.generate(p); } catch (e) { fail(p, 'erro: ' + e.message); continue; }
  count++;
  if (pl.level < 1 || pl.level > 3) fail(p, 'nível fora de 1..3');
  const bmi = height ? weight / Math.pow(height / 100, 2) : 0;
  const mustNoImpact = !jump || age >= 55 || cares.includes('joelho') || bmi >= 30;
  if (pl.noImpact !== mustNoImpact) fail(p, 'modo sem impacto errado');

  const keys = Object.keys(pl.workouts);
  const expect = days.length === 2 ? ['AB', 'C', 'D'] : ['A', 'B', 'C', 'D'];
  if (keys.join() !== expect.join()) fail(p, 'treinos errados: ' + keys);

  for (const k of keys) {
    const w = pl.workouts[k];
    const items = w.items.concat(w.finisher ? w.finisher.items : []);
    if (w.items.length < 3) fail(p, `${k}: menos de 3 exercícios`);
    const max = k === 'D' ? 4 : { 15: 4, 25: 5, 40: 6 }[minutes];
    if (w.items.length > max) fail(p, `${k}: exercícios demais para ${minutes} min`);
    if (new Set(w.items.map((i) => i.id)).size !== w.items.length) fail(p, `${k}: exercício repetido`);
    if (k !== 'D') worst = Math.max(worst, w.minutes / minutes);
    for (const it of items) {
      const e = byId[it.id];
      if ((e.avoid || []).some((c) => cares.includes(c))) fail(p, `${k}: ${it.id} deveria ter saído`);
      if (pl.noImpact && it.impact) fail(p, `${k}: ${it.id} com impacto no modo sem impacto`);
      if (space === 'small' && it.impact && e.move) fail(p, `${k}: ${it.id} com deslocamento em espaço pequeno`);
      const hit = e.cares.some((c) => cares.includes(c));
      if (hit && e.g !== 'C' && it.variant !== 0) fail(p, `${k}: ${it.id} não usou a versão leve`);
      if (hit && it.impact) fail(p, `${k}: ${it.id} com impacto apesar do cuidado`);
      if (!(it.reps > 0 || it.secs > 0)) fail(p, `${k}: ${it.id} sem dose`);
    }
  }

  const wk = pl.week;
  if (wk.length !== days.length) fail(p, 'semana com número de dias errado');
  for (let i = 0; i < wk.length; i++) {
    const j = (i + 1) % wk.length;
    const gap = j === 0 ? wk[0].day + 7 - wk[i].day : wk[j].day - wk[i].day;
    if (gap === 1 && wk[i].keys[0] === wk[j].keys[0] && wk.length < 7) fail(p, 'mesmo treino em dias seguidos');
  }
  const dCount = wk.filter((x) => x.keys.includes('D')).length;
  if (dCount > (exp === 0 ? 1 : 3) || dCount < 1) fail(p, 'quantidade de treino D errada: ' + dCount);
}

// exemplos do GERADOR.md
const ex2 = Planner.generate({ age: 62, height: 160, weight: 85, exp: 0, goal: 'peso', days: [0, 2, 4], minutes: 15, cares: ['joelho'], space: 'ok', jump: true });
const names = (k) => ex2.workouts[k].items.map((i) => i.id).join(',');
if (names('A') !== 'flexao,remada,ytw,superman') fail({}, 'exemplo 2, treino A: ' + names('A'));
if (names('B') !== 'agachamento,ponte,panturrilha,lateral') fail({}, 'exemplo 2, treino B: ' + names('B'));
if (names('C') !== 'joelhoalto,escalador,polichinelo,boxe') fail({}, 'exemplo 2, treino C: ' + names('C'));

console.log(`${count} perfis testados · ${fails} falha(s) · treino mais longo = ${(worst * 100).toFixed(0)}% do tempo escolhido`);
if (worst > 1.3) { fails++; console.log('FALHA: algum treino passa de 130% do tempo escolhido'); }
process.exit(fails ? 1 : 0);
