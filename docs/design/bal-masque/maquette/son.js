// Le son du bal, joué en direct par le navigateur (aucun fichier) : une valse de boîte à musique et de cordes pincées,
// et les effets. Mêmes voies et mêmes niveaux que le son du site (src/components/son/) : viser bas.
"use strict";
(function () {
  const NIVEAU_MUSIQUE = 0.45, NIVEAU_EFFETS = 0.5, courbe = (v) => v * v;
  const reglages = { musique: true, volumeMusique: 0.5, effets: true, volumeEffets: 0.7 };
  try { Object.assign(reglages, JSON.parse(localStorage.getItem("bal-masque:son") || "{}")); } catch { /* rien */ }
  const hz = (n) => 440 * Math.pow(2, (n - 69) / 12), hasard = (a, b) => a + Math.random() * (b - a);

  // Une mesure : basse, accord, chant [note, durée en temps]. Trois temps.
  const LAM = [45, [57, 60, 64]], MI = [40, [56, 59, 62]], REM = [50, [57, 62, 65]], SOL = [43, [55, 59, 65]], DO = [48, [55, 60, 64]], FA = [41, [57, 60, 65]], SI = [47, [57, 62, 65]];
  const VALSE = [
    [LAM, [76, 2], [72, 1]], [LAM, [69, 1], [71, 1], [72, 1]], [MI, [74, 2], [71, 1]], [MI, [68, 3]],
    [MI, [74, 2], [71, 1]], [MI, [68, 1], [69, 1], [71, 1]], [LAM, [72, 2], [69, 1]], [LAM, [64, 3]],
    [REM, [77, 2], [74, 1]], [REM, [69, 1], [72, 1], [74, 1]], [SOL, [76, 1.5], [74, 0.5], [71, 1]], [DO, [72, 2], [67, 1]],
    [FA, [69, 1], [72, 1], [76, 1]], [SI, [74, 2], [77, 1]], [MI, [76, 1], [75, 1], [76, 1]], [LAM, [69, 3]],
  ];
  const TEMPS = 60 / 152;
  let voies = null, lecture = null, minuterie = null, bruit = null;

  function salle(c, duree) { const n = Math.floor(c.sampleRate * duree), t = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = t.getChannelData(k); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); } const v = c.createConvolver(); v.buffer = t; return v; }
  function brancher(c) {
    const sortie = c.createDynamicsCompressor(); sortie.threshold.value = -14; sortie.ratio.value = 4; sortie.connect(c.destination);
    const musique = c.createGain(), effets = c.createGain(), echoMusique = salle(c, 2.8), echoEffets = salle(c, 1.8);
    musique.connect(sortie); effets.connect(sortie); echoMusique.connect(musique); echoEffets.connect(effets);
    return { c, musique, effets, echoMusique, echoEffets };
  }
  function appliquer() { if (!voies) return; const t = voies.c.currentTime; voies.musique.gain.setTargetAtTime(reglages.musique ? courbe(reglages.volumeMusique) * NIVEAU_MUSIQUE : 0, t, 0.4); voies.effets.gain.setTargetAtTime(reglages.effets ? courbe(reglages.volumeEffets) * NIVEAU_EFFETS : 0, t, 0.05); }
  function deverrouiller() {
    if (!voies) { if (!("AudioContext" in window)) return; voies = brancher(new AudioContext({ latencyHint: "interactive" })); voies.musique.gain.value = 0; voies.effets.gain.value = 0; document.addEventListener("visibilitychange", () => void (document.hidden ? voies.c.suspend() : voies.c.resume())); }
    if (voies.c.state !== "running") void voies.c.resume();
    appliquer();
  }
  function souffleBrut(c) { if (bruit && bruit.sampleRate === c.sampleRate) return bruit; bruit = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = bruit.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return bruit; }

  // --- La valse ---
  function son(l, f, t, volume, duree, forme, attaque = 0.005) { const c = l.mix.context, o = c.createOscillator(), g = c.createGain(); o.type = forme; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(volume, t + attaque); g.gain.setTargetAtTime(0, t + attaque, duree / 4); o.connect(g).connect(l.mix); o.start(t); o.stop(t + duree + 0.2); }
  const boite = (l, n, t, v, d) => { son(l, hz(n), t, 0.11 * v, d * 1.4, "sine"); son(l, hz(n) * 3.01, t, 0.018 * v, d * 0.5, "sine"); son(l, hz(n) * 5.4, t, 0.008 * v, 0.12, "sine"); };
  const pince = (l, n, t, v) => { son(l, hz(n), t, 0.075 * v, 0.3, "triangle"); son(l, hz(n) * 2, t, 0.014 * v, 0.14, "sine"); };
  function corde(l, n, t, d) { const c = l.mix.context, f = c.createBiquadFilter(), g = c.createGain(); f.type = "lowpass"; f.frequency.value = 1100; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.017, t + d * 0.35); g.gain.linearRampToValueAtTime(0, t + d * 1.1); for (const e of [-7, 7]) { const o = c.createOscillator(); o.type = "sawtooth"; o.frequency.value = hz(n); o.detune.value = e; o.connect(f); o.start(t); o.stop(t + d * 1.15); } f.connect(g).connect(l.mix); }
  function mesure(l, t) {
    const [[b, accord], ...chant] = VALSE[l.n % VALSE.length], tour = Math.floor(l.n / VALSE.length) % 3;
    pince(l, b, t, 1.5); for (const k of [1, 2]) accord.forEach((n, i) => pince(l, n, t + (k * TEMPS + i * 0.006) * (k === 1 ? 0.97 : 1), hasard(0.42, 0.55)));
    if (tour > 0) corde(l, accord[1] + 12, t, TEMPS * 3);
    if (tour !== 2 || l.n % 2) { let q = t; for (const [n, d] of chant) { boite(l, n + (tour === 1 ? 12 : 0), q, hasard(0.8, 1), d * TEMPS * 1.6); q += d * TEMPS; } }
  }
  function demarrer(v) { const c = v.c, mix = c.createGain(), feutre = c.createBiquadFilter(), envoi = c.createGain(); feutre.type = "lowpass"; feutre.frequency.value = 3600; envoi.gain.value = 0.4; mix.gain.setValueAtTime(0, c.currentTime); mix.gain.linearRampToValueAtTime(1, c.currentTime + 2); mix.connect(feutre); feutre.connect(v.musique); feutre.connect(envoi).connect(v.echoMusique); return { mix, n: 0, prochaine: c.currentTime + 0.1 }; }
  function avancer(l, jusque) { while (l.prochaine < jusque) { mesure(l, l.prochaine); l.prochaine += TEMPS * 3; l.n++; } }
  function planifier() { if (!voies || !lecture || voies.c.state !== "running") return; if (lecture.prochaine < voies.c.currentTime - 0.2) lecture.prochaine = voies.c.currentTime + 0.05; avancer(lecture, voies.c.currentTime + 0.5); }
  function musique() { if (!voies || lecture) return; lecture = demarrer(voies); minuterie = minuterie || setInterval(planifier, 120); planifier(); }
  /** La salle retient son souffle : la musique se tait un moment. */
  function silence(oui) { if (lecture) { const t = voies.c.currentTime; lecture.mix.gain.cancelScheduledValues(t); lecture.mix.gain.setTargetAtTime(oui ? 0.06 : 1, t, oui ? 0.25 : 0.8); } }

  // --- Les effets ---
  function relier(n, echo) { n.connect(voies.effets); if (echo) { const e = voies.c.createGain(); e.gain.value = echo; n.connect(e).connect(voies.echoEffets); } }
  function note(f, t, duree, volume, { forme = "sine", vers, echo = 0.2, attaque = 0.004 } = {}) { const c = voies.c, o = c.createOscillator(), g = c.createGain(); o.type = forme; o.frequency.setValueAtTime(f, t); if (vers) o.frequency.exponentialRampToValueAtTime(vers, t + duree * 0.8); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(volume, t + attaque); g.gain.exponentialRampToValueAtTime(0.0001, t + duree); o.connect(g); relier(g, echo); o.start(t); o.stop(t + duree + 0.05); }
  function souffle(t, duree, volume, { type = "bandpass", f = 1000, vers, q = 0.8, echo = 0.2, attaque = 0.01 } = {}) { const c = voies.c, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = souffleBrut(c); s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); b.Q.value = q; if (vers) b.frequency.exponentialRampToValueAtTime(vers, t + duree); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(volume, t + attaque); g.gain.exponentialRampToValueAtTime(0.0001, t + duree); s.connect(b).connect(g); relier(g, echo); s.start(t, Math.random() * 0.5); s.stop(t + duree + 0.05); }
  const EFFETS = {
    clic: (t) => note(1300, t, 0.05, 0.05, { forme: "triangle", echo: 0 }),
    carton: (t) => { souffle(t, 0.16, 0.1, { f: 1800, vers: 4200 }); note(880, t + 0.1, 0.4, 0.05); note(1320, t + 0.17, 0.5, 0.04); },
    mot: (t, d) => { note(520 + (d.k || 0) * 34, t, 0.16, 0.12, { forme: "triangle" }); note(780 + (d.k || 0) * 34, t + 0.05, 0.2, 0.06); },
    secret: (t) => { for (let i = 0; i < 4; i++) souffle(t + i * 0.09, 0.09, 0.07, { f: 3200 + i * 500, q: 1.4 }); },
    choix: (t) => note(660, t, 0.1, 0.08, { forme: "triangle" }),
    jeton: (t, d) => note(700 + (d.k || 0) * 45, t, 0.08, 0.07, { forme: "triangle" }),
    noir: (t) => { note(180, t, 0.7, 0.16, { vers: 60 }); souffle(t, 0.5, 0.05, { type: "lowpass", f: 900, vers: 200 }); },
    roulement: (t, d) => { const n = Math.floor((d.duree || 2.4) * 22); for (let i = 0; i < n; i++) souffle(t + i / 22, 0.06, 0.018 + 0.05 * (i / n), { f: 320, q: 0.7, echo: 0.1 }); },
    projo: (t) => note(150, t, 0.07, 0.14, { forme: "square", vers: 90, echo: 0.1 }),
    masque: (t) => { note(1400, t, 0.3, 0.06, { vers: 500 }); [0.42, 0.62, 0.74].forEach((q, i) => { note(2100 - i * 130, t + q, 0.16, 0.05 / (i + 1), { forme: "triangle" }); souffle(t + q, 0.05, 0.08 / (i + 1), { f: 2600 }); }); },
    invite: (t) => [64, 60, 57].forEach((n, i) => note(hz(n), t + i * 0.17, 0.7, 0.09, { forme: "triangle", echo: 0.5 })),
    intrus: (t) => [57, 60, 64, 69].forEach((n, i) => { note(hz(n), t + i * 0.07, 1, 0.055, { forme: "sawtooth", echo: 0.5 }); note(hz(n + 12), t + i * 0.07, 1, 0.05, { echo: 0.5 }); }),
    gagne: (t) => [57, 61, 64, 69, 73, 76].forEach((n, i) => note(hz(n + 12), t + i * 0.1, 1.1, 0.07, { forme: "triangle", echo: 0.6 })),
    perdu: (t) => [69, 65, 62, 57].forEach((n, i) => note(hz(n), t + i * 0.2, 0.8, 0.08, { forme: "triangle", echo: 0.5 })),
  };
  function effet(nom, d = {}) { if (voies && voies.c.state === "running" && EFFETS[nom]) EFFETS[nom](voies.c.currentTime + 0.01, d); }
  function regler(suite) { Object.assign(reglages, suite); try { localStorage.setItem("bal-masque:son", JSON.stringify(reglages)); } catch { /* rien */ } appliquer(); }
  /** Pour mesurer le volume sans l'écouter : rend la musique hors ligne, au réglage par défaut. */
  async function mesurer(secondes) { const c = new OfflineAudioContext(2, 44100 * secondes, 44100), v = brancher(c); v.musique.gain.value = courbe(0.5) * NIVEAU_MUSIQUE; avancer(demarrer(v), secondes); const b = await c.startRendering(), d = b.getChannelData(0); let s = 0, p = 0; for (let i = 88200; i < d.length; i++) { s += d[i] * d[i]; p = Math.max(p, Math.abs(d[i])); } return { moyenne: 10 * Math.log10(s / (d.length - 88200)), crete: 20 * Math.log10(p) }; }
  window.Son = { reglages, regler, deverrouiller, musique, silence, effet, mesurer };
})();
