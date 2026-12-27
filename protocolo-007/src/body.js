/* ===== Silhueta anatômica (frente e costas) =====
   Desenho próprio em SVG, baseado na referência enviada pelo usuário: braços abertos, corpo coberto de
   músculos separados por traços escuros, joelhos marcados e contorno luminoso. Body.muscles(treino)
   descobre os grupos que o treino trabalha e Body.svg(grupos) acende esses grupos em dourado.
   Cada parte tem nome (aparece ao passar o mouse e no leitor de tela). */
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
  const NAMES = { peito: 'Peito', costas: 'Costas', ombros: 'Ombros', triceps: 'Tríceps', biceps: 'Bíceps', abdomen: 'Abdômen', obliquos: 'Oblíquos', gluteos: 'Glúteos',
    quad: 'Coxas (quadríceps)', posterior: 'Posterior da coxa', pant: 'Panturrilhas', lombar: 'Lombar', ante: 'Antebraço', joelho: 'Joelho', pesc: 'Pescoço', trap: 'Trapézio' };

  // metade esquerda do contorno, braços abertos (a direita é espelhada em x = 150)
  const OUTLINE = 'M150 95L132 98C130 110 128 118 124 122C108 128 88 130 72 136C58 142 50 156 48 172C46 196 42 222 40 246C36 268 30 296 26 320C22 336 18 348 16 358C8 368 0 384 2 400C2 410 6 418 10 424C16 428 22 420 24 410C28 400 30 392 34 386C36 376 40 368 44 360C52 332 60 304 66 280C70 262 74 244 78 228C82 214 86 200 92 196C96 220 100 244 102 268C102 288 100 304 98 322C94 350 92 380 96 410C98 428 102 440 104 452C100 478 98 504 104 534C108 548 110 556 110 566C102 572 96 580 100 588L142 588C142 578 140 570 138 562C140 536 142 506 140 482C140 468 142 458 144 450C146 420 148 390 150 356Z';
  const HEAD = 'M150 12C174 12 184 28 184 50C184 66 180 78 172 86C166 92 158 97 150 98C142 97 134 92 128 86C120 78 116 66 116 50C116 28 126 12 150 12Z';
  const HAIR_F = 'M150 7C177 7 190 22 188 46C184 35 175 28 162 25C152 30 138 30 127 28C119 32 115 38 112 47C110 22 123 7 150 7Z';
  const HAIR_B = 'M150 7C177 7 189 24 187 50C185 62 181 70 175 75C167 71 158 69 150 69C142 69 133 71 125 75C119 70 115 62 113 50C111 24 123 7 150 7Z';
  const DELT = 'M84 136C64 140 50 156 48 176C47 196 50 210 56 218C64 204 72 190 80 178C86 166 92 156 98 148C94 142 90 138 84 136Z';
  const UPPER = 'M56 222C50 236 44 252 42 266C49 273 62 270 68 262C74 248 79 234 82 222C84 208 76 202 69 204C62 207 58 213 56 222Z';
  const FORE = ['ante', 'M40 276C33 296 27 318 23 340C27 350 36 352 41 344C48 324 55 304 61 284C58 273 45 269 40 276ZM62 282C57 302 51 322 45 346C50 352 56 348 58 340C64 320 70 302 73 284C71 275 64 275 62 282Z'];
  const FRONT = [
    ['pesc', 'M134 98L146 124L140 127L130 102Z'],
    ['trap', 'M128 112C124 120 116 126 106 129C96 131 88 133 82 136C102 138 122 136 140 131Z'],
    ['ombros', DELT],
    ['peito', 'M148 138C126 136 102 140 90 150C84 164 84 182 90 196C104 210 128 210 148 202Z'],
    ['biceps', UPPER], FORE,
    ['obliquos', 'M92 206C90 228 94 252 98 276C104 294 112 304 118 312L118 214C108 212 100 210 92 206Z'],
    ['abdomen', 'M148 210L124 210C120 222 120 232 122 240L148 240ZM148 244L122 244C119 256 119 266 122 274L148 274ZM148 278L122 278C120 290 121 300 124 308L148 308ZM148 312L125 312C128 330 136 346 148 352Z'],
    ['quad', 'M100 338C94 366 94 396 100 424C104 436 110 438 112 428C112 400 110 370 106 344ZM110 334C106 364 108 398 114 428C118 438 126 438 130 428C132 398 130 366 124 338C120 328 114 328 110 334ZM132 398C127 412 127 428 132 438C138 444 144 438 144 428C144 414 140 404 132 398ZM140 350C134 362 130 378 130 394C136 384 144 372 149 360Z'],
    ['joelho', 'M118 442C126 442 132 448 132 456C132 464 126 470 118 470C110 470 104 464 104 456C104 448 110 442 118 442Z'],
    ['pant', 'M102 478C98 500 99 520 104 542C110 548 118 542 118 528C118 506 116 490 112 480C109 473 104 472 102 478ZM124 472C118 490 118 512 124 534C132 542 142 530 142 512C142 494 136 480 124 472Z']];
  const BACK = [
    ['trap', 'M150 98C140 108 128 118 116 124C100 130 88 134 80 138C100 148 126 170 150 196Z'],
    ['ombros', DELT],
    ['costas', 'M100 150C94 162 94 178 100 188C112 184 126 182 140 186C128 170 114 158 100 150ZM94 194C94 218 98 244 104 268C116 282 132 290 148 294L148 214C132 202 114 194 94 194Z'],
    ['triceps', UPPER], FORE,
    ['lombar', 'M148 298C134 296 120 290 108 282C108 300 112 316 124 326C132 330 140 330 148 330Z'],
    ['gluteos', 'M148 334C128 326 106 330 98 348C92 368 98 388 116 396C132 400 144 394 148 386Z'],
    ['posterior', 'M98 400C94 420 96 440 102 454C108 458 116 452 118 440C118 422 116 406 112 400ZM120 402C118 422 120 442 126 454C132 458 142 452 144 440C146 422 142 406 134 400Z'],
    ['joelho', 'M106 460C116 466 130 466 142 460C134 472 114 472 106 460Z'],
    ['pant', 'M102 478C94 498 96 520 110 536C120 528 124 510 123 492C120 482 112 474 102 478ZM126 476C121 494 124 514 134 530C144 520 146 500 142 486C139 478 132 474 126 476Z']];
  const MIR = 'matrix(-1 0 0 1 300 0)';
  const pair = (d) => `<path d="${d}"/><path d="${d}" transform="${MIR}"/>`;
  const GROUPS = new Set(['peito', 'costas', 'ombros', 'triceps', 'biceps', 'abdomen', 'obliquos', 'gluteos', 'quad', 'posterior', 'pant', 'lombar']);
  // trapézio da frente conta como costas; pescoço, antebraço e joelho são só referência visual
  const groupOf = (k) => (k === 'trap' ? 'costas' : GROUPS.has(k) ? k : null);
  function fig(list, on, back) {
    const face = back ? '' : `<g class="b-face"><path d="M133 47q7-3 13 0M154 47q7-3 13 0"/><path d="M150 54l-3 15q3 2 6 0"/><path d="M142 80q8 3 16 0"/></g>`;
    return `<g class="b-body"><path d="${OUTLINE}"/><path d="${OUTLINE}" transform="${MIR}"/><path d="M134 88h32v16h-32z"/></g>
      <g class="b-ears"><ellipse cx="116" cy="56" rx="5" ry="10"/><ellipse cx="184" cy="56" rx="5" ry="10"/></g>
      <path class="b-head" d="${HEAD}"/><path class="b-hair" d="${back ? HAIR_B : HAIR_F}"/>${face}
      ${list.map(([k, d]) => { const g = groupOf(k), lit = g && on.has(g);
        return `<g class="m${g ? '' : ' n'}${lit ? ' on' : ''}"${g ? ` data-m="${g}"` : ''}><title>${NAMES[k]}${lit ? ' (trabalhado)' : ''}</title>${pair(d)}</g>`; }).join('')}`;
  }
  function svg(on, label) {
    on = on || new Set();
    const txt = label || (on.size ? `Músculos trabalhados: ${[...on].map((g) => NAMES[g].toLowerCase()).join(', ')}` : 'Silhueta do corpo');
    return `<svg class="body-svg" viewBox="0 0 640 626" role="img" aria-label="${txt}">
      <defs>
        <linearGradient id="bgBody" gradientUnits="userSpaceOnUse" x1="0" y1="100" x2="0" y2="590"><stop offset="0" stop-color="#7d8288"/><stop offset=".45" stop-color="#3c3f44"/><stop offset="1" stop-color="#1b1c1f"/></linearGradient>
        <linearGradient id="bgMus" gradientUnits="userSpaceOnUse" x1="0" y1="110" x2="0" y2="560"><stop offset="0" stop-color="#b3b8be"/><stop offset=".5" stop-color="#7c8087"/><stop offset="1" stop-color="#55585e"/></linearGradient>
        <linearGradient id="bgOn" gradientUnits="userSpaceOnUse" x1="0" y1="110" x2="0" y2="560"><stop offset="0" stop-color="#f9e5ae"/><stop offset=".5" stop-color="#e0bf78"/><stop offset="1" stop-color="#b48d48"/></linearGradient>
        <radialGradient id="bgHead" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#3a3d42"/><stop offset="1" stop-color="#17181b"/></radialGradient>
      </defs>
      <g class="fig" transform="translate(10 4)">${fig(FRONT, on, false)}</g>
      <g class="fig" transform="translate(330 4)">${fig(BACK, on, true)}</g>
      <text x="160" y="622" class="fig-t">FRENTE</text><text x="480" y="622" class="fig-t">COSTAS</text></svg>`;
  }
  return { muscles, svg, of, NAMES };
})();
