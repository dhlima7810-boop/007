/* ===== Silhueta anatômica (frente e costas) =====
   Desenho próprio em SVG, traçado sobre as proporções da referência enviada pelo usuário: corpo escuro com
   contorno branco luminoso, músculos preenchidos e separados por frestas escuras, braços abertos com mãos,
   joelho lido pelo estreitamento da perna entre a coxa e a panturrilha. Os músculos que o treino trabalha
   acendem em dourado. Cada parte tem nome (aparece ao passar o mouse e no leitor de tela).
   Coordenadas: metade esquerda da figura, eixo em x = 368; a outra metade é espelhada. */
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
    quad: 'Coxas (quadríceps)', posterior: 'Posterior da coxa', pant: 'Panturrilhas', lombar: 'Lombar', ante: 'Antebraço', pesc: 'Pescoço', trap: 'Trapézio', adut: 'Parte interna da coxa' };

  // contorno da metade esquerda: cabeça, pescoço, ombro, braço, mão, antebraço por dentro, axila, tronco, perna, pé
  const OUTLINE = 'M368 197C345 197 330 210 327 236C320 238 318 256 323 266C326 272 330 275 334 274C336 288 340 298 342 306L342 318' +
    'C330 326 312 334 295 340C270 346 254 358 250 378C247 395 248 410 246 425C240 445 232 462 224 475C214 492 206 508 201 525' +
    'C196 543 192 558 189 568C175 574 160 582 148 588C140 592 133 598 135 604C137 609 146 607 156 602' +
    'C150 615 142 630 134 640C131 646 137 648 142 643L152 629C150 641 146 652 148 659C151 664 156 661 158 655L164 635' +
    'C163 647 164 658 168 664C172 668 176 663 176 656L177 636C180 646 182 656 186 660C190 663 193 658 192 652' +
    'C193 640 196 628 200 616C205 600 210 588 218 575C230 556 244 535 256 515C266 498 276 482 283 466C286 456 287 448 289 442' +
    'C292 456 294 470 296 485C299 500 300 515 300 530C300 548 299 565 297 582' +
    'C292 605 286 630 282 660C278 690 277 720 280 745C283 765 288 780 290 798C290 812 286 822 284 833' +
    'C281 852 279 880 280 905C281 930 287 955 293 980C296 995 297 1012 297 1027C286 1040 266 1050 254 1060C250 1066 251 1074 258 1076' +
    'C280 1079 312 1079 338 1077C342 1070 342 1062 341 1053C338 1035 337 1000 338 975C340 950 346 925 350 893' +
    'C351 875 347 858 343 842C345 830 349 820 351 812C356 790 358 760 360 720C362 700 364 676 368 650Z';
  const HEAD = 'M368 199C346 199 331 211 328 236C327 256 331 274 336 288C341 300 352 310 368 312C384 310 395 300 400 288C405 274 409 256 408 236C405 211 390 199 368 199Z';
  const HAIR_F = 'M368 199C346 199 331 211 328 234C334 226 345 221 356 222C362 225 374 225 380 222C391 221 402 226 408 234C405 211 390 199 368 199Z';
  const HAIR_B = 'M368 199C346 199 331 211 328 236C327 256 330 272 335 284C345 290 356 292 368 292C380 292 391 290 401 284C406 272 409 256 408 236C405 211 390 199 368 199Z';
  const EARS = '<path class="b-ear" d="M322 248Q326 256 324 264M414 248Q410 256 412 264"/>';
  const FACE = '<path class="b-nose" d="M365 252L362 278Q368 283 374 278L371 252"/>' +
    '<path class="b-lip" d="M357 293Q362 289 368 291Q374 289 379 293Q368 297 357 293Z"/><path class="b-mouth" d="M360 299Q368 304 376 299"/>' + EARS;

  const DELT = 'M253 382C256 362 270 350 290 347C300 349 306 355 309 362C299 376 292 390 286 405C276 409 265 414 255 421C249 409 250 395 253 382Z';
  const UPPER = 'M281 410C268 412 255 421 247 433C238 449 234 468 238 485C241 495 247 496 253 490C263 476 274 458 282 440C287 428 288 413 281 410Z';
  const INNER = 'M290 420C296 428 299 440 300 454C296 461 290 461 287 455C287 442 288 430 290 420Z';
  const FORE = ['ante', 'M236 482C228 494 218 508 209 523C201 538 196 552 193 565C199 571 207 567 213 558C225 540 238 520 250 504C248 494 242 486 236 482Z' +
    'M258 492C246 508 233 528 223 546C217 557 215 566 218 572C227 571 237 560 248 544C260 527 271 510 280 494C276 487 265 486 258 492Z'];
  const FRONT = [
    ['pesc', 'M344 306C350 322 357 340 364 356L357 356C352 342 347 326 344 306Z'],
    ['trap', 'M341 321C330 329 315 335 300 340C318 343 336 345 352 347C349 338 345 329 341 321Z'],
    ['ombros', DELT],
    ['peito', 'M311 357C330 352 350 352 365 354L365 424C345 429 320 428 306 422C297 418 291 412 289 405C295 388 301 371 311 357Z'],
    ['biceps', UPPER], ['triceps', INNER], FORE,
    ['costas', 'M296 466C301 482 303 500 302 518C298 504 295 486 294 470Z'],
    ['obliquos', 'M306 462C316 462 326 466 331 472C322 477 312 477 306 472ZM306 479C318 479 330 485 334 493C324 497 312 495 306 489Z' +
      'M304 498C318 500 330 508 335 518C326 524 312 522 304 512ZM302 521C316 527 330 535 338 545C340 566 338 586 334 599C322 590 310 571 304 551C301 539 300 529 302 521Z'],
    ['abdomen', 'M316 434C330 428 352 428 366 430L366 455L334 457C322 452 316 444 316 434ZM332 461L366 460L366 482L338 484C332 478 330 468 332 461Z' +
      'M338 488L366 487L366 525L341 527C337 515 336 500 338 488ZM342 531L366 530L366 622C356 612 348 595 344 575C341 560 341 545 342 531Z'],
    ['adut', 'M345 604C355 616 362 632 365 650C362 672 357 690 351 706C347 680 343 652 341 628C341 618 342 610 345 604Z'],
    ['quad', 'M322 586C302 601 290 631 286 666C282 701 286 741 298 771C302 779 306 779 308 771C312 741 318 711 328 681C336 651 336 611 322 586Z' +
      'M338 674C326 692 318 716 316 741C314 766 318 786 330 795C342 797 350 781 352 761C354 736 350 701 338 674Z'],
    ['pant', 'M288 840C296 860 308 892 314 932C318 962 318 992 316 1012C306 992 294 962 287 927C282 897 283 864 288 840Z' +
      'M342 847C348 872 350 902 347 927C345 939 340 947 336 950C334 917 335 882 342 847Z']];
  const BACK = [
    ['trap', 'M366 300C356 318 338 331 299 340C318 352 336 372 350 400C358 420 362 445 366 470Z'],
    ['ombros', DELT],
    ['costas', 'M306 362C318 368 335 385 346 405C330 410 312 412 300 410C296 395 298 375 306 362Z' +
      'M295 418C313 416 333 414 350 413C358 436 362 460 364 482L364 538C350 534 334 526 320 514C309 500 302 482 300 465C298 448 296 432 295 418Z'],
    ['triceps', UPPER], ['biceps', INNER], FORE,
    ['obliquos', 'M301 512C312 524 326 536 338 550C338 568 333 583 323 592C310 580 303 560 301 540C300 530 300 520 301 512Z'],
    ['lombar', 'M343 543C351 545 359 546 366 546L366 592C356 588 347 580 342 569C340 560 340 550 343 543Z'],
    ['gluteos', 'M366 595C345 589 318 591 304 605C294 621 294 646 304 663C318 677 345 677 366 669Z'],
    ['posterior', 'M298 676C288 705 285 740 290 772C294 788 304 796 314 790C316 755 318 718 320 682C312 676 304 674 298 676Z' +
      'M325 682C322 718 322 755 326 790C336 798 349 790 353 774C358 745 359 712 357 684C348 678 336 678 325 682Z'],
    ['pant', 'M287 838C279 862 279 896 288 925C294 945 304 960 314 968C316 930 316 880 312 846C304 838 295 836 287 838Z' +
      'M318 846C316 880 318 930 320 968C331 959 342 942 347 920C351 895 350 866 345 846C336 840 326 840 318 846Z' +
      'M294 958C300 980 305 1000 308 1018L302 1018C298 1000 295 980 294 958ZM343 950C342 975 340 1000 338 1020L333 1020C336 1000 340 975 343 950Z']];
  const MIR = 'matrix(-1 0 0 1 736 0)';
  const pair = (d) => `<path d="${d}"/><path d="${d}" transform="${MIR}"/>`;
  const GROUPS = new Set(['peito', 'costas', 'ombros', 'triceps', 'biceps', 'abdomen', 'obliquos', 'gluteos', 'quad', 'posterior', 'pant', 'lombar']);
  const groupOf = (k) => (k === 'trap' ? 'costas' : GROUPS.has(k) ? k : null);
  function fig(list, on, back) {
    // o traço branco vem primeiro e o preenchimento por cima: só a metade de fora do traço aparece, sem emenda no meio
    return `<g class="b-out">${pair(OUTLINE)}</g><g class="b-body">${pair(OUTLINE)}<path d="M360 205h16v440h-16z"/></g>
      <path class="b-head" d="${HEAD}"/><path class="b-hair" d="${back ? HAIR_B : HAIR_F}"/>${back ? EARS : FACE}
      ${list.map(([k, d]) => { const g = groupOf(k), lit = g && on.has(g);
        return `<g class="m${g ? '' : ' n'}${lit ? ' on' : ''}"${g ? ` data-m="${g}"` : ''}><title>${NAMES[k]}${lit ? ' (trabalhado)' : ''}</title>${pair(d)}</g>`; }).join('')}`;
  }
  let uid = 0;
  function svg(on, label) {
    on = on || new Set();
    const u = 'b' + (++uid); // ids próprios por desenho: um gradiente dentro de uma tela escondida não pinta as outras
    const txt = label || (on.size ? `Músculos trabalhados: ${[...on].map((g) => NAMES[g].toLowerCase()).join(', ')}` : 'Silhueta do corpo');
    return `<svg class="body-svg" style="--gb:url(#${u}bgBody);--gm:url(#${u}bgMus);--go:url(#${u}bgOn);--gh:url(#${u}bgHead)" viewBox="0 0 990 930" role="img" aria-label="${txt}">
      <defs>
        <linearGradient id="${u}bgBody" gradientUnits="userSpaceOnUse" x1="0" y1="300" x2="0" y2="1080"><stop offset="0" stop-color="#2b2e33"/><stop offset="1" stop-color="#1c1e21"/></linearGradient>
        <linearGradient id="${u}bgMus" gradientUnits="userSpaceOnUse" x1="0" y1="330" x2="0" y2="1010"><stop offset="0" stop-color="#a7aaae"/><stop offset=".45" stop-color="#9c9894"/><stop offset="1" stop-color="#b3a89c"/></linearGradient>
        <linearGradient id="${u}bgOn" gradientUnits="userSpaceOnUse" x1="0" y1="330" x2="0" y2="1010"><stop offset="0" stop-color="#f6dfa2"/><stop offset=".5" stop-color="#e2c07a"/><stop offset="1" stop-color="#c79b52"/></linearGradient>
        <radialGradient id="${u}bgHead" cx=".42" cy=".38" r=".7"><stop offset="0" stop-color="#2c2f34"/><stop offset="1" stop-color="#16171a"/></radialGradient>
      </defs>
      <g class="fig" transform="translate(-123 -190)">${fig(FRONT, on, false)}</g>
      <g class="fig" transform="translate(377 -190)">${fig(BACK, on, true)}</g>
      <text x="245" y="924" class="fig-t">FRENTE</text><text x="745" y="924" class="fig-t">COSTAS</text></svg>`;
  }
  return { muscles, svg, of, NAMES };
})();
