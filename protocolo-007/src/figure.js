/* ===== Figura de demonstração (vetorial, cinemática inversa de 2 ossos) ===== */
const Figure = (() => {
  const TH = 18, SHN = 17, TR = 22, UA = 12, FA = 11;
  const VIEW = { x: 14, y: -16, w: 120, h: 104 };
  const IVORY = '#e8e6df', GOLD = '#b89a55';

  const lerp = (a, b, t) => a + (b - a) * t;
  const lerp2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  function mix(a, b, t) {
    return {
      hip: lerp2(a.hip, b.hip, t), sh: lerp2(a.sh, b.sh, t),
      hA: lerp2(a.hA, b.hA, t), hB: lerp2(a.hB, b.hB, t),
      aA: lerp2(a.aA, b.aA, t), aB: lerp2(a.aB, b.aB, t),
      hd: lerp(a.hd, b.hd, t),
      fa: t < 0.5 ? a.fa : b.fa, fb: t < 0.5 ? a.fb : b.fb
    };
  }

  function norm(v) { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; }
  function rot(v, deg) { const r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c]; }

  // Dois ossos: base B, alvo T. s = lado da dobra. Retorna [meio, fim].
  function ik(B, T, l1, l2, s) {
    let dx = T[0] - B[0], dy = T[1] - B[1];
    let d = Math.hypot(dx, dy) || 0.001;
    const max = l1 + l2 - 0.01, min = Math.abs(l1 - l2) + 0.01;
    const dd = Math.min(max, Math.max(min, d));
    const ux = dx / d, uy = dy / d;
    const a = (l1 * l1 - l2 * l2 + dd * dd) / (2 * dd);
    const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    const px = uy * s, py = -ux * s;
    return [[B[0] + ux * a + px * h, B[1] + uy * a + py * h], [B[0] + ux * dd, B[1] + uy * dd]];
  }

  function toe(ankle, mode) {
    switch (mode) {
      case 'point': return [ankle[0] + 3, ankle[1] + 6];
      case 'air': return [ankle[0] + 3, ankle[1] + 6.5];
      case 'tail': return [ankle[0] - 6, ankle[1] + 1.5];
      default: return [ankle[0] + 7, ankle[1] + 4];
    }
  }

  function solve(p, kneeA = 1, kneeB = 1, elbow = -1) {
    const dir = norm([p.sh[0] - p.hip[0], p.sh[1] - p.hip[1]]);
    const sh = [p.hip[0] + dir[0] * TR, p.hip[1] + dir[1] * TR];
    const hd = rot(dir, p.hd);
    const head = [sh[0] + hd[0] * 8.6, sh[1] + hd[1] * 8.6];
    const shoulder = [sh[0] - dir[0] * 2, sh[1] - dir[1] * 2];
    const [kA, aA] = ik(p.hip, p.aA, TH, SHN, kneeA);
    const [kB, aB] = ik(p.hip, p.aB, TH, SHN, kneeB);
    const [eA, hA] = ik(shoulder, p.hA, UA, FA, elbow);
    const [eB, hB] = ik(shoulder, p.hB, UA, FA, elbow);
    return { hip: p.hip, sh, dir, head, shoulder, kA, aA, tA: toe(aA, p.fa), kB, aB, tB: toe(aB, p.fb), eA, hA, eB, hB };
  }

  function bone(ctx, pts, w, color, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke(); ctx.restore();
  }

  function focusPoints(j, kinds) {
    const along = (t) => [j.hip[0] + (j.sh[0] - j.hip[0]) * t, j.hip[1] + (j.sh[1] - j.hip[1]) * t];
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const out = [];
    kinds.forEach((k) => {
      if (k === 'chest') out.push(along(0.78));
      if (k === 'core') out.push(along(0.42));
      if (k === 'back') out.push(along(0.55));
      if (k === 'glutes') out.push(j.hip);
      if (k === 'quads') out.push(mid(j.hip, j.kA), mid(j.hip, j.kB));
    });
    return out;
  }

  function draw(ctx, w, h, ex, t, time) {
    const k = ease(t);
    const p = mix(ex.a, ex.b, k);
    const j = solve(p);
    ctx.clearRect(0, 0, w, h);
    const s = w / VIEW.w;
    ctx.save();
    ctx.scale(s, s);
    ctx.translate(-VIEW.x, -VIEW.y);

    // chão, com régua discreta
    const g = ctx.createLinearGradient(0, G - 1, 0, VIEW.y + VIEW.h);
    g.addColorStop(0, 'rgba(184,154,85,0.16)'); g.addColorStop(1, 'rgba(184,154,85,0)');
    ctx.fillStyle = g; ctx.fillRect(VIEW.x, G, VIEW.w, VIEW.y + VIEW.h - G);
    ctx.strokeStyle = 'rgba(184,154,85,0.55)'; ctx.lineWidth = 0.5;
    ctx.beginPath(); ctx.moveTo(VIEW.x + 2, G); ctx.lineTo(VIEW.x + VIEW.w - 2, G); ctx.stroke();
    ctx.strokeStyle = 'rgba(232,230,223,0.14)';
    for (let x = VIEW.x + 4; x < VIEW.x + VIEW.w - 4; x += 12) { ctx.beginPath(); ctx.moveTo(x, G); ctx.lineTo(x, G + 2.2); ctx.stroke(); }

    // sombra (encolhe quando o corpo sobe)
    const low = Math.max(j.aA[1], j.aB[1], j.hA[1]);
    const lift = Math.max(0, Math.min(1, (G - low) / 40));
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath(); ctx.ellipse(j.hip[0], G + 1.2, 26 - lift * 10, 1.9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // foco muscular (pulsa mais forte no ponto de esforço)
    const effort = Math.sin(k * Math.PI);
    focusPoints(j, ex.focus).forEach((pt) => {
      const rg = ctx.createRadialGradient(pt[0], pt[1], 0, pt[0], pt[1], 15);
      const a = 0.16 + 0.34 * (ex.hold ? 0.5 + 0.5 * Math.sin(time * 2.4) : effort);
      rg.addColorStop(0, `rgba(212,184,114,${a})`); rg.addColorStop(1, 'rgba(212,184,114,0)');
      ctx.fillStyle = rg; ctx.fillRect(pt[0] - 16, pt[1] - 16, 32, 32);
    });

    const FAR = 0.5;
    // membros do lado de trás
    bone(ctx, [j.shoulder, j.eB, j.hB], 3.6, IVORY, FAR);
    bone(ctx, [j.hip, j.kB, j.aB, j.tB], 4.6, IVORY, FAR);
    // tronco e pescoço
    bone(ctx, [j.hip, j.sh], 9.5, IVORY, 0.92);
    bone(ctx, [j.sh, [j.sh[0] + j.dir[0] * 3, j.sh[1] + j.dir[1] * 3]], 4, IVORY, 1);
    // membros da frente
    bone(ctx, [j.hip, j.kA, j.aA], 5.4, IVORY, 1);
    bone(ctx, [j.aA, j.tA], 3.6, IVORY, 1);
    bone(ctx, [j.shoulder, j.eA, j.hA], 4.2, IVORY, 1);
    // articulações em dourado
    ctx.fillStyle = GOLD;
    [j.kA, j.eA].forEach((q) => { ctx.beginPath(); ctx.arc(q[0], q[1], 1.2, 0, Math.PI * 2); ctx.fill(); });
    // cabeça
    ctx.fillStyle = IVORY; ctx.strokeStyle = '#090909'; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.arc(j.head[0], j.head[1], 5.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    ctx.restore();
  }

  // Loop de reprodução: A → B → A, com pequenas pausas nos extremos.
  function player(canvas, ex) {
    const ctx = canvas.getContext('2d');
    // relógio virtual: avança no ritmo escolhido (1× ou 0,5×) e para quando pausado
    let raf = 0, playing = true, running = false, rate = 1, clock = 0, last = 0;
    const hold = ex.hold ? 0 : 220;

    function size() {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(10, Math.round(r.width * dpr)), h = Math.round(w * VIEW.h / VIEW.w);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    }
    function phase(ms) {
      const T = ex.tempo, cyc = 2 * (T + hold);
      const m = ms % cyc;
      if (m < T) return m / T;
      if (m < T + hold) return 1;
      if (m < 2 * T + hold) return 1 - (m - T - hold) / T;
      return 0;
    }
    function frame(now) {
      size();
      if (playing) clock += (now - last) * rate;
      last = now;
      draw(ctx, canvas.width, canvas.height, ex, phase(clock), clock / 1000);
      if (running) raf = requestAnimationFrame(frame);
    }
    return {
      start() { if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(frame); },
      stop() { running = false; cancelAnimationFrame(raf); },
      toggle() { playing = !playing; return playing; },
      isPlaying() { return playing; },
      setRate(r) { rate = r; },
      still(t) { size(); draw(ctx, canvas.width, canvas.height, ex, t, 0); }
    };
  }

  return { player, draw, solve, mix, VIEW };
})();
