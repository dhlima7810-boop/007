/* ===== Efeitos de interface =====
   Onda dourada a partir do toque, botões magnéticos, cartões que inclinam com o cursor, brilho que segue
   o ponteiro, vibração curta e clique sonoro, títulos que se decifram e números que contam até o valor.
   Tudo respeita "reduzir animações" (do sistema ou das Configurações do app). */
const Fx = (() => {
  const prefs = () => { try { return Object.assign({ vib: true, snd: true, calm: false }, (JSON.parse(localStorage.getItem('p007.v2')) || {}).prefs); } catch (e) { return { vib: true, snd: true }; } };
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || prefs().calm;
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const TAP = '.btn, .icon-btn, .xrow, .tcard, .c-node, .chips button, .dock button, .lt-card, .g-pin, .q-btn, .tarja, .opt-card, .feel button, [data-ripple]';
  let last = { x: innerWidth / 2, y: innerHeight / 2 };
  let ac = null;

  function tick(f = 1800, d = 0.03, v = 0.04) {
    if (!prefs().snd) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
      o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.5, t + d);
      g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + 0.01);
    } catch (e) { /* sem áudio */ }
  }
  function haptic(ms = 8) { if (prefs().vib && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { /* nada */ } }

  // onda a partir do ponto tocado
  document.addEventListener('pointerdown', (e) => {
    last = { x: e.clientX, y: e.clientY };
    const el = e.target.closest(TAP); if (!el || el.disabled) return;
    haptic(); tick(el.classList.contains('btn-gold') ? 1400 : 2000);
    if (calm()) return;
    const r = el.getBoundingClientRect(), s = Math.max(r.width, r.height) * 2.2;
    const w = document.createElement('span'); w.className = 'ripple';
    w.style.cssText = `width:${s}px;height:${s}px;left:${e.clientX - r.left - s / 2}px;top:${e.clientY - r.top - s / 2}px`;
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    el.classList.add('has-ripple'); el.appendChild(w);
    setTimeout(() => w.remove(), 700);
  }, { passive: true });
  document.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest(TAP)) { const r = e.target.getBoundingClientRect(); last = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; tick(); }
  });

  // magnetismo e inclinação (só com mouse)
  document.addEventListener('pointermove', (e) => {
    if (!fine.matches || calm()) return;
    const m = e.target.closest('.btn-gold, .icon-btn, [data-magnet]');
    if (m) { const r = m.getBoundingClientRect(); m.style.setProperty('--tx', `${(e.clientX - r.left - r.width / 2) * 0.18}px`); m.style.setProperty('--ty', `${(e.clientY - r.top - r.height / 2) * 0.25}px`); m.classList.add('mag'); }
    const t = e.target.closest('[data-tilt]');
    if (t) { const r = t.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      t.style.setProperty('--rx', `${(0.5 - y) * 7}deg`); t.style.setProperty('--ry', `${(x - 0.5) * 9}deg`); t.style.setProperty('--mx', `${x * 100}%`); t.style.setProperty('--my', `${y * 100}%`); t.classList.add('tilting'); }
  }, { passive: true });
  document.addEventListener('pointerout', (e) => {
    const m = e.target.closest && e.target.closest('.mag'); if (m && !m.contains(e.relatedTarget)) { m.style.setProperty('--tx', '0px'); m.style.setProperty('--ty', '0px'); m.classList.remove('mag'); }
    const t = e.target.closest && e.target.closest('.tilting'); if (t && !t.contains(e.relatedTarget)) { t.style.setProperty('--rx', '0deg'); t.style.setProperty('--ry', '0deg'); t.classList.remove('tilting'); }
  });

  // título que se decifra
  const G = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&/<>';
  function decrypt(el, dur = 650) {
    if (!el) return;
    const txt = el.dataset.txt || el.textContent; el.dataset.txt = txt;
    if (calm()) { el.textContent = txt; return; }
    el.setAttribute('aria-label', txt);
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur), n = Math.floor(txt.length * k);
      el.textContent = txt.slice(0, n) + txt.slice(n).replace(/\S/g, () => G[(Math.random() * G.length) | 0]);
      if (k < 1) requestAnimationFrame(step); else { el.textContent = txt; el.removeAttribute('aria-label'); }
    };
    requestAnimationFrame(step);
  }
  // número que conta até o valor
  function count(el, to, dur = 900, fmt = (v) => String(Math.round(v))) {
    if (!el) return;
    if (calm()) { el.textContent = fmt(to); return; }
    const t0 = performance.now();
    const step = (now) => { const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(to * e); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  function countAll(root) { root.querySelectorAll('[data-count]').forEach((el) => count(el, +el.dataset.count, 900, el.dataset.fmt === 'pct' ? (v) => `${Math.round(v)}%` : undefined)); }

  return { tick, haptic, decrypt, count, countAll, calm, lastTap: () => last };
})();
