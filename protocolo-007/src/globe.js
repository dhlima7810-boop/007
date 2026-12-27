/* ===== Globo de operações (Central) =====
   Globo de pontos em projeção ortográfica, desenhado em canvas.
   Gira sozinho devagar, pode ser arrastado com o dedo (com inércia) e mostra alvos de missão.
   Os alvos são botões HTML posicionados por cima do canvas a cada quadro (acessíveis por teclado). */
const Globe = (() => {
  const RAD = Math.PI / 180;
  let LAND = null;
  // vetor unitário [X, Y, Z]: X e Y no plano do equador, Z para o polo norte
  const v3 = (lat, lon) => [Math.cos(lat * RAD) * Math.cos(lon * RAD), Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD)];
  function land() {
    if (LAND) return LAND;
    const raw = atob(TERRA.bits), W = TERRA.w, H = TERRA.h, pts = [];
    for (let j = 0; j < H; j++) {
      const lat = 90 - (j + 0.5) * 180 / H, step = Math.max(1, Math.round(1 / Math.max(0.15, Math.cos(lat * RAD))));
      for (let i = 0; i < W; i += step) {
        const k = j * W + i;
        if (raw.charCodeAt(k >> 3) & (1 << (k & 7))) {
          const lon = -180 + (i + 0.5) * 360 / W;
          pts.push(v3(lat, lon));
        }
      }
    }
    LAND = pts; return pts;
  }

  function create(canvas, layer, opts) {
    const ctx = canvas.getContext('2d'), pts = land();
    const o = Object.assign({ lon: -40, lat: 12, reduced: false, base: null }, opts);
    let holdTill = 0, rotLon = o.lon, rotLat = o.lat, vel = 0.045, drag = null, raf = 0, running = false, markers = [], t0 = performance.now(), w = 0, h = 0, dpr = 1, lastMove = 0;

    function size() {
      const r = canvas.getBoundingClientRect(); dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = Math.max(10, Math.round(r.width * dpr)), H = Math.max(10, Math.round(r.height * dpr));
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      w = W; h = H;
    }
    // ortográfica centrada em (rotLat, rotLon): devolve [profundidade, y, x]; profundidade > 0 = lado da frente
    let c0 = 1, s0 = 0, cL = 1, sL = 0;
    function setRot() { c0 = Math.cos(rotLon * RAD); s0 = Math.sin(rotLon * RAD); cL = Math.cos(rotLat * RAD); sL = Math.sin(rotLat * RAD); }
    function rot(p) {
      const a = p[0] * c0 + p[1] * s0;
      return [sL * p[2] + cL * a, cL * p[2] - sL * a, p[1] * c0 - p[0] * s0];
    }
    function proj(p, R, cx, cy) { const q = rot(p); return { x: cx + q[2] * R, y: cy - q[1] * R, z: q[0] }; }

    function frame(now) {
      size();
      const t = (now - t0) / 1000;
      if (!drag && !o.reduced && now > holdTill) { rotLon += vel; vel += (0.045 - vel) * 0.02; }
      setRot();
      const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.38;
      ctx.clearRect(0, 0, w, h);
      // brilho de fundo
      const g = ctx.createRadialGradient(cx, cy, R * 0.2, cx, cy, R * 1.5);
      g.addColorStop(0, 'rgba(184,154,85,0.10)'); g.addColorStop(0.6, 'rgba(184,154,85,0.03)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      // atmosfera: halo que vaza da borda do globo
      const at = ctx.createRadialGradient(cx, cy, R * 0.96, cx, cy, R * 1.22);
      at.addColorStop(0, 'rgba(226,196,130,0.32)'); at.addColorStop(0.35, 'rgba(184,154,85,0.12)'); at.addColorStop(1, 'rgba(184,154,85,0)');
      ctx.fillStyle = at; ctx.beginPath(); ctx.arc(cx, cy, R * 1.22, 0, Math.PI * 2); ctx.fill();
      // esfera
      const sg = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
      sg.addColorStop(0, '#1c1a15'); sg.addColorStop(1, '#0b0b0a');
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fillStyle = sg; ctx.fill();
      // grade de meridianos e paralelos
      ctx.lineWidth = 1 * dpr; ctx.strokeStyle = 'rgba(184,154,85,0.13)';
      for (let lon = -180; lon < 180; lon += 30) line((s) => v3(-90 + s * 180, lon), R, cx, cy);
      for (let lat = -60; lat <= 60; lat += 30) line((s) => v3(lat, -180 + s * 360), R, cx, cy);
      // terra em pontos
      const ds = Math.max(1.1, R / 150);
      for (let i = 0; i < pts.length; i++) {
        const q = rot(pts[i]); if (q[0] <= 0) continue;
        const a = 0.25 + q[0] * 0.75;
        ctx.fillStyle = `rgba(232,230,223,${(a * 0.85).toFixed(3)})`;
        ctx.fillRect(cx + q[2] * R - ds / 2, cy - q[1] * R - ds / 2, ds, ds);
      }
      // luz do sol: lado iluminado em cima à esquerda, sombra e brilho especular
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();
      const sh = ctx.createRadialGradient(cx - R * 0.45, cy - R * 0.5, R * 0.1, cx + R * 0.2, cy + R * 0.25, R * 1.35);
      sh.addColorStop(0, 'rgba(255,240,210,0.10)'); sh.addColorStop(0.55, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.6)');
      ctx.fillStyle = sh; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
      const sp = ctx.createRadialGradient(cx - R * 0.42, cy - R * 0.46, 0, cx - R * 0.42, cy - R * 0.46, R * 0.35);
      sp.addColorStop(0, 'rgba(255,248,230,0.16)'); sp.addColorStop(1, 'rgba(255,248,230,0)');
      ctx.fillStyle = sp; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
      const rim = ctx.createRadialGradient(cx, cy, R * 0.82, cx, cy, R);
      rim.addColorStop(0, 'rgba(226,196,130,0)'); rim.addColorStop(1, 'rgba(226,196,130,0.22)');
      ctx.fillStyle = rim; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
      ctx.restore();
      // varredura de radar
      if (!o.reduced) {
        const sw = (t * 0.6) % (Math.PI * 2);
        ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();
        const sgr = ctx.createConicGradient ? ctx.createConicGradient(sw, cx, cy) : null;
        if (sgr) { sgr.addColorStop(0, 'rgba(184,154,85,0.22)'); sgr.addColorStop(0.08, 'rgba(184,154,85,0)'); sgr.addColorStop(1, 'rgba(184,154,85,0)'); ctx.fillStyle = sgr; ctx.fillRect(cx - R, cy - R, R * 2, R * 2); }
        ctx.restore();
      }
      // contorno e moldura com marcações (como a luneta de um relógio de mergulho)
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(184,154,85,0.55)'; ctx.lineWidth = 1.2 * dpr; ctx.stroke();
      const ring = R * 1.12, spin = o.reduced ? 0 : -t * 0.05;
      for (let k = 0; k < 120; k++) {
        const an = spin + k * Math.PI / 60, big = k % 10 === 0, len = big ? R * 0.05 : R * 0.022;
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(an) * ring, cy + Math.sin(an) * ring); ctx.lineTo(cx + Math.cos(an) * (ring + len), cy + Math.sin(an) * (ring + len));
        ctx.strokeStyle = big ? 'rgba(212,184,114,0.8)' : 'rgba(184,154,85,0.3)'; ctx.lineWidth = (big ? 1.6 : 1) * dpr; ctx.stroke();
      }
      // mira
      ctx.strokeStyle = 'rgba(232,230,223,0.08)'; ctx.lineWidth = 1 * dpr;
      ctx.beginPath(); ctx.moveTo(cx - R * 1.3, cy); ctx.lineTo(cx + R * 1.3, cy); ctx.moveTo(cx, cy - R * 1.3); ctx.lineTo(cx, cy + R * 1.3); ctx.stroke();
      // base do agente e rota até o alvo de hoje
      const today = markers.find((m) => m.today);
      if (o.base) {
        const b = proj(v3(o.base[0], o.base[1]), R, cx, cy);
        if (b.z > 0) { ctx.beginPath(); ctx.arc(b.x, b.y, 3 * dpr, 0, Math.PI * 2); ctx.fillStyle = '#e8e6df'; ctx.fill(); }
        if (today) arc(o.base, [today.lat, today.lon], R, cx, cy, t);
      }
      // alvos
      markers.forEach((m) => {
        const p = proj(v3(m.lat, m.lon), R, cx, cy);
        const front = p.z > 0.05;
        if (front) {
          const col = m.threat ? '208,103,92' : '212,184,114';
          if (m.today || m.threat) {
            for (let k = 0; k < 2; k++) {
              const ph = ((t * 0.8 + k * 0.5) % 1);
              ctx.beginPath(); ctx.arc(p.x, p.y, (4 + ph * 18) * dpr, 0, Math.PI * 2);
              ctx.strokeStyle = `rgba(${col},${(1 - ph) * 0.7})`; ctx.lineWidth = 1.4 * dpr; ctx.stroke();
            }
          }
          ctx.beginPath(); ctx.arc(p.x, p.y, (m.today ? 5 : 3.5) * dpr, 0, Math.PI * 2);
          ctx.fillStyle = m.done ? 'rgba(212,184,114,1)' : `rgba(${col},${m.today ? 1 : 0.85})`; ctx.fill();
          // linha de chamada até a etiqueta
          const sg = p.x > w * 0.56 ? -1 : 1;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + sg * 14 * dpr, p.y - 14 * dpr); ctx.lineTo(p.x + sg * 26 * dpr, p.y - 14 * dpr);
          ctx.strokeStyle = `rgba(${col},0.7)`; ctx.lineWidth = 1 * dpr; ctx.stroke();
        }
        if (m.el) {
          const fl = p.x > w * 0.56;
          m.el.style.transform = `translate(${(p.x / dpr + (fl ? -26 : 26))}px, ${(p.y / dpr - 14)}px) translate(${fl ? '-100%' : '0'}, -50%)`;
          m.el.classList.toggle('back', !front);
          if (front) m.el.removeAttribute('inert'); else m.el.setAttribute('inert', '');
        }
      });
      if (running) raf = requestAnimationFrame(frame);
    }
    function line(fn, R, cx, cy) {
      ctx.beginPath(); let pen = false;
      for (let s = 0; s <= 1.0001; s += 1 / 72) {
        const p = proj(fn(s), R, cx, cy);
        if (p.z > 0) { if (pen) ctx.lineTo(p.x, p.y); else { ctx.moveTo(p.x, p.y); pen = true; } } else pen = false;
      }
      ctx.stroke();
    }
    // arco de grande círculo levantado acima da superfície, com um traço que corre
    function arc(a, b, R, cx, cy, t) {
      const A = v3(a[0], a[1]), B = v3(b[0], b[1]);
      const dot = Math.max(-1, Math.min(1, A[0] * B[0] + A[1] * B[1] + A[2] * B[2])), om = Math.acos(dot);
      if (om < 1e-3) return;
      const P = [];
      for (let s = 0; s <= 1.0001; s += 1 / 48) {
        const k1 = Math.sin((1 - s) * om) / Math.sin(om), k2 = Math.sin(s * om) / Math.sin(om), lift = 1 + Math.sin(s * Math.PI) * 0.18;
        P.push(proj([(A[0] * k1 + B[0] * k2) * lift, (A[1] * k1 + B[1] * k2) * lift, (A[2] * k1 + B[2] * k2) * lift], R, cx, cy));
      }
      ctx.lineWidth = 1.4 * dpr; ctx.strokeStyle = 'rgba(212,184,114,0.55)'; ctx.setLineDash([4 * dpr, 4 * dpr]);
      ctx.beginPath(); let pen = false;
      P.forEach((p) => { if (p.z > -0.15) { if (pen) ctx.lineTo(p.x, p.y); else { ctx.moveTo(p.x, p.y); pen = true; } } else pen = false; });
      ctx.stroke(); ctx.setLineDash([]);
      if (!o.reduced) { const i = Math.floor(((t * 0.45) % 1) * (P.length - 1)), p = P[i]; if (p.z > -0.15) { ctx.beginPath(); ctx.arc(p.x, p.y, 2.6 * dpr, 0, Math.PI * 2); ctx.fillStyle = '#fff3cf'; ctx.fill(); } }
    }

    // arrastar para girar
    canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, lon: rotLon, lat: rotLat, t: performance.now() }; lastMove = e.clientX; canvas.setPointerCapture(e.pointerId); canvas.classList.add('grab'); });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const k = 180 / (canvas.getBoundingClientRect().width * 0.76) * 0.9;
      vel = -(e.clientX - lastMove) * k * 0.6; lastMove = e.clientX;
      rotLon = drag.lon - (e.clientX - drag.x) * k;
      rotLat = Math.max(-35, Math.min(45, drag.lat + (e.clientY - drag.y) * k));
      if (!running) frame(performance.now());
    });
    const end = () => { if (drag) holdTill = performance.now() + 1500; drag = null; canvas.classList.remove('grab'); };
    canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);

    return {
      setMarkers(list) {
        layer.innerHTML = ''; markers = list.map((m) => Object.assign({}, m));
        markers.forEach((m) => { if (m.html) { const d = document.createElement('div'); d.innerHTML = m.html; m.el = d.firstElementChild; layer.appendChild(m.el); } });
      },
      focus(lat, lon) { // gira até um alvo e segura ali alguns segundos
        holdTill = performance.now() + 7000; vel = 0.045;
        const from = rotLon, to = lon + 0, fromLat = rotLat, t1 = performance.now();
        const step = (now) => { const k = Math.min(1, (now - t1) / 900), e = 1 - Math.pow(1 - k, 3); rotLon = from + (((to - from + 540) % 360) - 180) * e; rotLat = fromLat + (lat * 0.6 - fromLat) * e; if (!running) frame(now); if (k < 1) requestAnimationFrame(step); };
        requestAnimationFrame(step);
      },
      start() { if (running) return; running = true; raf = requestAnimationFrame(frame); },
      stop() { running = false; cancelAnimationFrame(raf); },
      still() { frame(performance.now()); }
    };
  }
  return { create };
})();
