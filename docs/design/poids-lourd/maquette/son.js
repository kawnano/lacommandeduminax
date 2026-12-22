// Le son de la maquette : la musique et les effets, joués en direct par le navigateur (aucun fichier).
// Le moteur reprend celui du site (src/components/son/) : mêmes niveaux, même compresseur, même salle, même chef d'orchestre.
// La partition « poids-lourd » : un rock de gala de catch, guitare qui tremble, cuivres et tambour. En plus du moteur :
// le timbre « guitare » et la piste « riff » (une ligne de mélodie écrite, croche par croche).
"use strict";
(function () {
  const NIVEAU_MUSIQUE = 0.45, NIVEAU_EFFETS = 0.5; // ceux du site (le PO trouve toujours le son trop fort : viser bas)
  const courbe = (v) => v * v;
  const reglages = { musique: true, volumeMusique: 0.5, effets: true, volumeEffets: 0.7 };
  try { Object.assign(reglages, JSON.parse(localStorage.getItem("poids-lourd:son") || "{}")); } catch { /* rien */ }

  // Rock de gala : le riff de guitare d'une soirée de catch, la basse qui court, les cuivres qui répondent.
  const PARTITIONS = {
    "poids-lourd": {
      tempo: 146,
      swing: 0.05,
      mesures: [
        { accord: [55, 59, 64], basse: [40, 40, 47, 40, 43, 40, 47, 45], riff: [64, 0, 67, 64, 0, 71, 69, 67] }, // Mim
        { accord: [55, 59, 64], basse: [40, 40, 47, 40, 43, 40, 47, 45], riff: [64, 0, 67, 64, 0, 62, 64, 0] }, // Mim
        { accord: [55, 59, 62], basse: [43, 43, 50, 43, 47, 43, 50, 47], riff: [67, 0, 71, 67, 0, 74, 71, 69] }, // Sol
        { accord: [57, 61, 64], basse: [45, 45, 52, 45, 49, 45, 52, 49], riff: [69, 0, 73, 69, 0, 71, 69, 67] }, // La
        { accord: [55, 59, 64], basse: [40, 40, 47, 40, 43, 40, 47, 45], riff: [64, 0, 67, 64, 0, 71, 69, 67] }, // Mim
        { accord: [55, 60, 64], basse: [48, 48, 43, 48, 52, 48, 43, 47], riff: [72, 0, 71, 67, 0, 64, 67, 0] }, // Do
        { accord: [54, 57, 59, 63], basse: [47, 47, 42, 47, 51, 47, 42, 45], riff: [71, 0, 69, 66, 0, 63, 66, 69] }, // Si7
        { accord: [54, 57, 59, 63], basse: [47, 0, 47, 0, 47, 46, 43, 42], riff: [71, 71, 0, 71, 71, 0, 75, 0] }, // Si7, l'appel
      ],
      clavier: "cuivre",
      relances: [[3, 0.7], [6, 0.35]],
      melodie: 0,
      basse: "slap",
      grosseCaisse: [0, 3, 4],
      caisseClaire: [2, 6],
      claps: [2, 6],
      tambour: [0, 5],
      charleston: "croches",
      feutre: 3400,
      vinyle: 0.08,
    },
  };

  const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);
  const hasard = (a, b) => a + Math.random() * (b - a);

  let voies = null, lecture = null, minuterie = null, bruit = null;

  function salle(c, duree) {
    const n = Math.floor(c.sampleRate * duree), t = c.createBuffer(2, n, c.sampleRate);
    for (let k = 0; k < 2; k++) { const d = t.getChannelData(k); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); }
    const conv = c.createConvolver(); conv.buffer = t; return conv;
  }

  // Les voies du site : compresseur de sortie, musique, effets, et une salle (réverbération) pour chacun.
  function brancher(c, destination) {
    const sortie = c.createDynamicsCompressor();
    sortie.threshold.value = -14; sortie.ratio.value = 4;
    sortie.connect(destination);
    const musique = c.createGain(), effets = c.createGain();
    musique.connect(sortie); effets.connect(sortie);
    const echoMusique = salle(c, 2.4), echoEffets = salle(c, 1.4);
    echoMusique.connect(musique); echoEffets.connect(effets);
    return { c, musique, effets, echoMusique, echoEffets };
  }

  function appliquer() {
    if (!voies) return;
    const t = voies.c.currentTime;
    voies.musique.gain.setTargetAtTime(reglages.musique ? courbe(reglages.volumeMusique) * NIVEAU_MUSIQUE : 0, t, 0.4);
    voies.effets.gain.setTargetAtTime(reglages.effets ? courbe(reglages.volumeEffets) * NIVEAU_EFFETS : 0, t, 0.05);
  }

  function deverrouiller() {
    if (!voies) {
      if (!("AudioContext" in window)) return;
      const c = new AudioContext({ latencyHint: "interactive" });
      voies = brancher(c, c.destination);
      voies.musique.gain.value = 0; voies.effets.gain.value = 0;
      document.addEventListener("visibilitychange", () => { if (document.hidden) void c.suspend(); else void c.resume(); });
    }
    if (voies.c.state !== "running") void voies.c.resume();
    appliquer();
  }

  function tamponBruit(c) {
    if (bruit && bruit.sampleRate === c.sampleRate) return bruit;
    bruit = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = bruit.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return bruit;
  }

  // --- La musique (même chef d'orchestre que le site) ---------------------------------------------

  function vinyle(c) {
    const n = c.sampleRate * 2, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * 0.012;
    for (let k = 0; k < 14; k++) { const i = Math.floor(Math.random() * (n - 40)), f = hasard(0.15, 0.6); for (let j = 0; j < 30; j++) d[i + j] += f * (Math.random() * 2 - 1) * Math.exp(-j / 6); }
    const s = c.createBufferSource(); s.buffer = b; s.loop = true; return s;
  }

  function demarrer(v, nom, quand) {
    const c = v.c, p = PARTITIONS[nom];
    const mix = c.createGain();
    mix.gain.setValueAtTime(0, c.currentTime);
    mix.gain.linearRampToValueAtTime(1, c.currentTime + 2.5);
    const feutre = c.createBiquadFilter();
    feutre.type = "lowpass"; feutre.frequency.value = p.feutre; feutre.Q.value = 0.5;
    mix.connect(feutre); feutre.connect(v.musique);
    const envoi = c.createGain(); envoi.gain.value = 0.32;
    feutre.connect(envoi).connect(v.echoMusique);
    const lfo = c.createOscillator(); lfo.frequency.value = 0.35;
    const ampleur = c.createGain(); ampleur.gain.value = 7;
    lfo.connect(ampleur); lfo.start();
    const craque = vinyle(c), gv = c.createGain(), ph = c.createBiquadFilter();
    gv.gain.value = p.vinyle; ph.type = "highpass"; ph.frequency.value = 900;
    craque.connect(ph).connect(gv).connect(mix); craque.start();
    craque.addEventListener("ended", () => lfo.stop());
    return { nom, p, mix, ondulation: ampleur, vinyle: craque, mesure: 0, croche: 0, prochaine: (quand ?? c.currentTime) + 0.1 };
  }

  function partiel(l, f, t, volume, tenue, forme = "sine", onduler = true) {
    const c = l.mix.context, o = c.createOscillator(), g = c.createGain();
    o.type = forme; o.frequency.value = f;
    if (onduler) l.ondulation.connect(o.detune);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(volume, t + 0.006);
    g.gain.setTargetAtTime(0, t + 0.006, tenue / 4);
    o.connect(g).connect(l.mix);
    o.start(t); o.stop(t + tenue + 0.1);
    o.addEventListener("ended", () => { if (onduler) l.ondulation.disconnect(o.detune); });
  }

  /** Cuivres : deux scies un peu désaccordées, un filtre qui s'ouvre d'un coup puis se referme. Toujours bref. */
  function cuivre(l, midi, t, force, tenue) {
    const c = l.mix.context, f = hz(midi), d = Math.min(tenue, 0.24);
    const filtre = c.createBiquadFilter();
    filtre.type = "lowpass"; filtre.Q.value = 1.1;
    filtre.frequency.setValueAtTime(450, t);
    filtre.frequency.linearRampToValueAtTime(900 + 2300 * force, t + 0.025);
    filtre.frequency.setTargetAtTime(800, t + 0.04, d / 3);
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.055 * force, t + 0.014);
    g.gain.setTargetAtTime(0, t + d * 0.55, d / 4);
    for (const ecart of [-8, 8]) {
      const o = c.createOscillator();
      o.type = "sawtooth"; o.frequency.value = f; o.detune.value = ecart;
      l.ondulation.connect(o.detune);
      o.connect(filtre); o.start(t); o.stop(t + d + 0.35);
      o.addEventListener("ended", () => l.ondulation.disconnect(o.detune));
    }
    filtre.connect(g).connect(l.mix);
  }

  /** Guitare de surf : une scie pincée, très filtrée, avec le tremblement de l'ampli. */
  function guitare(l, midi, t, force, tenue) {
    const c = l.mix.context, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(), tr = c.createGain(), lf = c.createOscillator(), la = c.createGain();
    o.type = "sawtooth"; o.frequency.value = hz(midi); l.ondulation.connect(o.detune);
    f.type = "lowpass"; f.Q.value = 2; f.frequency.setValueAtTime(2600, t); f.frequency.exponentialRampToValueAtTime(700, t + tenue);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.085 * force, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + tenue);
    lf.frequency.value = 9; la.gain.value = 0.35; tr.gain.value = 0.65; lf.connect(la).connect(tr.gain);
    o.connect(f).connect(g).connect(tr).connect(l.mix); o.start(t); lf.start(t); o.stop(t + tenue + 0.05); lf.stop(t + tenue + 0.05);
    o.addEventListener("ended", () => l.ondulation.disconnect(o.detune));
  }

  function basse(l, midi, t, duree) {
    const f = hz(midi);
    if (l.p.basse === "slap") {
      // Basse slappée : la corde ronde, et le claquement du pouce, très court.
      partiel(l, f, t, 0.2, duree * 0.8, "triangle", false);
      partiel(l, f * 2, t, 0.05, 0.05, "square", false);
      return;
    }
    partiel(l, f, t, 0.26, duree, "sine", false);
  }

  function grosseCaisse(l, t, force) {
    const c = l.mix.context, o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.42 * force, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.connect(g).connect(l.mix); o.start(t); o.stop(t + 0.35);
  }

  /** Le grand tambour des supporters : une peau grave qui résonne. */
  function tambour(l, t, force) {
    const c = l.mix.context, o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(92, t); o.frequency.exponentialRampToValueAtTime(58, t + 0.3);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.2 * force, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
    o.connect(g).connect(l.mix); o.start(t); o.stop(t + 0.6);
    frotte(l, t, 0.05 * force, 0.09, "lowpass", 500);
  }

  function frotte(l, t, volume, duree, filtre, f) {
    const c = l.mix.context, s = c.createBufferSource();
    s.buffer = tamponBruit(c);
    const bq = c.createBiquadFilter(); bq.type = filtre; bq.frequency.value = f; bq.Q.value = 0.9;
    const g = c.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(volume, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    s.connect(bq).connect(g).connect(l.mix); s.start(t, Math.random() * 0.8); s.stop(t + duree + 0.05);
  }

  /** Des mains qui claquent ensemble : trois éclats rapprochés, puis la queue. */
  function claps(l, t) {
    for (let k = 0; k < 3; k++) frotte(l, t + k * 0.011, 0.07, 0.02, "bandpass", 1250);
    frotte(l, t + 0.033, 0.06, 0.12, "bandpass", 1150);
  }

  function touche(l, midi, t, force, tenue) {
    if (l.p.clavier === "cuivre") cuivre(l, midi, t, force, tenue);
    else partiel(l, hz(midi), t, 0.1 * force, tenue);
  }

  function jouerCroche(l, t) {
    const { p, croche } = l;
    const m = p.mesures[l.mesure % p.mesures.length];
    const noire = 60 / p.tempo;
    const relance = p.relances.find(([k]) => k === croche);
    if (croche === 0 || (relance && Math.random() < relance[1])) {
      const force = croche === 0 ? hasard(0.85, 1) : hasard(0.5, 0.7);
      const tenue = croche === 0 ? noire * 3.6 : noire * 1.6;
      m.accord.forEach((n, i) => touche(l, n, t + i * hasard(0.004, 0.01), force * hasard(0.85, 1.05), tenue));
    }
    if (croche > 0 && Math.random() < p.melodie) {
      const n = m.accord[Math.floor(Math.random() * m.accord.length)] + 12;
      touche(l, n, t, hasard(0.35, 0.55), noire);
    }
    if (m.riff && m.riff[croche] && l.mesure % 16 >= 4) guitare(l, m.riff[croche], t, croche === 0 ? 1 : 0.8, noire * 0.75);
    const n = m.basse[croche];
    if (n) basse(l, n, t, noire * 0.45);
    if (p.grosseCaisse.includes(croche)) grosseCaisse(l, t, croche === 0 ? 1 : 0.65);
    if (p.caisseClaire.includes(croche)) frotte(l, t, 0.07, 0.16, "bandpass", 1900);
    if (p.claps && p.claps.includes(croche)) claps(l, t);
    if (p.tambour && p.tambour.includes(croche) && l.mesure % 2 === 0) tambour(l, t, croche === 0 ? 1 : 0.7);
    if (p.charleston === "croches") frotte(l, t, croche % 2 === 0 ? 0.035 : 0.022, 0.035, "highpass", 7500);
  }

  function avancer(l, jusque) {
    while (l.prochaine < jusque) {
      jouerCroche(l, l.prochaine);
      const noire = 60 / l.p.tempo;
      l.prochaine += (noire / 2) * (l.croche % 2 === 0 ? 1 + l.p.swing : 1 - l.p.swing);
      l.croche = (l.croche + 1) % 8;
      if (l.croche === 0) l.mesure++;
    }
  }

  function planifier() {
    if (!voies || !lecture || voies.c.state !== "running") return;
    if (lecture.prochaine < voies.c.currentTime - 0.2) lecture.prochaine = voies.c.currentTime + 0.05;
    avancer(lecture, voies.c.currentTime + 0.3);
  }

  function musique(nom) {
    if (!voies) return;
    if (lecture && lecture.nom === nom) return;
    if (lecture) { const t = voies.c.currentTime; lecture.mix.gain.cancelScheduledValues(t); lecture.mix.gain.setValueAtTime(lecture.mix.gain.value, t); lecture.mix.gain.linearRampToValueAtTime(0, t + 1); lecture.vinyle.stop(t + 1.1); lecture = null; }
    if (nom) lecture = demarrer(voies, nom);
    if (!minuterie) minuterie = setInterval(planifier, 90);
    planifier();
  }

  // --- Les effets du jeu ------------------------------------------------------------------------------

  function relier(noeud, echo) {
    noeud.connect(voies.effets);
    if (echo > 0) { const e = voies.c.createGain(); e.gain.value = echo; noeud.connect(e).connect(voies.echoEffets); }
  }
  function note(f, t, duree, volume, { forme = "sine", vers, attaque = 0.004, echo = 0 } = {}) {
    const c = voies.c, o = c.createOscillator(), g = c.createGain();
    o.type = forme; o.frequency.setValueAtTime(f, t);
    if (vers) o.frequency.exponentialRampToValueAtTime(vers, t + duree * 0.8);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(volume, t + attaque); g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    o.connect(g); relier(g, echo); o.start(t); o.stop(t + duree + 0.05);
  }
  function souffle(t, duree, volume, { type = "bandpass", f = 1000, vers, q = 0.8, echo = 0, attaque = 0.01 } = {}) {
    const c = voies.c, s = c.createBufferSource();
    s.buffer = tamponBruit(c);
    const bq = c.createBiquadFilter(); bq.type = type; bq.frequency.setValueAtTime(f, t); bq.Q.value = q;
    if (vers) bq.frequency.exponentialRampToValueAtTime(vers, t + duree);
    const g = c.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(volume, t + attaque); g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    s.connect(bq).connect(g); relier(g, echo); s.start(t, Math.random() * 0.5); s.stop(t + duree + 0.05);
  }

  const metal = (t, base, duree, volume) => [1, 1.51, 2.07, 2.74, 3.9].forEach((k, i) => note(base * k, t, duree / (1 + i * 0.35), volume / (1 + i * 0.5), { forme: "triangle", echo: 0.4 }));
  const clameur = (t, duree, volume) => { souffle(t, duree, volume, { f: 850, q: 0.5, attaque: duree * 0.18, echo: 0.4 }); souffle(t + 0.06, duree * 0.8, volume * 0.45, { f: 2300, q: 0.7, attaque: duree * 0.15 }); };
  const EFFETS = {
    gong: (t) => { metal(t, 520, 1.6, 0.16); metal(t + 0.16, 520, 1.8, 0.14); },
    fin: (t) => { for (let i = 0; i < 3; i++) metal(t + i * 0.24, 520, 1.8, 0.15); },
    choc: (t, d) => { const k = d.k || 0.5; note(170, t, 0.12 + 0.1 * k, 0.28 + 0.3 * k, { vers: 42 }); souffle(t, 0.05 + 0.05 * k, 0.16 + 0.16 * k, { f: 1500, q: 0.6 }); if (k > 0.65) clameur(t + 0.05, 0.7, 0.06); },
    ruee: (t, d) => souffle(t, 0.18, 0.05 + 0.06 * (d.c || 0), { f: 500, vers: 2400 }),
    prise: (t) => { note(190, t, 0.16, 0.12, { forme: "triangle", vers: 330 }); souffle(t, 0.1, 0.06, { f: 1200 }); },
    jet: (t) => { souffle(t, 0.38, 0.12, { f: 420, vers: 2600 }); clameur(t + 0.1, 0.9, 0.06); },
    tapis: (t) => { note(80, t, 0.22, 0.4, { vers: 38 }); souffle(t, 0.1, 0.14, { type: "lowpass", f: 700 }); },
    corde: (t) => { note(620, t, 0.5, 0.12, { forme: "sawtooth", vers: 90 }); souffle(t, 0.05, 0.2, { type: "highpass", f: 2500 }); clameur(t, 0.9, 0.08); },
    cordes: (t) => note(130, t, 0.22, 0.09, { forme: "triangle", vers: 230 }),
    dehors: (t) => { note(95, t, 0.25, 0.32, { vers: 40 }); clameur(t, 1.9, 0.16); },
    glisse: (t) => note(1300, t, 0.5, 0.07, { forme: "triangle", vers: 260 }),
    chaise: (t) => metal(t, 900, 0.35, 0.09),
    chaiseCoup: (t) => { metal(t, 640, 0.5, 0.16); souffle(t, 0.08, 0.2, { f: 2600 }); },
    poulet: (t) => { souffle(t, 0.09, 0.12, { f: 1700 }); souffle(t + 0.12, 0.09, 0.1, { f: 1400 }); note(220, t + 0.22, 0.3, 0.12, { forme: "triangle", vers: 120 }); },
    grossir: (t) => [55, 60, 64, 67].forEach((n, i) => note(hz(n), t + 0.1 + i * 0.07, 0.26, 0.07, { forme: "sawtooth", echo: 0.2 })),
    alerte: (t) => { for (let i = 0; i < 4; i++) note(i % 2 ? 660 : 880, t + i * 0.17, 0.15, 0.06, { forme: "square" }); },
    tuile: (t) => { souffle(t, 0.12, 0.12, { type: "lowpass", f: 520 }); note(120, t, 0.12, 0.12, { vers: 55 }); },
    lance: (t) => note(420, t, 0.4, 0.04, { forme: "triangle", vers: 760 }),
    lutte: (t) => note(300, t, 0.06, 0.08, { forme: "triangle", vers: 420 }),
    libere: (t) => note(330, t, 0.2, 0.1, { forme: "triangle", vers: 800 }),
    pret: (t) => note(980, t, 0.08, 0.05, { forme: "triangle" }),
    clic: (t) => note(1500, t, 0.035, 0.05, { forme: "triangle" }),
    gagne: (t) => { clameur(t, 3, 0.2); [59, 64, 67, 71, 76].forEach((n, i) => { note(hz(n), t + i * 0.12, 0.6, 0.07, { forme: "sawtooth", echo: 0.35 }); note(hz(n - 12), t + i * 0.12, 0.6, 0.05, { forme: "sawtooth" }); }); },
    perdu: (t) => { clameur(t, 2, 0.12); [64, 62, 59].forEach((n, i) => note(hz(n), t + i * 0.18, 0.5, 0.06, { forme: "triangle", echo: 0.3 })); },
  };

  let derniers = {};
  function effet(nom, d = {}) {
    if (!voies || voies.c.state !== "running" || !EFFETS[nom]) return;
    const t = voies.c.currentTime;
    if (derniers[nom] && t - derniers[nom] < 0.05) return; // pas de mitraillette
    derniers[nom] = t;
    EFFETS[nom](t + 0.01, d);
  }

  function regler(suite) {
    Object.assign(reglages, suite);
    try { localStorage.setItem("poids-lourd:son", JSON.stringify(reglages)); } catch { /* rien */ }
    appliquer();
  }

  // Pour mesurer le volume hors ligne (tests) : rend `secondes` de musique dans un OfflineAudioContext.
  async function rendreHorsLigne(nom, secondes, partitions) {
    const c = new OfflineAudioContext(2, Math.floor(44100 * secondes), 44100);
    const v = brancher(c, c.destination);
    v.musique.gain.value = courbe(0.5) * NIVEAU_MUSIQUE;
    const sauve = Object.assign({}, PARTITIONS);
    Object.assign(PARTITIONS, partitions || {});
    const l = demarrer(v, nom, 0);
    avancer(l, secondes);
    Object.keys(PARTITIONS).forEach((k) => delete PARTITIONS[k]); Object.assign(PARTITIONS, sauve);
    return c.startRendering();
  }

  window.Son = { deverrouiller, musique, effet, regler, reglages, PARTITIONS, rendreHorsLigne };
})();
