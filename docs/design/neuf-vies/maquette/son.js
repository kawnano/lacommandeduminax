// Le son de la maquette, joué en direct par le navigateur (aucun fichier). Mêmes niveaux et même chaîne que le site (src/components/son/).
// La musique, « À pas de chat » : contrebasse pincée, claquements de doigts, clarinette feutrée et célesta, en ré mineur.
"use strict";
(function () {
  const NIVEAU_MUSIQUE = 0.45, NIVEAU_EFFETS = 0.5; // ceux du site : rester discret
  const courbe = (v) => v * v, hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const reglages = { son: true };
  try { Object.assign(reglages, JSON.parse(localStorage.getItem("neuf-vies:son") || "{}")); } catch { /* rien */ }
  let voies = null, bruit = null, minuterie = null, joue = false, prochaine = 0, pas = 0, tension = 0;

  function salle(c, duree) { const n = Math.floor(c.sampleRate * duree), t = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = t.getChannelData(k); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); } const v = c.createConvolver(); v.buffer = t; return v; }
  function brancher(c) {
    const s = c.createDynamicsCompressor(); s.threshold.value = -14; s.ratio.value = 4; s.connect(c.destination);
    const musique = c.createGain(), effets = c.createGain(), em = salle(c, 2.4), ee = salle(c, 1.4); musique.connect(s); effets.connect(s); em.connect(musique); ee.connect(effets);
    const mix = c.createGain(), envoi = c.createGain(); envoi.gain.value = 0.35; mix.connect(musique); mix.connect(envoi).connect(em);
    return { c, musique, effets, mix, echo: ee };
  }
  function appliquer() { if (!voies) return; const t = voies.c.currentTime, k = reglages.son ? 1 : 0; voies.musique.gain.setTargetAtTime(k * courbe(0.5) * NIVEAU_MUSIQUE * 2.2, t, 0.3); voies.effets.gain.setTargetAtTime(k * courbe(0.7) * NIVEAU_EFFETS, t, 0.05); }
  function deverrouiller() {
    if (!voies) { if (!("AudioContext" in window)) return; const c = new AudioContext({ latencyHint: "interactive" }); voies = brancher(c); voies.musique.gain.value = 0; voies.effets.gain.value = 0; document.addEventListener("visibilitychange", () => { if (document.hidden) void c.suspend(); else void c.resume(); }); }
    if (voies.c.state !== "running") void voies.c.resume(); appliquer();
  }
  function tampon(c) { if (bruit) return bruit; bruit = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = bruit.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return bruit; }
  function note(f, t, duree, volume, { forme = "sine", vers, attaque = 0.004, echo = 0, sortie, tenue = 0, filtre } = {}) {
    const c = voies.c, o = c.createOscillator(), g = c.createGain(); o.type = forme; o.frequency.setValueAtTime(f, t); if (vers) o.frequency.exponentialRampToValueAtTime(vers, t + duree * 0.8);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(volume, t + attaque); if (tenue) g.gain.setValueAtTime(volume, t + tenue); g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    let n = o; if (filtre) { const b = c.createBiquadFilter(); b.type = "lowpass"; b.frequency.value = filtre; o.connect(b); n = b; }
    n.connect(g); g.connect(sortie || voies.effets); if (echo) { const e = c.createGain(); e.gain.value = echo; g.connect(e).connect(voies.echo); } o.start(t); o.stop(t + duree + 0.05); return o;
  }
  function souffle(t, duree, volume, { type = "bandpass", f = 1000, vers, q = 0.8, attaque = 0.01, sortie, echo = 0 } = {}) {
    const c = voies.c, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = tampon(c); s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); b.Q.value = q; if (vers) b.frequency.exponentialRampToValueAtTime(vers, t + duree);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(volume, t + attaque); g.gain.exponentialRampToValueAtTime(0.0001, t + duree); s.connect(b).connect(g); g.connect(sortie || voies.effets); if (echo) { const e = c.createGain(); e.gain.value = echo; g.connect(e).connect(voies.echo); } s.start(t, Math.random() * 0.5); s.stop(t + duree + 0.05);
  }

  // --- La partition : seize mesures, huit croches chacune (0 = silence) -----------------------------
  const TEMPO = 104, SWING = 0.2;
  const BASSE = [[38, 0, 0, 45, 0, 0, 41, 0], [38, 0, 0, 45, 0, 0, 40, 41], [43, 0, 0, 38, 0, 0, 46, 0], [45, 0, 0, 40, 0, 0, 37, 0]];
  const LIGNE = [BASSE[0], BASSE[1], BASSE[0], BASSE[3], BASSE[2], BASSE[3], BASSE[0], BASSE[1]];
  const ACCORDS = [[65, 69], [65, 69], [65, 69], [64, 67], [67, 70], [64, 67], [65, 69], [65, 69]];
  const CHANT = [
    [74, 0, 77, 76, 0, 73, 74, 0], [69, 0, 0, 0, 0, 0, 0, 0], [74, 0, 77, 76, 0, 79, 77, 0], [81, 0, 0, 0, 80, 0, 81, 0],
    [82, 0, 81, 79, 0, 77, 76, 0], [79, 0, 77, 76, 0, 74, 73, 0], [74, 0, 0, 69, 0, 0, 74, 0], [0, 0, 0, 0, 0, 0, 0, 0],
  ];
  const CELESTA = [[0, 0, 86, 0, 0, 89, 0, 0], [0, 0, 0, 0, 93, 0, 0, 0], [0, 0, 86, 0, 0, 89, 0, 0], [0, 0, 0, 0, 91, 0, 88, 0], [0, 0, 91, 0, 0, 94, 0, 0], [0, 0, 0, 0, 91, 0, 88, 0], [0, 0, 86, 0, 0, 81, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0]];
  function croche(t, n) {
    const m = Math.floor(n / 8) % 16, k = n % 8, i = m % 8, s = voies.mix, d = 60 / TEMPO;
    const b = LIGNE[i][k]; if (b) { note(hz(b), t, 0.42, 0.34, { sortie: s, attaque: 0.006 }); note(hz(b) * 2, t, 0.2, 0.09, { sortie: s, forme: "triangle" }); souffle(t, 0.02, 0.05, { sortie: s, f: 900 }); }
    if (k === 2 || k === 6) { souffle(t, 0.05, 0.13, { sortie: s, f: 2300, q: 3 }); note(1750, t, 0.03, 0.025, { sortie: s, forme: "triangle", vers: 900 }); }
    if (k === 3 || k === 6) for (const a of ACCORDS[i]) note(hz(a), t, 0.16, 0.055, { sortie: s, forme: "triangle", attaque: 0.003 });
    if (m < 8) { const c = CHANT[i][k]; if (c) { let q = 1; while (k + q < 8 && !CHANT[i][k + q]) q++; const l = Math.min(q, 3) * d * 0.5 * 0.9; for (const [h, v] of [[1, 0.075], [3, 0.022], [5, 0.008]]) note(hz(c - 12) * h, t, l + 0.08, v, { sortie: s, attaque: 0.03, tenue: l * 0.7 }); } }
    else { const c = CELESTA[i][k]; if (c) { note(hz(c), t, 0.9, 0.045, { sortie: s }); note(hz(c) * 4, t, 0.25, 0.012, { sortie: s }); } }
    if (tension > 0.3) souffle(t, 0.035, 0.03 * tension, { sortie: s, type: "highpass", f: 7000 });
  }
  function planifier() { if (!voies || !joue || voies.c.state !== "running") return; const c = voies.c; if (prochaine < c.currentTime - 0.2) prochaine = c.currentTime + 0.05; while (prochaine < c.currentTime + 0.3) { croche(prochaine, pas); prochaine += (30 / TEMPO) * (pas % 2 ? 1 - SWING : 1 + SWING); pas++; } }
  function musique(oui) { joue = oui; if (!minuterie) minuterie = setInterval(planifier, 90); }

  const miaou = (t, h = 1, v = 0.09) => { const c = voies.c, o = c.createOscillator(), b = c.createBiquadFilter(), g = c.createGain(); o.type = "sawtooth"; o.frequency.setValueAtTime(420 * h, t); o.frequency.linearRampToValueAtTime(680 * h, t + 0.13); o.frequency.linearRampToValueAtTime(390 * h, t + 0.46); b.type = "bandpass"; b.Q.value = 2.4; b.frequency.setValueAtTime(700, t); b.frequency.linearRampToValueAtTime(1900, t + 0.16); b.frequency.linearRampToValueAtTime(800, t + 0.46); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * 1.6, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5); o.connect(b).connect(g).connect(voies.effets); const e = c.createGain(); e.gain.value = 0.3; g.connect(e).connect(voies.echo); o.start(t); o.stop(t + 0.55); };
  const EFFETS = {
    saut: (t) => note(250, t, 0.11, 0.08, { vers: 430 }),
    mur: (t) => { note(300, t, 0.12, 0.09, { vers: 540 }); souffle(t, 0.06, 0.08, { f: 2600 }); },
    griffe: (t) => { for (let i = 0; i < 3; i++) souffle(t + i * 0.03, 0.09, 0.05, { type: "highpass", f: 3200 }); },
    pose: (t, d) => note(95, t, 0.08, 0.08 + 0.16 * (d.force || 0), { vers: 52 }),
    store: (t) => { note(180, t, 0.26, 0.2, { vers: 620, forme: "triangle" }); note(90, t, 0.12, 0.2, { vers: 60 }); },
    fumee: (t) => souffle(t, 0.7, 0.1, { f: 400, vers: 1500, attaque: 0.1 }),
    craque: (t) => { for (let i = 0; i < 4; i++) souffle(t + i * 0.05, 0.03, 0.14, { f: 900 + i * 260, q: 3 }); },
    sardine: (t, d) => { const n = [74, 76, 77, 79, 81, 82, 85, 86, 89, 93][(d.n - 1) % 10]; note(hz(n), t, 0.35, 0.08, { echo: 0.4 }); note(hz(n + 12), t + 0.05, 0.25, 0.03, { echo: 0.4 }); },
    vie: (t) => { miaou(t, 1.35); [74, 77, 81, 86].forEach((n, i) => note(hz(n), t + 0.1 + i * 0.07, 0.5, 0.06, { echo: 0.5 })); },
    allume: (t) => { note(1400, t, 0.03, 0.06, { forme: "square" }); note(150, t + 0.1, 0.25, 0.07, { forme: "sawtooth", vers: 105, filtre: 700 }); },
    savate: (t) => souffle(t, 0.4, 0.13, { f: 600, vers: 2400 }),
    touche: (t) => { note(200, t, 0.14, 0.3, { vers: 80, forme: "triangle" }); souffle(t, 0.05, 0.25, { f: 1500 }); miaou(t + 0.05, 1.2, 0.07); },
    perdue: (t) => { souffle(t, 0.9, 0.2, { type: "lowpass", f: 700, vers: 200 }); miaou(t + 0.12, 1.0, 0.1); },
    depose: (t) => [86, 81, 89].forEach((n, i) => note(hz(n), t + i * 0.06, 0.4, 0.05, { echo: 0.5 })),
    quartier: (t) => { for (let i = 0; i < 3; i++) for (const [h, v] of [[1, 0.09], [2.76, 0.035], [5.4, 0.014]]) note(294 * h, t + i * 0.7, 1.9, v, { echo: 0.5 }); },
    depasse: (t) => [81, 86, 89].forEach((n, i) => note(hz(n), t + i * 0.08, 0.35, 0.06, { forme: "triangle", echo: 0.4 })),
    fin: (t) => { miaou(t, 0.8, 0.1); [74, 73, 72, 69].forEach((n, i) => note(hz(n - 12), t + 0.4 + i * 0.22, 0.6, 0.08, { forme: "triangle", echo: 0.4 })); },
    clic: (t) => note(1500, t, 0.035, 0.05, { forme: "triangle" }),
  };
  const derniers = {};
  function effet(nom, d = {}) { if (!voies || !reglages.son || voies.c.state !== "running" || !EFFETS[nom]) return; const t = voies.c.currentTime; if (t - (derniers[nom] ?? -1) < 0.05) return; derniers[nom] = t; EFFETS[nom](t + 0.01, d); }
  function regler(o) { Object.assign(reglages, o); try { localStorage.setItem("neuf-vies:son", JSON.stringify(reglages)); } catch { /* rien */ } appliquer(); }
  window.Son9 = { deverrouiller, musique, effet, regler, reglages, tendre: (v) => { tension = v; } };
})();
