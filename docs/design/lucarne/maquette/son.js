// Le son de la maquette : la musique et les effets, joués en direct par le navigateur (aucun fichier).
// Le moteur reprend celui du site (src/components/son/) : mêmes niveaux, même compresseur, même salle, même chef d'orchestre.
// La partition « lucarne » est au format de src/components/son/musique.ts, avec trois nouveautés à ajouter au site :
// le clavier « cuivre » (des accords de cuivres brefs), la basse « slap » et les pistes « claps » et « tambour ».
"use strict";
(function () {
  const NIVEAU_MUSIQUE = 0.45, NIVEAU_EFFETS = 0.5; // ceux du site (le PO trouve toujours le son trop fort : viser bas)
  const courbe = (v) => v * v;
  const reglages = { musique: true, volumeMusique: 0.5, effets: true, volumeEffets: 0.7 };
  try { Object.assign(reglages, JSON.parse(localStorage.getItem("lucarne:son") || "{}")); } catch { /* rien */ }

  // Funk de tribune : cuivres qui claquent, basse slappée, claps et grand tambour de supporters, sous les projecteurs du city.
  const PARTITIONS = {
    lucarne: {
      tempo: 112,
      swing: 0.08,
      mesures: [
        { accord: [55, 59, 62, 64], basse: [40, 0, 40, 0, 52, 0, 50, 47] }, // Mim7
        { accord: [55, 57, 61, 64], basse: [45, 0, 45, 0, 57, 0, 55, 52] }, // La7
        { accord: [55, 59, 62, 64], basse: [40, 0, 40, 0, 52, 0, 50, 47] }, // Mim7
        { accord: [55, 57, 61, 64], basse: [45, 0, 45, 0, 57, 0, 43, 44] }, // La7
        { accord: [55, 59, 60, 64], basse: [48, 0, 48, 0, 55, 0, 52, 48] }, // Do maj7
        { accord: [54, 57, 59, 63], basse: [47, 0, 47, 0, 54, 0, 51, 47] }, // Si7
        { accord: [55, 59, 62, 64], basse: [40, 0, 40, 0, 52, 0, 50, 47] }, // Mim7
        { accord: [54, 57, 59, 63], basse: [47, 0, 47, 0, 54, 0, 47, 46] }, // Si7, la basse retombe vers Mi
      ],
      clavier: "cuivre",
      relances: [[3, 0.75], [6, 0.45]],
      melodie: 0.1,
      basse: "slap",
      grosseCaisse: [0, 3, 5],
      caisseClaire: [2, 6],
      claps: [2, 6],
      tambour: [0, 4],
      charleston: "croches",
      cloche: false,
      feutre: 3600,
      vinyle: 0.1,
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

  const EFFETS = {
    frappe: (t, d) => { note(150, t, 0.13, 0.5, { vers: 48 }); souffle(t, 0.04, 0.25, { type: "highpass", f: 2200 }); void d; },
    tete: (t) => { note(430, t, 0.12, 0.25, { forme: "triangle", vers: 250 }); note(170, t, 0.08, 0.2, { vers: 90 }); },
    corps: (t) => note(160, t, 0.08, 0.18, { vers: 80 }),
    rebond: (t, d) => note(190, t, 0.08, Math.min(0.16, 0.02 * (d.force || 4)), { vers: 95 }),
    barre: (t) => { note(1240, t, 0.5, 0.12, { echo: 0.3 }); note(1870, t, 0.35, 0.06); },
    elan: (t) => souffle(t, 0.12, 0.06, { f: 700, vers: 2200 }),
    saut: (t) => note(260, t, 0.1, 0.06, { vers: 420 }),
    atterrit: (t) => note(90, t, 0.07, 0.15, { vers: 50 }),
    sifflet: (t) => { const c = voies.c, o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), g = c.createGain(); o.frequency.value = 2850; l.frequency.value = 28; lg.gain.value = 140; l.connect(lg).connect(o.frequency); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.09, t + 0.02); g.gain.setValueAtTime(0.09, t + 0.32); g.gain.linearRampToValueAtTime(0, t + 0.4); o.connect(g); relier(g, 0.2); o.start(t); l.start(t); o.stop(t + 0.45); l.stop(t + 0.45); },
    finMatch: (t) => { for (let i = 0; i < 3; i++) EFFETS.sifflet(t + i * 0.45); },
    but: (t) => {
      souffle(t, 2.4, 0.22, { f: 900, q: 0.5, attaque: 0.35, echo: 0.4 });
      souffle(t + 0.1, 1.8, 0.1, { f: 2400, q: 0.7, attaque: 0.3 });
      [64, 67, 71, 76].forEach((n, i) => note(hz(n), t + 0.05 + i * 0.09, 0.5, 0.07, { forme: "sawtooth", echo: 0.3 }));
    },
    pouvoir: (t) => { souffle(t, 0.4, 0.16, { f: 400, vers: 3200, q: 1.2 }); [72, 79, 84].forEach((n, i) => note(hz(n), t + i * 0.06, 0.3, 0.05, { echo: 0.4 })); },
    tour: (t) => { souffle(t, 0.7, 0.25, { type: "lowpass", f: 260, q: 0.6, attaque: 0.08 }); note(70, t, 0.6, 0.2, { vers: 55 }); },
    pierre: (t) => { note(300, t, 0.08, 0.2, { forme: "triangle", vers: 120 }); souffle(t, 0.07, 0.15, { f: 1400 }); },
    chat: (t) => { const o = voies.c.createOscillator(), g = voies.c.createGain(); o.type = "triangle"; o.frequency.setValueAtTime(620, t); o.frequency.linearRampToValueAtTime(1050, t + 0.12); o.frequency.linearRampToValueAtTime(560, t + 0.38); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.09, t + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42); o.connect(g); relier(g, 0.2); o.start(t); o.stop(t + 0.45); },
    miaou: (t) => { EFFETS.chat(t); note(220, t + 0.05, 0.25, 0.1, { vers: 120 }); },
    valise: (t) => souffle(t, 0.5, 0.1, { f: 600, vers: 1600 }),
    pose: (t) => { note(110, t, 0.12, 0.25, { vers: 60 }); [88, 93, 91].forEach((n, i) => note(hz(n), t + 0.08 + i * 0.07, 0.2, 0.04)); },
    billets: (t) => { for (let i = 0; i < 6; i++) note(hz(86 + ((i * 5) % 9)), t + i * 0.05, 0.15, 0.04); },
    transfert: (t) => { note(300, t, 0.22, 0.12, { forme: "triangle", vers: 1800 }); note(1800, t + 0.22, 0.2, 0.08, { forme: "triangle", vers: 300 }); },
    seisme: (t) => { note(72, t, 0.8, 0.45, { vers: 34 }); souffle(t, 0.7, 0.3, { type: "lowpass", f: 300, attaque: 0.01 }); },
    grizzli: (t) => { note(110, t, 0.5, 0.2, { forme: "sawtooth", vers: 70 }); souffle(t, 0.5, 0.12, { type: "lowpass", f: 500 }); },
    galerie: (t) => souffle(t, 0.9, 0.2, { type: "lowpass", f: 180, attaque: 0.05 }),
    surgit: (t) => { souffle(t, 0.25, 0.2, { type: "lowpass", f: 600 }); note(140, t, 0.15, 0.25, { vers: 420 }); },
    fee: (t) => { [84, 88, 91, 96, 100].forEach((n, i) => note(hz(n), t + i * 0.045, 0.3, 0.05, { echo: 0.5 })); note(500, t + 0.15, 0.1, 0.25, { forme: "triangle", vers: 180 }); },
    bonneteau: (t) => { for (let i = 0; i < 3; i++) note(900 + i * 220, t + i * 0.06, 0.06, 0.08, { forme: "square" }); },
    pschitt: (t) => souffle(t, 0.22, 0.12, { type: "highpass", f: 3000 }),
    butEnOr: (t) => [76, 79, 83, 88].forEach((n, i) => note(hz(n), t + i * 0.1, 0.4, 0.06, { forme: "sawtooth", echo: 0.3 })),
    clic: (t) => note(1500, t, 0.035, 0.05, { forme: "triangle" }),
    gagne: (t) => [67, 72, 76, 79, 84].forEach((n, i) => note(hz(n), t + i * 0.1, 0.5, 0.07, { forme: "sawtooth", echo: 0.35 })),
    sprint: (t) => { souffle(t, 0.35, 0.12, { f: 900, vers: 3400 }); note(520, t, 0.18, 0.07, { forme: "triangle", vers: 1300 }); },
    amende: (t) => { note(1900, t, 0.06, 0.08, { forme: "square" }); note(80, t + 0.07, 0.12, 0.3, { vers: 45 }); souffle(t + 0.07, 0.12, 0.12, { f: 2500 }); },
    grosbras: (t) => { souffle(t, 0.6, 0.28, { type: "lowpass", f: 220, q: 0.6, attaque: 0.06 }); note(62, t, 0.5, 0.3, { vers: 44 }); },
    colis: (t) => souffle(t, 0.5, 0.08, { f: 1800, vers: 500 }),
    livre: (t) => { note(120, t, 0.14, 0.32, { vers: 60 }); souffle(t, 0.12, 0.2, { type: "lowpass", f: 900 }); [79, 84].forEach((n, i) => note(hz(n), t + 0.12 + i * 0.08, 0.2, 0.05)); },
    carton: (t) => { EFFETS.sifflet(t); EFFETS.sifflet(t + 0.45); },
    retour: (t) => note(300, t, 0.15, 0.07, { forme: "triangle", vers: 700 }),
    neige: (t) => { [96, 91, 88, 84, 91, 96].forEach((n, i) => note(hz(n), t + i * 0.07, 0.4, 0.04, { forme: "triangle", echo: 0.5 })); },
    copie: (t) => [79, 86, 91].forEach((n, i) => note(hz(n), t + i * 0.05, 0.3, 0.05, { echo: 0.4 })),
    debloque: (t) => [72, 76, 79, 84, 88, 91].forEach((n, i) => note(hz(n), t + i * 0.08, 0.6, 0.06, { forme: "triangle", echo: 0.4 })),
    perdu: (t) => [67, 63, 60].forEach((n, i) => note(hz(n), t + i * 0.18, 0.5, 0.06, { forme: "triangle", echo: 0.3 })),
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
    try { localStorage.setItem("lucarne:son", JSON.stringify(reglages)); } catch { /* rien */ }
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
