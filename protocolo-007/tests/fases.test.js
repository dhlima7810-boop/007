// node tests/fases.test.js — confere as regras das fases nos dois tipos de plano
const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx = {}; vm.createContext(ctx);
for (const f of ['data.js', 'bank.js', 'planner.js', 'content.js', 'combinado.js', 'fases.js'])
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../src', f), 'utf8').replace(/^const (\w+) =/gm, 'var $1 =').replace(/if \(typeof module[^\n]*\n?/g, ''), ctx);
const { Fases, Planner, Combinado, BANK, EXTRA_BANK } = ctx;
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('FALHA:', m); } };
const bank = BANK.concat(EXTRA_BANK);
ok(Fases.bumpRange('8–12', 2) === '10–14', 'faixa de repetições');
ok(Fases.bumpRange('15–20 s', 5) === '20–25 s', 'faixa de tempo');
ok(Fases.bumpRange('1 min', 0) === '1 min', 'sem mudança');
const plans = [Combinado.build(), Planner.generate({ code: 'D', age: 16, height: 181, weight: 53, exp: 1, goal: 'forca', days: [0, 2, 4], minutes: 25, cares: [], space: 'ok', jump: false })];
for (const p of plans) {
  const p2 = Fases.apply(p, 2, bank), p3 = Fases.apply(p, 3, bank);
  for (const k of Object.keys(p.workouts)) {
    ok(p2.workouts[k].sets === Math.min(p.workouts[k].sets + 1, 4), `fase 2 soma uma série (${k})`);
    p.workouts[k].items.forEach((it, i) => {
      const b = p2.workouts[k].items[i], c = p3.workouts[k].items[i];
      if (it.secs && it.sets !== 1) ok(b.secs === it.secs + 5, `fase 2 +5 s (${it.id})`);
      if (it.sets === 1) ok(b.secs === it.secs, `bloco de 1 min não muda (${it.id})`);
      const canUp = it.next || (bank.find((x) => x.id === it.id) && Array.isArray(bank.find((x) => x.id === it.id).v) && it.variant < 2);
      if (canUp) ok(c.name !== it.name, `fase 3 troca a versão (${it.id})`);
    });
  }
  ok(p3.notes[0].startsWith('Fase 3 de 3'), 'nota da fase');
  ok(Fases.apply(p3, 3, bank).notes.filter((n) => /^Fase/.test(n)).length === 1, 'nota da fase não duplica');
  ok(p.workouts.A.sets === plans[plans.indexOf(p)].workouts.A.sets, 'plano original não muda');
}
const D = Fases.decide;
ok(D({ ease: 'medida', freq: 'todos', pain: 'nao' }, 1).phase === 2, 'avança');
ok(D({ ease: 'facil', freq: 'quase', pain: 'nao' }, 2).phase === 3, 'avança 2→3');
ok(D({ ease: 'dificil', freq: 'todos', pain: 'nao' }, 2).phase === 2, 'difícil repete');
ok(D({ ease: 'medida', freq: 'poucos', pain: 'nao' }, 1).phase === 1, 'poucos repete');
ok(D({ ease: 'facil', freq: 'todos', pain: 'sim' }, 2).stay, 'dor mantém');
const z = D({ ease: 'medida', freq: 'todos', pain: 'nao' }, 3); ok(z.phase === 1 && z.levelUp, 'ciclo completo');
const now = Date.now();
ok(!Fases.due({ created: now - 27 * 864e5 }, now) && Fases.due({ created: now - 28 * 864e5 }, now), 'troca em 28 dias');
console.log(fail ? `${fail} falha(s)` : 'fases: tudo certo');
process.exit(fail ? 1 : 0);
