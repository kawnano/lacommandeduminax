// La file : les règles, sans navigateur. Ce sont celles du site (src/lib/file.ts), inchangées. Seul un mot change : la patience
// du comptoir devient les boulons du manège. En plus ici : des joueurs simulés, avec des réponses rangées de 1 à 100.
"use strict";
(function () {
  const CARTES = [
    ["Ce qui te ferait peur", "Même pas peur", "Je quitte le pays", { "Un pigeon": 5, "Le noir": 22, "Un clown au réveil": 48, "Une araignée géante": 70, "Un requin dans la piscine": 88, "Un chaton": 2, "L'orage": 30, "Un contrôle fiscal": 80, "Seul dans une forêt": 60, "Une maison hantée": 94 }],
    ["Le repas", "Repas de pauvre", "Repas de roi", { "Pâtes sans rien": 4, "Chips écrasées": 11, "Jambon-beurre": 26, "Kebab de minuit": 38, "Couscous du vendredi": 56, "Raclette": 66, "Côte de bœuf": 80, "Homard": 92, "Banquet au château": 99, "Soupe en sachet": 15 }],
    ["L'excuse pour le retard", "Crédible", "Personne n'y croit", { "Grève des trains": 6, "Un pneu crevé": 20, "Panne de réveil": 34, "Plus de batterie": 45, "J'étais en bas": 62, "Mon chat m'a retenu": 78, "Enlevé par des aliens": 98, "J'ai aidé une mamie": 55, "Une licorne sur la route": 94, "Bouchons": 12 }],
    ["Utile en randonnée", "Inutile", "Vital", { "Un piano": 1, "Des talons": 9, "Un grille-pain": 14, "Un parapluie": 40, "Une casquette": 52, "Un sifflet": 63, "Une carte": 78, "De bonnes chaussures": 90, "De l'eau": 99, "Un jeu de cartes": 28 }],
    ["Le piquant", "Rien du tout", "Hôpital", { "Un yaourt": 2, "Ketchup": 9, "Moutarde douce": 21, "Poivre": 33, "Merguez": 47, "Harissa": 68, "Wasabi pur": 77, "Piment entier": 88, "La sauce du défi": 97, "Curry du midi": 40 }],
    ["Le message à 3 h du matin", "Normal", "Je change de numéro", { "Bien rentré ?": 4, "Tu dors ?": 24, "J'ai faim": 32, "Regarde cette vidéo": 40, "J'ai eu une idée": 53, "Faut qu'on parle": 72, "Je suis devant chez toi": 90, "Un vocal de 12 minutes": 80, "Tu me manques": 62, "Qui es-tu ?": 96 }],
    ["Le talent caché", "Inutile", "On devrait te payer", { "Roter l'alphabet": 6, "Bouger les oreilles": 13, "Siffler fort": 25, "Imiter le chien": 34, "Jongler": 49, "Faire un salto": 66, "Cuisiner sans recette": 76, "Parler six langues": 88, "Dormir partout": 42, "Réparer n'importe quoi": 95 }],
    ["La victoire à fêter", "Rien", "Toute la nuit", { "Trouver une place": 12, "Finir le ménage": 8, "Un café gratuit": 18, "Avoir le permis": 60, "Gagner aux cartes": 32, "Un nouveau boulot": 74, "La Coupe du monde": 99, "Le petit pont": 45, "Le derby": 84, "Un bac avec mention": 70 }],
  ];
  const melanger = (l) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const gauss = () => { let s = 0; for (let i = 0; i < 6; i++) s += Math.random(); return (s - 3) / 0.71; };
  /** Les nuls : le moins de têtes qu'il aurait fallu déplacer (hors de la plus longue suite rangée). Positions dans la file. */
  function positionsNulles(t) {
    const n = t.length, long = t.map(() => 1), avant = t.map(() => -1);
    for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) if (t[j] <= t[i] && long[j] + 1 > long[i]) { long[i] = long[j] + 1; avant[i] = j; }
    let fin = 0; for (let i = 1; i < n; i++) if (long[i] > long[fin]) fin = i;
    const garde = new Set(); for (let i = n ? fin : -1; i >= 0; i = avant[i]) garde.add(i);
    return t.flatMap((_, i) => (garde.has(i) ? [] : [i]));
  }
  const nouvelle = (joueurs, moi, manches = 3, boulons = 3) => ({ joueurs, moi, total: manches, depart: boulons, boulons, numero: 0, cartes: melanger(CARTES), parfaits: 0, nuls: 0, fois: {}, manche: null });
  function manche(p) {
    const [question, bas, haut, rep] = p.cartes[p.numero % p.cartes.length]; p.numero++;
    const m = (p.manche = { numero: p.numero, question, bas, haut, tickets: {}, reponses: {}, file: [], prets: {}, avis: {} });
    // Chacun un ticket différent, puis chaque joueur simulé la réponse libre la plus proche de son numéro.
    const pris = new Set(), libres = new Set(Object.keys(rep));
    for (const j of p.joueurs) { let n; do n = 1 + Math.floor(Math.random() * 100); while ([...pris].some((q) => Math.abs(q - n) < 3)); pris.add(n); m.tickets[j] = n; }
    for (const j of melanger(p.joueurs)) if (j !== p.moi) { const mot = [...libres].sort((a, b) => Math.abs(rep[a] - m.tickets[j]) - Math.abs(rep[b] - m.tickets[j]))[0]; libres.delete(mot); m.reponses[j] = mot; m.avis[j] = rep[mot] + gauss() * 5; }
    m.avis[p.moi] = m.tickets[p.moi] + gauss() * 8; return m;
  }
  const ranger = (p) => { const m = p.manche; m.file = melanger(p.joueurs); m.prets = {}; };
  /** Bouger d'une place : -1 vers le 1 (la tête du train), +1 vers le 100. On échange avec son voisin. */
  function bouger(p, j, sens) { const f = p.manche.file, i = f.indexOf(j), k = i + sens; if (i < 0 || k < 0 || k >= f.length) return false; [f[i], f[k]] = [f[k], f[i]]; p.manche.prets[j] = false; return true; }
  /** Ce qu'un joueur simulé ferait maintenant : -1, +1, ou 0 s'il se trouve bien placé. Il connaît son numéro et devine les autres. */
  function envie(p, j) { const m = p.manche, f = m.file, i = f.indexOf(j), moi = m.tickets[j]; const avant = f[i - 1], apres = f[i + 1]; if (avant && m.avis[avant] > moi + 1) return -1; if (apres && m.avis[apres] < moi - 1) return 1; return 0; }
  function verdict(p) {
    const m = p.manche, nuls = positionsNulles(m.file.map((j) => m.tickets[j])).map((i) => m.file[i]); m.nuls = nuls; p.nuls += nuls.length; for (const j of nuls) p.fois[j] = (p.fois[j] || 0) + 1;
    if (nuls.length) p.boulons = Math.max(0, p.boulons - nuls.length); else { p.parfaits++; p.boulons = Math.min(p.depart, p.boulons + 1); }
    return nuls;
  }
  const finie = (p) => p.boulons <= 0 || p.numero >= p.total;
  const Regles = { CARTES, melanger, positionsNulles, nouvelle, manche, ranger, bouger, envie, verdict, finie };
  if (typeof module !== "undefined") module.exports = Regles; else window.Regles = Regles;
})();
