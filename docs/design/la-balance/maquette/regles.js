// La balance : les règles, sans navigateur. Ce sont celles du site (src/lib/balance.ts), inchangées. En plus ici : des
// joueurs simulés, qui ont pour chaque carte des indices rangés de 0 à 100.
"use strict";
(function () {
  const ZONES = { 4: 3, 3: 7.5, 2: 12 };
  const points = (position, cible) => { const d = Math.abs(position - cible); return d <= ZONES[4] ? 4 : d <= ZONES[3] ? 3 : d <= ZONES[2] ? 2 : 0; };
  const pointsBalance = (l) => (l.length ? Math.round(l.reduce((a, b) => a + b, 0) / l.length) : 0);
  const CARTES = [
    ["Repas de pauvre", "Repas de roi", { "Pâtes sans rien": 6, "Jambon-beurre": 24, "Couscous du vendredi": 52, "Raclette": 66, "Côte de bœuf": 80, "Homard": 93 }],
    ["Pas dangereux", "Mortel", { "Un trampoline": 26, "Trottinette électrique": 48, "Moto sans casque": 74, "Les échecs": 7, "Requin": 88, "Un frigo ouvert": 14 }],
    ["Excuse valable", "Excuse bidon", { "Accouchement": 6, "Grève des trains": 22, "Plus de batterie": 50, "Panne de réveil": 62, "J'ai aqua-poney": 80, "Mon chat m'a retenu": 92 }],
    ["Calme", "Chaos total", { "Bibliothèque": 7, "Repas de famille": 54, "Ikea le samedi": 72, "Un mariage": 60, "Soldes": 82, "Une crèche": 93, "Le dimanche soir": 20 }],
    ["Ringard", "Stylé", { "Sandales-chaussettes": 9, "Le survêt au resto": 30, "La moustache": 52, "Un trench": 72, "Vinyles": 82, "La banane en cuir": 40 }],
    ["Froid", "Brûlant", { "Banquise": 4, "Frigo": 16, "Bain oublié": 38, "Mars à Lille": 26, "Sauna": 78, "Première gorgée de thé": 91 }],
    ["Petit", "Gigantesque", { "Une miette": 5, "Un studio à Paris": 18, "Un ours": 55, "Un stade": 82, "Le Mont-Blanc": 94, "Un camion": 66 }],
    ["Honnête", "Arnaque", { "Le boulanger": 8, "Vide-grenier": 34, "Assurance de téléphone": 72, "Machine à pinces": 82, "Prince par e-mail": 96, "Un garagiste": 58 }],
    ["Discret", "Tape-à-l'œil", { "Le ninja": 5, "Un gilet gris": 18, "Lunettes de soleil dedans": 64, "Limousine rose": 95, "Un tatouage": 48, "Paillettes": 84 }],
  ];
  const melanger = (l) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const gauss = () => { let s = 0; for (let i = 0; i < 6; i++) s += Math.random(); return (s - 3) / 0.71; };
  const borne = (v, a, b) => Math.max(a, Math.min(b, v));

  function nouvelle(joueurs, moi) {
    // Chacun est la balance une fois ; dans la maquette, toi en deuxième.
    const autres = melanger(joueurs.filter((j) => j !== moi)), ordre = moi ? [autres[0], moi, ...autres.slice(1)] : autres;
    return { joueurs, moi, ordre, cartes: melanger(CARTES), scores: Object.fromEntries(joueurs.map((j) => [j, 0])), numero: 0, total: ordre.length, manche: null };
  }
  function manche(p) {
    const [gauche, droite, indices] = p.cartes[p.numero % p.cartes.length], balance = p.ordre[p.numero], simule = balance !== p.moi, noms = Object.keys(indices);
    const mot = noms[Math.floor(Math.random() * noms.length)], cible = simule ? borne(indices[mot] + gauss() * 2.5, 6, 94) : 8 + Math.random() * 84;
    p.numero++;
    p.manche = { numero: p.numero, gauche, droite, balance, cible, indice: null, prevu: simule ? mot : null, devins: p.joueurs.filter((j) => j !== balance), poses: {}, points: {} };
    return p.manche;
  }
  /** Où un joueur simulé se place : autour de la cible, plus ou moins bien. */
  const deviner = (m) => borne(m.cible + gauss() * (Math.random() < 0.25 ? 22 : 7.5), 0, 100);
  function reveler(p) {
    const m = p.manche; for (const j of m.devins) { m.points[j] = m.poses[j] === undefined ? 0 : points(m.poses[j], m.cible); p.scores[j] += m.points[j]; }
    m.points[m.balance] = pointsBalance(m.devins.map((j) => m.points[j])); p.scores[m.balance] += m.points[m.balance]; return m.points;
  }
  const classement = (p) => [...p.joueurs].sort((a, b) => p.scores[b] - p.scores[a]);
  const Regles = { ZONES, points, pointsBalance, CARTES, melanger, nouvelle, manche, deviner, reveler, classement };
  if (typeof module !== "undefined") module.exports = Regles; else window.Regles = Regles;
})();
