/* PROTOCOLO 007 · teste de ponta a ponta no celular e no computador.
   Roda com: NODE_PATH=$(npm root -g) node tests/e2e.test.js   (precisa do Playwright com Chromium)
   Percorre a abertura, o recrutamento, o plano, os treinos, todas as páginas de exercício, um treino guiado
   do início ao fim, as cinco abas, os ajustes e o vilão. Falha se alguma etapa der errado ou a página lançar erro. */
const path = require('path');
const { chromium } = require('playwright');
const FILE = 'file://' + path.resolve(__dirname, '..', 'index.html');

let fails = 0;
const ok = (cond, msg) => { if (!cond) { fails++; console.log('  FALHOU:', msg); } };

(async () => {
  const b = await chromium.launch();
  for (const [name, w, h, touch] of [['celular', 390, 844, true], ['computador', 1440, 900, false]]) {
    console.log(`— ${name}`);
    const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch });
    const p = await ctx.newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(String(e)));
    p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    const view = () => p.evaluate(() => document.querySelector('.view.is-active').id);
    const wait = (ms) => p.waitForTimeout(ms);

    // abertura → recrutamento → plano completo
    await p.goto(FILE);
    await p.click('#skipBtn'); await wait(1500);
    await p.click('#startBtn'); await wait(1600);
    ok(await view() === 'onboard', 'abre o recrutamento');
    await p.click('#obCombined'); await wait(1600);
    ok(await view() === 'plan', 'mostra o plano');

    // treinos → treino A → todas as páginas de exercício
    await p.evaluate(() => __p007.go('trainings')); await wait(1600);
    ok(await p.$$eval('#trainings .wcard', (e) => e.length) >= 3, 'cartões dos treinos');
    await p.click('#trainings .wcard[data-w="A"]'); await wait(1600);
    ok(await view() === 'workout', 'abre o treino A');
    const items = await p.$$eval('#wList .xrow', (e) => e.length);
    await p.click('#wList .xrow >> nth=0'); await wait(1600);
    ok(await view() === 'exercise', 'abre a página do exercício');
    let pages = 1;
    while (!(await p.isDisabled('#xNext')) && pages < 40) { await p.click('#xNext'); await wait(120); pages++; }
    ok(pages === items, `percorre os ${items} exercícios (${pages})`);

    // treino guiado do início ao fim
    await p.click('#xBack'); await wait(1600);
    await p.click('#wStart'); await wait(1600);
    ok(await view() === 'run', 'abre o treino guiado');
    await p.focus('#rHold'); await p.keyboard.press('Enter'); await wait(4300);
    let k = 0;
    while (await p.isHidden('#rDebrief') && k < 150) { k++; await p.click('#rMain'); await wait(50); }
    ok(await p.isVisible('#rDebrief'), 'chega ao relatório do treino');
    await p.click('#rFeel [data-feel="medida"]'); await p.click('#rSave'); await wait(1800);
    ok(await p.evaluate(() => JSON.parse(localStorage.getItem('p007.v2')).history.length) === 1, 'salva o treino no histórico');

    // depois de salvar volta ao treino; a barra de navegação some nas subpáginas e volta na Central
    ok(await view() === 'workout', 'volta ao treino depois de salvar');
    await p.click('#workout .topbar .icon-btn'); await wait(1600);
    // as cinco abas pela barra de navegação
    for (const tab of ['central', 'trainings', 'library', 'progress', 'agent']) {
      await p.click(`#dock button[data-go="${tab}"]`); await wait(1500);
      ok(await view() === tab, `aba ${tab}`);
    }
    // biblioteca: tocar no músculo filtra
    await p.click('#dock button[data-go="library"]'); await wait(1500);
    const all = await p.textContent('#libCount');
    await p.locator('#libBody [data-m="quad"] path').first().dispatchEvent('click'); await wait(400);
    ok(await p.textContent('#libCount') !== all, 'mapa do corpo filtra a biblioteca');

    // ajustes
    await p.evaluate(() => __p007.go('settings')); await wait(1500);
    ok(await view() === 'settings', 'abre os ajustes');

    // vilão: ameaça → tenente → tarja → enfrentar
    await p.evaluate(() => __p007.go('threat')); await wait(1500);
    ok(await p.$$eval('.lt-card', (e) => e.length) === 3, 'três tenentes');
    await p.click('.lt-card >> nth=0'); await wait(1500);
    await p.click('.tarja >> nth=0');
    ok(await p.$$eval('.tarja.open', (e) => e.length) === 1, 'tarja revela o texto');
    await p.click('#ltFight'); await wait(1500);
    ok(['run', 'workout'].includes(await view()), 'enfrentar abre o treino');

    ok(errs.length === 0, 'sem erros na página: ' + errs.join(' | '));
    await ctx.close();
  }
  await b.close();
  console.log(fails ? `e2e: ${fails} falha(s)` : 'e2e: tudo certo');
  process.exit(fails ? 1 : 0);
})();
