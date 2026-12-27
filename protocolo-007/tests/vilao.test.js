// node tests/vilao.test.js — regras do vilão
const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx = {}; vm.createContext(ctx);
for (const f of ['data.js', 'bank.js', 'planner.js', 'content.js', 'combinado.js', 'vilao.js'])
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../src', f), 'utf8').replace(/^const (\w+) =/gm, 'var $1 =').replace(/if \(typeof module[^\n]*\n?/g, ''), ctx);
const { Vilao, Combinado, Planner } = ctx;
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('FALHA:', m); } };
const D = 864e5, t0 = new Date(2027, 0, 4, 12).getTime(); // uma segunda-feira
const plan = Combinado.build(); plan.created = t0;
const h = (day, key) => ({ at: new Date(t0 + day * D + 3 * 36e5).toISOString(), key });
let V = Vilao.state(plan, [], null, t0);
ok(V.lts.map((l) => l.key).join() === 'A,B,C', 'tenentes ligados a A, B, C');
ok(V.overall === 100 && V.interception.kind === 'intro', 'começa em 100% com mensagem de boas-vindas');
// 5 semanas cumprindo seg/qua/sex
const H = []; for (let w = 0; w < 5; w++) { H.push(h(w * 7, 'A'), h(w * 7 + 2, 'B'), h(w * 7 + 4, 'C')); }
V = Vilao.state(plan, H.slice(0, 3), null, t0 + 4 * D);
ok(V.lts.every((l) => l.infl === 80 && l.wins === 1), 'um treino tira 20%');
V = Vilao.state(plan, H, null, t0 + 32 * D);
ok(V.lts.every((l) => l.defeated) && V.confrontReady, 'cinco semanas vencem os três');
// parado: a influência volta a subir depois de 3 dias, sem passar de 100
V = Vilao.state(plan, H.slice(0, 3), null, t0 + 14 * D);
ok(V.lts[0].infl > 80 && V.lts[0].infl <= 100, 'dias parados fazem subir');
ok(V.idleDays === 10 && V.interception && V.interception.kind === 'sumido', 'sumiu uma semana: mensagem do chefe');
V = Vilao.state(plan, H.slice(0, 3), null, t0 + 8 * D);
ok(V.interception && ['hesitacao', 'cansaco', 'rotina'].includes(V.interception.kind), 'parado 4 dias: mensagem de um tenente');
V = Vilao.state(plan, H.slice(0, 3), null, t0 + 5 * D);
ok(!V.interception, 'sem mensagem quando está em dia');
// vencido continua vencido
const H2 = H.concat([h(60, 'A')]);
ok(Vilao.state(plan, H2, null, t0 + 200 * D).lts.every((l) => l.defeated), 'tenente vencido não volta');
// confronto e temporada 2 mais difícil
const c = Vilao.confront(plan); ok(c.items.length >= 5 && c.format === 'circuit', 'confronto mistura os treinos');
ok(!c.items.some((it) => it.sets === 1), 'confronto sem o bloco de 1 min');
const V2 = Vilao.state(plan, [], { n: 2, start: t0 }, t0);
ok(V2.hit === 15 && V2.toWin === 7, 'temporada 2: cada treino tira 15%');
// plano gerado de 2 dias: terceiro tenente vale para qualquer treino
const g = Planner.generate({ code: 'L', age: 30, exp: 1, goal: 'forca', days: [1, 4], minutes: 25, cares: [], space: 'ok', jump: true });
const L = Vilao.links(g); ok(L[0].key === 'AB' && L[1].key === 'C' && L[2].key === null, 'plano de 2 dias');
console.log(fail ? `${fail} falha(s)` : 'vilão: tudo certo'); process.exit(fail ? 1 : 0);
