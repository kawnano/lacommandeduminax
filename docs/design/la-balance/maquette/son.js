// Les bruits du poste, fabriqués par le code (aucun fichier). La musique du jeu viendra par la planche d'écoute du PO.
"use strict";
(function () {
  let c = null, sortie = null, muet = false, vent = null;
  function reveiller() {
    if (c || muet) return; try { c = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    sortie = c.createGain(); sortie.gain.value = 0.5; const comp = c.createDynamicsCompressor(); sortie.connect(comp); comp.connect(c.destination);
    // Le ronron du détecteur, tout bas
    const b = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), d = b.getChannelData(0); let v = 0; for (let i = 0; i < d.length; i++) { v = v * 0.985 + (Math.random() * 2 - 1) * 0.015; d[i] = v * 6 * Math.sin((i / d.length) * Math.PI); }
    const s = c.createBufferSource(); s.buffer = b; s.loop = true; const f = c.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 130; f.Q.value = 0.6; vent = c.createGain(); vent.gain.value = 0.03; s.connect(f); f.connect(vent); vent.connect(sortie); s.start();
  }
  function note(f, t0, d, g, type = "sine", f2 = f) { if (!c || muet) return; const t = c.currentTime + t0, o = c.createOscillator(), v = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, t + d); v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(g, t + 0.008); v.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(v); v.connect(sortie); o.start(t); o.stop(t + d + 0.05); }
  function souffle(t0, d, g, f1, f2, q = 1) { if (!c || muet) return; const t = c.currentTime + t0, n = Math.floor(c.sampleRate * d), b = c.createBuffer(1, n, c.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = c.createBufferSource(), f = c.createBiquadFilter(), v = c.createGain(); s.buffer = b; f.type = "bandpass"; f.Q.value = q; f.frequency.setValueAtTime(f1, t); f.frequency.exponentialRampToValueAtTime(f2, t + d); v.gain.value = g; s.connect(f); f.connect(v); v.connect(sortie); s.start(t); }
  const metal = (t, f, g) => [1, 2.76, 5.4, 8.9].forEach((k, i) => note(f * k, t, 0.9 / (i + 1), g / (i + 1.4)));
  const Son = {
    reveiller, toucher: () => note(520, 0, 0.06, 0.08, "triangle"), pas: () => souffle(0, 0.05, 0.08, 900, 500, 2),
    cran: () => note(1500, 0, 0.025, 0.045, "square"), pose: () => { souffle(0, 0.09, 0.4, 700, 250, 1); note(120, 0, 0.16, 0.35, "sine", 70); }, atterrit: (i = 0) => { note(260 + i * 30, 0, 0.09, 0.14, "triangle"); souffle(0, 0.04, 0.12, 1800, 900, 2); },
    affole: (d = 1.4) => { for (let i = 0; i < d * 16; i++) { note(1300 + Math.random() * 500, i / 16, 0.02, 0.05, "square"); souffle(i / 16, 0.05, 0.07, 2600, 1800, 3); } }, arret: () => { metal(0, 210, 0.22); note(80, 0, 0.25, 0.4); },
    indice: () => { note(660, 0, 0.14, 0.14, "triangle"); note(990, 0.09, 0.24, 0.14, "triangle"); },
    mille: () => { [523, 659, 784, 1047].forEach((f, i) => note(f, i * 0.08, 0.4, 0.14, "triangle")); for (let i = 0; i < 4; i++) note(i % 2 ? 580 : 435, 0.4 + i * 0.22, 0.2, 0.05, "sawtooth"); }, tic: () => note(1200, 0, 0.03, 0.06, "square"),
    couper: (m) => { muet = m; if (sortie) sortie.gain.value = m ? 0 : 0.5; if (!m) reveiller(); },
  };
  window.Son = Son;
})();
