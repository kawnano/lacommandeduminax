// Les bruits du parc, fabriqués par le code (aucun fichier). La musique du jeu viendra par la planche d'écoute du PO.
"use strict";
(function () {
  let c = null, sortie = null, muet = false, vent = null;
  function reveiller() {
    if (c || muet) return; try { c = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    sortie = c.createGain(); sortie.gain.value = 0.5; const comp = c.createDynamicsCompressor(); sortie.connect(comp); comp.connect(c.destination);
    // Le vent, tout bas
    const b = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), d = b.getChannelData(0); let v = 0; for (let i = 0; i < d.length; i++) { v = v * 0.985 + (Math.random() * 2 - 1) * 0.015; d[i] = v * 6 * Math.sin((i / d.length) * Math.PI); }
    const s = c.createBufferSource(); s.buffer = b; s.loop = true; const f = c.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 420; f.Q.value = 0.6; vent = c.createGain(); vent.gain.value = 0.05; s.connect(f); f.connect(vent); vent.connect(sortie); s.start();
  }
  function note(f, t0, d, g, type = "sine", f2 = f) { if (!c || muet) return; const t = c.currentTime + t0, o = c.createOscillator(), v = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, t + d); v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(g, t + 0.008); v.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(v); v.connect(sortie); o.start(t); o.stop(t + d + 0.05); }
  function souffle(t0, d, g, f1, f2, q = 1) { if (!c || muet) return; const t = c.currentTime + t0, n = Math.floor(c.sampleRate * d), b = c.createBuffer(1, n, c.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = c.createBufferSource(), f = c.createBiquadFilter(), v = c.createGain(); s.buffer = b; f.type = "bandpass"; f.Q.value = q; f.frequency.setValueAtTime(f1, t); f.frequency.exponentialRampToValueAtTime(f2, t + d); v.gain.value = g; s.connect(f); f.connect(v); v.connect(sortie); s.start(t); }
  const cloche = (t, f, g) => [1, 2.01, 3.02, 4.6].forEach((k, i) => note(f * k, t, 1.1 / (i + 1), g / (i + 1.3)));
  const cris = (t, d) => { for (let i = 0; i < 7; i++) { const f = 620 + Math.random() * 520; note(f, t + Math.random() * 0.25, d * (0.7 + Math.random() * 0.4), 0.028, "sawtooth", f * (1.15 + Math.random() * 0.3)); } souffle(t, d, 0.12, 900, 1900, 0.8); };
  const Son = {
    reveiller, toucher: () => note(520, 0, 0.06, 0.08, "triangle"), saute: () => note(300, 0, 0.16, 0.12, "triangle", 620), palet: () => note(260, 0, 0.45, 0.1, "square", 900), valide: () => { cloche(0, 880, 0.12); },
    pret: () => { note(700, 0, 0.09, 0.09, "triangle"); note(1050, 0.07, 0.14, 0.09, "triangle"); }, appel: (i = 0) => { cloche(0, 700 + i * 55, 0.2); souffle(0, 0.06, 0.12, 2400, 1600, 3); }, nul: () => { note(150, 0, 0.3, 0.32, "square", 80); souffle(0, 0.09, 0.4, 500, 200, 1); },
    boulon: () => [0, 0.13, 0.23, 0.3].forEach((t, i) => note(1900 - i * 160, t, 0.12, 0.09 / (i + 1))), sifflet: () => { for (let i = 0; i < 10; i++) note(2300 + (i % 2) * 190, i * 0.045, 0.05, 0.07, "square"); }, cliquet: () => { for (let i = 0; i < 9; i++) souffle(i * 0.09, 0.03, 0.2, 1900, 1200, 6); },
    descente: () => { souffle(0, 3.4, 0.5, 220, 1500, 0.6); cris(0.35, 1.5); cris(2.2, 1.3); }, ejecte: () => { note(500, 0, 0.5, 0.12, "sine", 1500); note(1500, 0.5, 0.7, 0.07, "sine", 500); },
    parfait: () => [523, 659, 784, 1047, 1319].forEach((f, i) => note(f, i * 0.085, 0.45, 0.14, "triangle")), photo: () => souffle(0, 0.05, 0.4, 3000, 1500, 2), tic: () => note(1200, 0, 0.03, 0.06, "square"),
    couper: (m) => { muet = m; if (sortie) sortie.gain.value = m ? 0 : 0.5; if (!m) reveiller(); },
  };
  window.Son = Son;
})();
