/* ===== Silhueta anatômica (frente e costas) =====
   Desenho próprio em SVG: contorno do corpo com contorno luminoso e cada músculo separado,
   sombreado em degradê. Body.muscles(treino) descobre os grupos que o treino trabalha (pelo campo
   "muscles" do banco) e Body.svg(grupos) acende esses grupos em dourado. */
const Body = (() => {
  const MAP = [[/Peito/i, ['peito']], [/Costas|Dorsal|Trapézio/i, ['costas']], [/Ombro/i, ['ombros']], [/Tríceps/i, ['triceps']], [/Bíceps/i, ['biceps']],
    [/Braço/i, ['biceps', 'triceps']], [/Abdômen|Core/i, ['abdomen']], [/Oblíquo/i, ['obliquos']], [/Glúteo|Quadril/i, ['gluteos']], [/Coxa|Quadríceps|Perna/i, ['quad']],
    [/Posterior/i, ['posterior']], [/Panturrilha|Tornozelo/i, ['pant']], [/Lombar/i, ['lombar']], [/Corpo todo|Coração/i, ['quad', 'pant', 'ombros']]];
  function of(str) { const out = new Set(); MAP.forEach(([re, g]) => { if (re.test(str || '')) g.forEach((x) => out.add(x)); }); return out; }
  function muscles(w) {
    const all = (typeof BANK !== 'undefined' ? BANK : []).concat(typeof EXTRA_BANK !== 'undefined' ? EXTRA_BANK : []);
    const out = new Set();
    (w.items || []).forEach((it) => { const b = all.find((x) => x.id === it.id); if (b) of(b.muscles).forEach((g) => out.add(g)); });
    return out;
  }

  // metade esquerda do contorno (a direita é espelhada em x = 100)
  const OUTLINE = 'M100 76L92 78C80 84 66 86 56 92C44 98 40 112 40 126C38 142 36 158 34 172C32 190 28 206 24 224C22 236 18 244 16 254C10 262 8 274 12 286C16 294 24 292 28 282C30 272 32 262 36 254C42 236 48 216 52 196C54 182 56 168 58 156L62 150C64 176 66 196 64 214C62 226 62 236 64 248C62 270 60 296 62 320C64 340 66 352 66 362C64 380 62 398 66 414C68 426 70 436 70 444C64 450 60 456 64 460L90 460C90 452 88 446 86 440C88 420 90 398 88 380C88 370 90 362 92 354C94 330 96 306 98 286L100 280Z';
  const DELT = 'M58 94C46 98 42 112 42 128C46 136 52 138 56 134C58 120 62 106 66 98Z';
  const ARM = 'M44 138C40 152 38 166 40 180C44 186 50 184 52 176C54 162 56 150 56 140C52 136 48 135 44 138Z';
  const FORE = 'M38 190C34 204 30 220 28 236C32 240 38 238 40 232C44 218 48 204 50 192C46 186 40 186 38 190Z';
  const FRONT = [
    ['costas', 'M92 80C82 86 70 88 60 92C72 95 84 97 96 99Z'], ['ombros', DELT],
    ['peito', 'M98 100C86 98 72 100 64 106C60 118 60 132 66 140C78 146 90 144 98 138Z'],
    ['biceps', ARM], ['', FORE],
    ['abdomen', 'M98 148L87 148C85 155 85 162 87 168L98 168ZM98 172L87 172C85 179 85 186 87 192L98 192ZM98 196L87 196C85 205 86 213 89 221L98 221ZM98 225L90 225C91 243 94 260 98 272Z'],
    ['obliquos', 'M82 150C74 152 68 158 66 168C66 186 66 204 68 220C74 224 80 224 84 220C82 196 82 172 82 150Z'],
    ['quad', 'M66 262C62 284 62 308 66 330C70 342 76 344 78 336C78 310 76 284 72 262ZM76 258C72 280 72 306 78 332C84 342 90 340 92 330C94 306 92 280 88 258C84 252 80 252 76 258ZM92 296C88 312 88 328 92 340C96 344 98 336 98 326C98 314 96 302 92 296ZM98 262C93 270 91 282 91 292L98 294Z'],
    ['pant', 'M68 372C64 388 64 404 68 418C72 422 74 414 74 404C74 390 72 378 68 372ZM86 372C82 384 82 400 84 414C88 418 90 410 90 398C90 386 88 378 86 372Z']];
  const BACK = [
    ['costas', 'M100 74C92 80 80 86 62 92C74 102 88 112 100 124Z'], ['ombros', DELT],
    ['costas', 'M98 128C88 116 76 110 66 106C70 120 82 132 98 138Z'],
    ['costas', 'M64 116C60 136 62 160 68 186C76 200 88 207 98 209L98 142C88 130 76 120 64 116Z'],
    ['triceps', ARM], ['', FORE],
    ['lombar', 'M98 213C90 213 82 211 76 207C76 222 80 236 90 244L98 246Z'],
    ['gluteos', 'M98 250C86 244 72 246 66 258C62 274 66 292 78 298C88 300 96 296 98 290Z'],
    ['posterior', 'M66 302C62 320 64 342 70 356C76 360 80 352 80 340C80 322 78 308 76 302ZM82 302C80 320 82 340 88 354C92 358 96 350 96 340C96 322 94 308 90 302Z'],
    ['pant', 'M68 368C62 382 64 400 72 408C78 404 80 392 80 380C78 372 74 366 68 368ZM84 368C80 380 82 396 88 406C92 402 94 390 92 378C90 370 88 366 84 368Z']];
  const MIR = 'matrix(-1 0 0 1 200 0)';
  const pair = (d) => `<path d="${d}"/><path d="${d}" transform="${MIR}"/>`;
  function fig(list, on, face) {
    return `<g class="b-base"><path d="${OUTLINE}"/><path d="${OUTLINE}" transform="${MIR}"/><ellipse cx="100" cy="42" rx="21" ry="27"/><path d="M90 62h20v18H90z"/></g>
      ${face ? '' : '<path class="b-face" d="M100 24v34"/>'}
      ${list.map(([g, d]) => `<g class="m${g ? '' : ' n'}${g && on.has(g) ? ' on' : ''}"${g ? ` data-m="${g}"` : ''}>${pair(d)}</g>`).join('')}`;
  }
  const NAMES = { peito: 'peito', costas: 'costas', ombros: 'ombros', triceps: 'tríceps', biceps: 'bíceps', abdomen: 'abdômen', obliquos: 'oblíquos', gluteos: 'glúteos', quad: 'coxas', posterior: 'posterior da coxa', pant: 'panturrilhas', lombar: 'lombar' };
  function svg(on, label) {
    on = on || new Set();
    const txt = label || (on.size ? `Músculos trabalhados: ${[...on].map((g) => NAMES[g]).join(', ')}` : 'Silhueta do corpo');
    return `<svg class="body-svg" viewBox="0 0 420 484" role="img" aria-label="${txt}">
      <defs>
        <linearGradient id="bgBase" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#34363a"/><stop offset="1" stop-color="#17181a"/></linearGradient>
        <linearGradient id="bgMus" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8b8f96"/><stop offset="1" stop-color="#4a4d52"/></linearGradient>
        <linearGradient id="bgOn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6e0a4"/><stop offset=".55" stop-color="#d2b06a"/><stop offset="1" stop-color="#9c7a3c"/></linearGradient>
        <radialGradient id="bgLight" cx=".35" cy=".25" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
      </defs>
      <g class="fig">${fig(FRONT, on, true)}</g>
      <g class="fig" transform="translate(220 0)">${fig(BACK, on, false)}</g>
      <text x="100" y="480" class="fig-t">FRENTE</text><text x="320" y="480" class="fig-t">COSTAS</text></svg>`;
  }
  return { muscles, svg, of };
})();
