/* ===== Silhueta do corpo (frente e costas) =====
   Desenho próprio em SVG, com cada grupo muscular separado. Body.muscles(treino) descobre quais grupos
   o treino trabalha (pelo campo "muscles" do banco) e Body.svg(grupos) acende esses grupos em dourado. */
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
  // formas do lado esquerdo; o direito é espelhado
  const E = (g, cx, cy, rx, ry) => [g, `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/>`];
  const P = (g, d) => [g, `<path d="${d}"/>`];
  const FRONT = [
    P('', 'M50 4c6 0 9.5 5 9.5 12S56 29 50 29s-9.5-6-9.5-13S44 4 50 4z'), P('', 'M45.5 28h9v6h-9z'),
    E('ombros', 30.5, 40, 7.2, 7), P('peito', 'M49.4 35.5H37q-3.6 8 .2 16.5 7.4 3.2 12.2.3z'),
    E('biceps', 26.5, 54, 4.8, 10), E('', 23.5, 76, 4.2, 11), P('obliquos', 'M37 54.5l4.4 1.6v28.5l-3.8 1.6q-4.2-16 -.6-31.7z'),
    P('', 'M37.8 87h24.4l-3 11.5H40.8z'), E('quad', 42.6, 118, 7.6, 19.5), E('pant', 41.6, 159, 5.2, 14.5), P('', 'M37 175h9l1 6h-11.5z')];
  const ABS = [['abdomen', '<path d="M42.6 55.5h14.8v29.5q-7.4 3-14.8 0z"/>']];
  const BACK = [
    P('', 'M50 4c6 0 9.5 5 9.5 12S56 29 50 29s-9.5-6-9.5-13S44 4 50 4z'), P('costas', 'M50 27.5L37.5 36.5h12.5z'),
    E('ombros', 30.5, 40, 7.2, 7), P('costas', 'M37.6 37.5l11.8 0 0 33-9 2.2q-5.6-17-2.8-35.2z'), E('triceps', 26.5, 54, 4.8, 10), E('', 23.5, 76, 4.2, 11),
    E('gluteos', 43.4, 96, 7.6, 8), E('posterior', 42.4, 122, 7.2, 17.5), E('pant', 41.6, 157, 5.8, 14), P('', 'M37 175h9l1 6h-11.5z')];
  const LOMBAR = [['lombar', '<path d="M43.2 72.5h13.6v13H43.2z"/>']];
  function side(list, on) {
    return list.map(([g, s]) => `<g class="m${g && on.has(g) ? ' on' : ''}${g ? '' : ' base'}"${g ? ` data-m="${g}"` : ''}>${s}<g transform="matrix(-1 0 0 1 100 0)">${s}</g></g>`).join('');
  }
  function svg(on, label) {
    on = on || new Set();
    const names = { peito: 'peito', costas: 'costas', ombros: 'ombros', triceps: 'tríceps', biceps: 'bíceps', abdomen: 'abdômen', obliquos: 'oblíquos', gluteos: 'glúteos', quad: 'coxas', posterior: 'posterior da coxa', pant: 'panturrilhas', lombar: 'lombar' };
    const txt = label || (on.size ? `Músculos trabalhados: ${[...on].map((g) => names[g]).join(', ')}` : 'Silhueta do corpo');
    const one = (g) => `<g class="m${on.has(g[0]) ? ' on' : ''}" data-m="${g[0]}">${g[1]}</g>`;
    return `<svg class="body-svg" viewBox="0 0 214 196" role="img" aria-label="${txt}">
      <g class="fig">${side(FRONT, on)}${ABS.map(one).join('')}<path class="ab-lines" d="M50 56v28M43 65h14M43 74h14"/></g>
      <g class="fig" transform="translate(114 0)">${side(BACK, on)}${LOMBAR.map(one).join('')}<path class="ab-lines" d="M50 37v34"/></g>
      <text x="50" y="195" class="fig-t">FRENTE</text><text x="164" y="195" class="fig-t">COSTAS</text></svg>`;
  }
  return { muscles, svg, of };
})();
