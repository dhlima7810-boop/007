/* ===== Abertura: íris de lente + agente em silhueta ===== */
const Opening = (() => {
  const GOLD = '#b89a55', GOLD_HI = '#d4b872', IVORY = '#e8e6df', INK = '#050505';
  const TAU = Math.PI * 2;
  const T = { cross: 1.3, irisOpen: 2.4, walk0: 2.5, walk1: 5.6, settle: 6.1, gesture0: 6.1, gesture1: 7.5, close0: 7.7, close1: 8.7, title: 8.9 };
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const easeOut = (t) => 1 - Math.pow(1 - t, 4);
  const easeIO = (t) => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2);
  const seg = (t, a, b) => clamp((t - a) / (b - a));

  let canvas, ctx, w = 0, h = 0, dpr = 1, raf = 0, t0 = 0, offset = 0, running = false;
  let onTitle = () => {}, titleShown = false, grain = null, dust = [];

  function makeGrain() {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'), d = g.createImageData(128, 128);
    for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 20; }
    g.putImageData(d, 0, 0); return c;
  }
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = canvas.getBoundingClientRect();
    w = r.width; h = r.height;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  }

  /* ----- agente: silhueta em perfil, ciclo de caminhada, gesto de ajustar o paletó ----- */
  function limb(c, pts, w1, w2) {
    // cápsula afunilada entre dois pontos
    const [a, b] = pts;
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    c.beginPath();
    c.arc(a[0], a[1], w1 / 2, ang + Math.PI / 2, ang - Math.PI / 2);
    c.arc(b[0], b[1], w2 / 2, ang - Math.PI / 2, ang + Math.PI / 2);
    c.closePath(); c.fill();
  }

  function agent(c, u, ph, gest, stand) {
    // u = unidade (altura total 100u). Origem: pés no chão. Direita é a frente.
    const hipY = -50, shY = -80;
    const leg = (phi) => {
      const alpha = 0.46 * Math.sin(phi);
      const s = (((phi + Math.PI / 2) % TAU) + TAU) % TAU / Math.PI;
      const beta = 0.08 + (s <= 1 ? 0.85 * Math.sin(Math.PI * s) : 0);
      const knee = [Math.sin(alpha) * 25, Math.cos(alpha) * 25];
      const sa = alpha - beta;
      const ank = [knee[0] + Math.sin(sa) * 24, knee[1] + Math.cos(sa) * 24];
      const pitch = (s <= 1 ? -0.25 * Math.sin(Math.PI * s) : 0) + 0.05;
      return { knee, ank, pitch };
    };
    const moving = 1 - stand;
    const L1 = leg(ph), L2 = leg(ph + Math.PI);
    const scale = (l) => ({ knee: [l.knee[0] * moving, l.knee[1] + (1 - moving) * (25 - l.knee[1])], ank: [l.ank[0] * moving, l.ank[1] + (1 - moving) * (49 - l.ank[1])], pitch: l.pitch * moving });
    const A = scale(L1), B = scale(L2);
    // altura do corpo para manter o pé mais baixo no chão
    const dropA = hipY + A.ank[1], dropB = hipY + B.ank[1];
    const lift = -Math.max(dropA, dropB) - 0; // deslocar para que o ponto mais baixo toque y = 0
    const oy = lift;
    c.save();
    c.scale(u, u);
    c.translate(0, oy);
    c.fillStyle = INK; c.strokeStyle = INK;

    const arm = (sw, flexExtra, up) => {
      const sh = [0.5, shY + 2];
      const a1 = sw;
      const el = [sh[0] + Math.sin(a1) * 15, sh[1] + Math.cos(a1) * 15];
      const a2 = a1 + 0.28 + flexExtra;
      const hand = [el[0] + Math.sin(a2) * 14, el[1] + Math.cos(a2) * 14];
      return { sh, el, hand };
    };
    // braço de trás: balança junto com a perna da frente
    const swFar = 0.34 * Math.sin(ph) * moving - 0.02;
    const farArm = arm(swFar, 0.15, 0);
    limb(c, [farArm.sh, farArm.el], 5.6, 4.6); limb(c, [farArm.el, farArm.hand], 4.6, 3.8);
    c.beginPath(); c.arc(farArm.hand[0], farArm.hand[1], 2.3, 0, TAU); c.fill();

    // perna de trás
    c.save(); c.translate(0, hipY);
    limb(c, [[0, 0], B.knee], 11.5, 8.4); limb(c, [B.knee, B.ank], 8.4, 6.4);
    c.save(); c.translate(B.ank[0], B.ank[1]); c.rotate(B.pitch);
    c.beginPath(); c.moveTo(-3.4, -1); c.lineTo(5, -2); c.quadraticCurveTo(11.5, -1.5, 12, 2.5); c.lineTo(-3.6, 2.8); c.closePath(); c.fill();
    c.restore(); c.restore();

    // tronco com paletó
    c.beginPath();
    c.moveTo(-5.8, shY - 1);
    c.quadraticCurveTo(0.8, shY - 3.2, 6.2, shY - 0.6);
    c.quadraticCurveTo(8.2, -70, 7.3, -62);
    c.quadraticCurveTo(6.4, -56, 7.4, -42);
    c.lineTo(-8.8, -41.2);
    c.quadraticCurveTo(-6.4, -56, -6.7, -63);
    c.quadraticCurveTo(-7.4, -72, -5.8, shY - 1);
    c.closePath(); c.fill();
    // pescoço e cabeça (perfil), com leve virada ao parar
    const turn = gest > 0 ? easeIO(seg(gest, 0, 0.4)) * (1 - easeIO(seg(gest, 0.75, 1))) : 0;
    c.beginPath(); c.moveTo(-2.2, shY - 2); c.lineTo(2.6, shY - 2); c.lineTo(2.2, shY - 8.6); c.lineTo(-1.8, shY - 8.6); c.closePath(); c.fill();
    c.save(); c.translate(0.6 + turn * 0.4, -90.6);
    c.beginPath(); c.ellipse(0, 0, 5.7 - turn * 0.9, 6.9, 0, 0, TAU); c.fill();
    c.beginPath(); c.moveTo(4.2 - turn * 1.5, -0.8); c.lineTo(7 - turn * 3, 1.3); c.lineTo(4.4 - turn * 1.5, 2.3); c.closePath(); c.fill();
    c.beginPath(); c.ellipse(-0.7, -0.9, 6.0, 7.1, 0, Math.PI * 0.72, Math.PI * 2.02); c.fill();
    c.restore();

    // perna da frente
    c.save(); c.translate(0, hipY);
    limb(c, [[0, 0], A.knee], 12.2, 8.8); limb(c, [A.knee, A.ank], 8.8, 6.6);
    c.save(); c.translate(A.ank[0], A.ank[1]); c.rotate(A.pitch);
    c.beginPath(); c.moveTo(-3.4, -1); c.lineTo(5, -2); c.quadraticCurveTo(11.5, -1.5, 12, 2.5); c.lineTo(-3.6, 2.8); c.closePath(); c.fill();
    c.restore(); c.restore();

    // braço da frente: caminhada → gesto de abotoar o paletó
    const gp = gest > 0 ? easeIO(seg(gest, 0.1, 0.45)) * (1 - easeIO(seg(gest, 0.62, 0.95))) : 0;
    const swNear = -0.34 * Math.sin(ph) * moving + 0.02;
    const nearSw = swNear * (1 - gp) + 0.55 * gp;
    const near = arm(nearSw, 0, 0);
    // antebraço sobe em direção à cintura/botão
    const a2 = nearSw + 0.28 * (1 - gp) + 1.55 * gp;
    const el = near.el;
    const hand = [el[0] + Math.sin(a2) * 14 * (1 - 0.1 * gp), el[1] + Math.cos(a2) * 14 * (1 - 0.1 * gp)];
    limb(c, [near.sh, el], 5.8, 4.7); limb(c, [el, hand], 4.7, 3.9);
    c.beginPath(); c.arc(hand[0], hand[1], 2.4, 0, TAU); c.fill();
    c.restore();
    return -oy; // folga útil
  }

  /* ----- cena ----- */
  function lensRings(cx, cy, R, p, rot) {
    ctx.save(); ctx.translate(cx, cy);
    ctx.strokeStyle = GOLD; ctx.lineWidth = 1;
    const rings = [1.0, 1.06, 1.22];
    rings.forEach((k, i) => {
      const pp = clamp(p * 1.4 - i * 0.18);
      ctx.globalAlpha = (0.9 - i * 0.28) * pp;
      ctx.beginPath(); ctx.arc(0, 0, R * k, -Math.PI / 2, -Math.PI / 2 + TAU * pp); ctx.stroke();
    });
    // marcas de focagem na borda externa
    ctx.rotate(rot);
    ctx.globalAlpha = 0.65 * p;
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * TAU, long = i % 6 === 0;
      const r0 = R * 1.22, r1 = r0 + (long ? R * 0.045 : R * 0.022);
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.stroke();
    }
    ctx.restore();
  }

  function scene(cx, cy, R, t, walkT, standK, gestT) {
    // fundo luminoso dentro da abertura
    const g = ctx.createRadialGradient(cx, cy - R * 0.15, R * 0.05, cx, cy, R);
    g.addColorStop(0, '#f1ecdc'); g.addColorStop(0.35, '#cdb57a'); g.addColorStop(0.75, '#7b6330'); g.addColorStop(1, '#1d160a');
    ctx.fillStyle = g; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
    // chão (reflexo suave)
    const floorY = cy + R * 0.62;
    const f = ctx.createLinearGradient(0, floorY, 0, cy + R);
    f.addColorStop(0, 'rgba(0,0,0,0.0)'); f.addColorStop(1, 'rgba(0,0,0,0.65)');
    ctx.fillStyle = f; ctx.fillRect(cx - R, floorY, R * 2, R * 0.4);
    ctx.strokeStyle = 'rgba(9,9,9,0.35)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(cx - R, floorY); ctx.lineTo(cx + R, floorY); ctx.stroke();

    // partículas
    ctx.fillStyle = 'rgba(255,248,225,0.55)';
    dust.forEach((d) => {
      const x = cx + ((d.x + t * d.v) % 2 + 2) % 2 * R - R, y = cy + d.y * R + Math.sin(t * d.s + d.x * 9) * 4;
      ctx.beginPath(); ctx.arc(x, y, d.r, 0, TAU); ctx.fill();
    });

    // silhueta
    const H = R * 1.42, u = H / 100;
    const x = cx + R * (-1.0 + 0.92 * easeOut(walkT));
    const stride = 2 * Math.PI * 1.15;
    const ph = walkT * stride * 2.1; // fase do ciclo
    ctx.save(); ctx.translate(x, floorY + R * 0.012);
    // sombra elíptica
    ctx.save(); ctx.scale(1, 0.16); ctx.fillStyle = 'rgba(0,0,0,0.38)'; ctx.beginPath(); ctx.arc(0, 0, R * 0.22, 0, TAU); ctx.fill(); ctx.restore();
    agent(ctx, u, ph, gestT, standK);
    ctx.restore();

    // vinheta interna
    const v = ctx.createRadialGradient(cx, cy, R * 0.55, cx, cy, R);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = v; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
  }

  function frame(tt) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#090909'; ctx.fillRect(0, 0, w, h);

    const portrait = h > w;
    const R = Math.min(w * 0.42, h * (portrait ? 0.3 : 0.4));
    const cx = w / 2, cy = h * (portrait ? 0.42 : 0.5);

    // mira em cruz
    const pc = easeOut(seg(tt, 0.2, T.cross));
    ctx.strokeStyle = 'rgba(184,154,85,0.55)'; ctx.lineWidth = 1;
    const L = Math.max(w, h);
    ctx.beginPath();
    ctx.moveTo(cx - L * pc * 0.5, cy); ctx.lineTo(cx - R * 1.3, cy);
    ctx.moveTo(cx + R * 1.3, cy); ctx.lineTo(cx + L * pc * 0.5, cy);
    ctx.moveTo(cx, cy - L * pc * 0.5); ctx.lineTo(cx, cy - R * 1.3);
    ctx.moveTo(cx, cy + R * 1.3); ctx.lineTo(cx, cy + L * pc * 0.5);
    ctx.stroke();

    const open = easeOut(seg(tt, T.cross, T.irisOpen + 0.9));
    const closeK = easeIO(seg(tt, T.close0, T.close1));
    const aperture = tt < T.close0 ? open : 1 - closeK;

    const ringP = easeOut(seg(tt, 0.1, T.cross + 0.5));
    const rot = tt * 0.05;
    lensRings(cx, cy, R, ringP, rot);

    if (aperture > 0.002) {
      ctx.save();
      ctx.beginPath(); ctx.arc(cx, cy, R * aperture * 0.98, 0, TAU); ctx.clip();
      const zoom = 1 + 0.06 * easeIO(seg(tt, T.walk0, T.gesture1));
      ctx.translate(cx, cy); ctx.scale(zoom, zoom); ctx.translate(-cx, -cy);
      const walkT = seg(tt, T.walk0, T.walk1);
      const standK = easeIO(seg(tt, T.walk1 - 0.6, T.settle));
      const gestT = seg(tt, T.gesture0, T.gesture1);
      scene(cx, cy, R, tt, walkT, standK, gestT);
      // clarão no fechamento
      if (tt > T.close0) {
        ctx.fillStyle = `rgba(255,244,214,${0.5 * Math.sin(seg(tt, T.close0, T.close1) * Math.PI)})`;
        ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
      }
      ctx.restore();
    }
    if (aperture > 0.002 && aperture < 0.999) {
      // aro de luz na borda da abertura, mais forte ao fechar
      ctx.strokeStyle = `rgba(212,184,114,${0.35 + 0.5 * (1 - aperture)})`; ctx.lineWidth = 1.5 + 2 * (1 - aperture);
      ctx.beginPath(); ctx.arc(cx, cy, R * aperture * 0.98, 0, TAU); ctx.stroke();
    }

    // ponto de luz ao fechar
    if (tt > T.close1 - 0.25) {
      const p = clamp((tt - (T.close1 - 0.25)) / 0.5);
      const r = (1 - p) * R * 0.05 + 2;
      const gg = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 8);
      gg.addColorStop(0, `rgba(255,244,214,${0.9 * (1 - p)})`); gg.addColorStop(1, 'rgba(255,244,214,0)');
      ctx.fillStyle = gg; ctx.fillRect(cx - r * 8, cy - r * 8, r * 16, r * 16);
    }

    // após o título: anel discreto em respiração
    if (tt > T.title) {
      const b = 0.5 + 0.5 * Math.sin((tt - T.title) * 1.2);
      ctx.strokeStyle = `rgba(184,154,85,${0.1 + 0.1 * b})`; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, cy, R * 1.0 + b * 4, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, R * 1.22, 0, TAU); ctx.stroke();
    }

    // grão de filme
    if (grain) {
      ctx.globalAlpha = 0.5; ctx.globalCompositeOperation = 'screen';
      const ox = (Math.random() * 128) | 0, oy = (Math.random() * 128) | 0;
      const pat = ctx.createPattern(grain, 'repeat');
      ctx.save(); ctx.translate(-ox, -oy); ctx.fillStyle = pat; ctx.fillRect(0, 0, w + 128, h + 128); ctx.restore();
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
      dust = Array.from({ length: 40 }, () => ({ x: Math.random() * 2, y: -0.9 + Math.random() * 1.7, v: 0.012 + Math.random() * 0.02, s: 0.5 + Math.random() * 1.5, r: 0.6 + Math.random() * 1.4 }));
      resize(); window.addEventListener('resize', () => { resize(); if (!running) frame(offset); });
    },
    play() { if (running) return; running = true; t0 = performance.now(); raf = requestAnimationFrame(loop); },
    skip() { offset = T.title + 0.05 - (performance.now() - t0) / 1000; if (!titleShown) { titleShown = true; onTitle(true); } },
    stop() { running = false; cancelAnimationFrame(raf); },
    seek(s) { offset = s - 0; t0 = performance.now(); frame(s); },
    still(s) { frame(s); },
    isDone() { return titleShown; }
  };
})();
