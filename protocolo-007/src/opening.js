/* ===== Abertura: íris de câmera abrindo e fechando, com clarão ===== */
const Opening = (() => {
  const GOLD = '#b89a55';
  const TAU = Math.PI * 2;
  const N = 9; // lâminas
  const T = { cross: 1.1, open0: 1.0, open1: 2.6, flare0: 2.7, flare1: 4.3, close0: 4.5, close1: 5.4, title: 5.6 };
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const easeOut = (t) => 1 - Math.pow(1 - t, 4);
  const easeIO = (t) => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2);
  const seg = (t, a, b) => clamp((t - a) / (b - a));

  let canvas, ctx, w = 0, h = 0, dpr = 1, raf = 0, t0 = 0, offset = 0, running = false;
  let onTitle = () => {}, titleShown = false, grain = null, dust = [];

  function makeGrain() {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'), d = g.createImageData(128, 128);
    for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 18; }
    g.putImageData(d, 0, 0); return c;
  }
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = canvas.getBoundingClientRect();
    w = r.width; h = r.height;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  }

  // Polígono da abertura (raio r, rotação a)
  function poly(cx, cy, r, a) {
    const pts = [];
    for (let i = 0; i < N; i++) { const t = a + (i / N) * TAU; pts.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]); }
    return pts;
  }

  function light(cx, cy, R, tt, k) {
    // campo luminoso dentro da lente
    const g = ctx.createRadialGradient(cx, cy, R * 0.02, cx, cy, R);
    g.addColorStop(0, `rgba(255,248,228,${0.95 * k})`);
    g.addColorStop(0.3, `rgba(222,196,130,${0.85 * k})`);
    g.addColorStop(0.7, `rgba(120,94,42,${0.8 * k})`);
    g.addColorStop(1, 'rgba(22,17,8,1)');
    ctx.fillStyle = g; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
    // reflexos internos da lente (círculos concêntricos suaves)
    ctx.strokeStyle = `rgba(255,240,200,${0.12 * k})`; ctx.lineWidth = 1;
    [0.28, 0.5, 0.74].forEach((f, i) => { ctx.beginPath(); ctx.arc(cx, cy, R * f + Math.sin(tt * 1.3 + i) * 2, 0, TAU); ctx.stroke(); });
    // poeira
    ctx.fillStyle = `rgba(255,250,232,${0.6 * k})`;
    dust.forEach((d) => {
      const x = cx + (((d.x + tt * d.v) % 2) + 2) % 2 * R - R;
      const y = cy + d.y * R + Math.sin(tt * d.s + d.x * 9) * 4;
      ctx.beginPath(); ctx.arc(x, y, d.r, 0, TAU); ctx.fill();
    });
  }

  function flare(cx, cy, R, p, k) {
    // faixa anamórfica que atravessa a lente + fantasmas
    if (k <= 0) return;
    const x = cx - R * 1.6 + R * 3.2 * p;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const lg = ctx.createLinearGradient(cx - R * 2, 0, cx + R * 2, 0);
    lg.addColorStop(0, 'rgba(255,230,170,0)'); lg.addColorStop(0.5, `rgba(255,236,190,${0.55 * k})`); lg.addColorStop(1, 'rgba(255,230,170,0)');
    ctx.fillStyle = lg; ctx.fillRect(cx - R * 2, cy - 1.5, R * 4, 3);
    const hg = ctx.createRadialGradient(x, cy, 0, x, cy, R * 0.5);
    hg.addColorStop(0, `rgba(255,246,220,${0.7 * k})`); hg.addColorStop(1, 'rgba(255,246,220,0)');
    ctx.fillStyle = hg; ctx.beginPath(); ctx.ellipse(x, cy, R * 0.5, R * 0.12, 0, 0, TAU); ctx.fill();
    [0.35, -0.5, 0.8].forEach((f, i) => {
      const gx = cx + (cx - x) * f, gr = R * (0.05 + i * 0.03);
      ctx.strokeStyle = `rgba(212,184,114,${0.35 * k})`; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(gx, cy, gr, 0, TAU); ctx.stroke();
    });
    ctx.restore();
  }

  function iris(cx, cy, R, open, rot) {
    // máscara opaca com abertura poligonal + arestas das lâminas
    const r = Math.max(0.5, R * open);
    const pts = poly(cx, cy, r, rot);
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R * 1.005, 0, TAU);
    ctx.moveTo(pts[0][0], pts[0][1]); for (let i = N - 1; i >= 0; i--) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath();
    const bg = ctx.createRadialGradient(cx, cy, r, cx, cy, R);
    bg.addColorStop(0, '#1c1c1c'); bg.addColorStop(1, '#0e0e0e');
    ctx.fillStyle = bg; ctx.fill('evenodd');
    // cada lâmina: aresta saindo de um vértice, tangente, até a borda
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.clip();
    for (let i = 0; i < N; i++) {
      const p = pts[i], q = pts[(i + 1) % N];
      const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1;
      const ex = p[0] + (dx / L) * R * 2.2, ey = p[1] + (dy / L) * R * 2.2;
      ctx.strokeStyle = 'rgba(184,154,85,0.55)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(ex, ey); ctx.stroke();
      // leve sombreado de cada lâmina para dar volume
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.018)' : 'rgba(0,0,0,0.18)';
      ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(ex, ey);
      const n = pts[(i + 2) % N];
      const dx2 = n[0] - q[0], dy2 = n[1] - q[1], L2 = Math.hypot(dx2, dy2) || 1;
      ctx.lineTo(q[0] + (dx2 / L2) * R * 2.2, q[1] + (dy2 / L2) * R * 2.2); ctx.lineTo(q[0], q[1]); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    // fio dourado na aresta da abertura
    ctx.strokeStyle = `rgba(212,184,114,${0.35 + 0.4 * (1 - open)})`; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < N; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); ctx.stroke();
  }

  function rings(cx, cy, R, p, rot) {
    ctx.save(); ctx.translate(cx, cy);
    ctx.strokeStyle = GOLD; ctx.lineWidth = 1;
    [1.0, 1.07, 1.24].forEach((k, i) => {
      const pp = clamp(p * 1.4 - i * 0.18);
      ctx.globalAlpha = (0.9 - i * 0.28) * pp;
      ctx.beginPath(); ctx.arc(0, 0, R * k, -Math.PI / 2, -Math.PI / 2 + TAU * pp); ctx.stroke();
    });
    ctx.rotate(rot); ctx.globalAlpha = 0.6 * p;
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * TAU, long = i % 6 === 0, r0 = R * 1.24, r1 = r0 + (long ? R * 0.045 : R * 0.022);
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.stroke();
    }
    ctx.restore();
  }

  function frame(tt) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#090909'; ctx.fillRect(0, 0, w, h);
    const portrait = h > w;
    const R = Math.min(w * 0.4, h * (portrait ? 0.28 : 0.38));
    const cx = w / 2, cy = h * (portrait ? 0.42 : 0.5);

    // mira
    const pc = easeOut(seg(tt, 0.15, T.cross));
    ctx.strokeStyle = 'rgba(184,154,85,0.5)'; ctx.lineWidth = 1;
    const L = Math.max(w, h);
    ctx.beginPath();
    ctx.moveTo(cx - L * pc * 0.5, cy); ctx.lineTo(cx - R * 1.32, cy); ctx.moveTo(cx + R * 1.32, cy); ctx.lineTo(cx + L * pc * 0.5, cy);
    ctx.moveTo(cx, cy - L * pc * 0.5); ctx.lineTo(cx, cy - R * 1.32); ctx.moveTo(cx, cy + R * 1.32); ctx.lineTo(cx, cy + L * pc * 0.5);
    ctx.stroke();

    const opening = easeIO(seg(tt, T.open0, T.open1));
    const closing = easeIO(seg(tt, T.close0, T.close1));
    const breathe = tt > T.open1 && tt < T.close0 ? 0.03 * Math.sin((tt - T.open1) * 3) : 0;
    const open = tt < T.close0 ? opening * (0.94 + breathe) : 0.94 * (1 - closing);
    const rot = 0.9 * (1 - open) + tt * 0.02;

    rings(cx, cy, R, easeOut(seg(tt, 0.05, T.cross + 0.4)), tt * 0.05);

    if (open > 0.003) {
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.clip();
      light(cx, cy, R, tt, clamp(open * 1.3));
      flare(cx, cy, R, seg(tt, T.flare0, T.flare1), Math.sin(seg(tt, T.flare0, T.flare1) * Math.PI));
      ctx.restore();
    }
    if (tt > 0.6 && tt < T.title + 0.2) iris(cx, cy, R, open, rot);

    // clarão no fechamento: a luz estoura pela tela inteira
    const fl = seg(tt, T.close1 - 0.15, T.close1 + 0.55);
    if (fl > 0 && fl < 1) {
      const a = Math.sin(fl * Math.PI) * (fl < 0.3 ? 1 : 1);
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.9);
      g.addColorStop(0, `rgba(255,250,236,${0.95 * a})`); g.addColorStop(0.25, `rgba(240,214,150,${0.55 * a})`); g.addColorStop(1, 'rgba(9,9,9,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = `rgba(255,236,190,${0.6 * a})`; ctx.fillRect(0, cy - 1, w, 2);
    }

    // depois do título: lente fechada, respiração discreta
    if (tt > T.title) {
      const b = 0.5 + 0.5 * Math.sin((tt - T.title) * 1.2);
      ctx.strokeStyle = `rgba(184,154,85,${0.1 + 0.1 * b})`; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, cy, R + b * 4, 0, TAU); ctx.stroke();
    }

    if (grain) {
      ctx.globalAlpha = 0.5; ctx.globalCompositeOperation = 'screen';
      const ox = (Math.random() * 128) | 0, oy = (Math.random() * 128) | 0;
      ctx.save(); ctx.translate(-ox, -oy); ctx.fillStyle = ctx.createPattern(grain, 'repeat'); ctx.fillRect(0, 0, w + 128, h + 128); ctx.restore();
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
  }

  function loop(now) {
    const tt = (now - t0) / 1000 + offset;
    frame(tt);
    if (tt >= T.title && !titleShown) { titleShown = true; onTitle(); }
    if (running) raf = requestAnimationFrame(loop);
  }

  return {
    T,
    init(cv, cb) {
      canvas = cv; ctx = cv.getContext('2d'); onTitle = cb;
      grain = makeGrain();
      dust = Array.from({ length: 36 }, () => ({ x: Math.random() * 2, y: -0.9 + Math.random() * 1.8, v: 0.012 + Math.random() * 0.02, s: 0.5 + Math.random() * 1.5, r: 0.6 + Math.random() * 1.3 }));
      resize(); window.addEventListener('resize', () => { resize(); if (!running) frame(T.title + 1); });
    },
    play() { if (running) return; running = true; t0 = performance.now(); offset = 0; raf = requestAnimationFrame(loop); },
    skip() { offset = T.title + 0.6 - (performance.now() - t0) / 1000; if (!titleShown) { titleShown = true; onTitle(true); } },
    stop() { running = false; cancelAnimationFrame(raf); },
    still(s) { frame(s); },
    isDone() { return titleShown; }
  };
})();
