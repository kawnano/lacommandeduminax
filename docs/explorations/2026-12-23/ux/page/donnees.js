// Données fictives de la page. Aucun nom réel : ce sont les pseudos inventés de la base de démonstration.
const PAIRES = [
  // [fichier, famille, format, ce que ça change]
  ["solo-duel-qui-couche", "Jeux solo et duels", "La lucarne, téléphone couché", "On ne pouvait pas entrer dans le duel : figurines et bouton étaient sous l'écran."],
  ["site-recap-ordi", "Le site", "Récap, ordinateur portable", "«\u00a0Télécharger\u00a0» et «\u00a0Partager\u00a0» étaient coupés en bas."],
  ["site-atelier-safari", "Le site", "Atelier, iPhone", "On ne voyait aucun choix : maintenant une rangée entière, sans défiler."],
  ["salons-b2-etage-couche", "Jeux à plusieurs", "Dernier étage, téléphone couché", "Les réponses passaient sous les joueurs, la dernière sortait de l'écran."],
  ["salons-b3-file-petit", "Jeux à plusieurs", "La file, petit téléphone", "L'écran était plus large que le téléphone, «\u00a0Valider\u00a0» coupé."],
  ["salons-b4-complet", "Jeux à plusieurs", "Salon complet, avec un compte", "Trois points qui clignotent, sans sortie. Maintenant une explication et deux portes."],
  ["salons-g2-file-couche", "Jeux à plusieurs", "Salon de La file, téléphone couché", "Le code, les places et les réglages tiennent sans rien couper."],
  ["salons-g4-code-faux", "Jeux à plusieurs", "Un code qui n'existe pas", "Le code reste écrit, prêt à être corrigé."],
  ["solo-course-fin-couche", "Jeux solo et duels", "La course du rat, téléphone couché", "«\u00a0Rejouer\u00a0» et «\u00a0Quitter\u00a0» étaient hors de l'écran."],
  ["solo-bal-choix-petit", "Jeux solo et duels", "Le bal masqué, petit téléphone", "La moitié des réglages sortait à droite."],
  ["solo-poids-salon-fin-couche", "Jeux solo et duels", "Le poids lourd, fin à plusieurs", "Le podium et la revanche d'abord, les réglages derrière «\u00a0Le salon\u00a0»."],
  ["solo-lucarne-reglages-pc", "Jeux solo et duels", "Réglages de La lucarne", "Le titre et la croix étaient au milieu de la feuille."],
  ["tierlist-5-reprendre", "Tierlist", "Quitter en cours", "Tout était perdu. Maintenant : «\u00a0Reprendre, 4 sur 9\u00a0»."],
  ["tierlist-7-apres-inscription", "Tierlist", "Après l'inscription", "La tierlist faite sans compte est retrouvée."],
  ["tierlist-1-modifier", "Tierlist", "Modifier les cartes", "On touchait une tête en voulant enregistrer."],
  ["tierlist-2-sept-cartes-pc", "Tierlist", "Sept cartes sur une ligne", "Elles passaient sur deux rangs, têtes coupées en deux."],
  ["tierlist-10-statistiques-tablette", "Tierlist", "Statistiques, tablette", "Les figurines ne couvrent plus les chiffres."],
  ["site-recap-couche", "Le site", "Récap, téléphone couché", "La carte entière, son sommaire et ses boutons sur un seul écran."],
  ["site-recap-petit", "Le site", "Récap, petit téléphone", "Les trois boutons sont entiers."],
  ["site-atelier-couche", "Le site", "Atelier, téléphone couché", "La figurine à gauche, les choix à droite."],
  ["site-accueil-tablette", "Le site", "Accueil, tablette", "Les affiches des jeux ne passent plus sous le menu, le bouton violet a sa place."],
  ["site-accueil-petit", "Le site", "Accueil, petit téléphone", "Le titre et la commande du jour se lisent en entier."],
  ["site-classements-petit", "Le site", "Classements, petit téléphone", "«\u00a0Ze…\u00a0», «\u00a0Mir…\u00a0» : les pseudos sont de retour."],
  ["site-contrat-petit", "Le site", "Le contrat, petit téléphone", "La carte et le «\u00a0?\u00a0» débordaient à droite."],
  ["site-question-couche", "Le site", "The Jungles, téléphone couché", "Les réponses étaient cachées sous la barre."],
];

const TETES = { Mirabelle: "nain", Marmite: "gobelin", Zebulon: "chat", Capitaine: "parrain", Orga: "randonneur", Turbo: "coureur", Biscotte: "gorille", Patachon: "ours", Lou: "durag" };

// Les univers : couleurs et lettres prises dans la feuille de chaque jeu (src/styles/).
const JEUX = {
  course: { nom: "La course du rat", police: "Bungee", f: "#e4e8ea", c: "#fafbfb", t: "#16191b", d: "#525c61", a: "#c62a1b", ab: "#8f1d10", at: "#fff", o: "#f5d77e", ot: "#221a0a", affiche: 1,
    score: 21495, avant: 9640, u: () => "€", rangs: [["Zebulon", 22180], ["Marmite", 15371], ["Capitaine", 14209]], quoi: "magot" },
  neuf: { nom: "Les neuf vies", police: "Berkshire Swash", f: "#151a48", c: "#2b3377", t: "#fff", d: "#c3cbf6", a: "#ffc65e", ab: "#c98324", at: "#151a48", o: "#ffc65e", ot: "#151a48", affiche: 1,
    score: 380, avant: 142, u: () => "m", rangs: [["Zebulon", 393], ["Biscotte", 296], ["Lou", 295]], quoi: "montée" },
  plus: { nom: "Plus ou moins", police: "Bungee", f: "#1b2c2e", c: "#2b4144", t: "#eef6f4", d: "#a9c0be", a: "#c62a1b", ab: "#8f1d10", at: "#fff", o: "#ffe08a", ot: "#10282a", affiche: 1,
    score: 428, avant: 90, u: () => "kg", rangs: [["Patachon", 440], ["Lou", 352], ["Orga", 334]], quoi: "barre" },
  lucarne: { nom: "La lucarne", police: "Bungee", f: "#0b1030", c: "#1d2454", t: "#f6f4ff", d: "#b9bde0", a: "#ffd23f", ab: "#b98a0c", at: "#0b1030", o: "#ffd23f", ot: "#0b1030",
    score: 23, avant: 9, u: (n) => (n > 1 ? "points" : "point"), rangs: [["Turbo", 24], ["Biscotte", 21], ["Patachon", 19]], quoi: "tournoi", places: 2 },
  balance: { nom: "La balance", police: "Bungee", f: "#c3dacb", c: "#fdf6e3", t: "#1d2b3f", d: "#40545a", a: "#d3281f", ab: "#8c140d", at: "#fff", o: "#f1c04a", ot: "#1d2b3f",
    groupe: "Podium", rangs: [["Mirabelle", 14], ["Marmite", 11], ["Turbo", 8]], perdu: [["Marmite", 15], ["Turbo", 12], ["Mirabelle", 7]], u: (n) => (n > 1 ? "points" : "point"), places: 4 },
  file: { nom: "La file", police: "Bungee", f: "#ffd9a8", c: "#fff8ea", t: "#3a2440", d: "#5f4560", a: "#d12a43", ab: "#8f1127", at: "#fff", o: "#ffcf4a", ot: "#3a2440",
    ensemble: ["Sans faute", "Deux nuls"], total: ["5 sur 5", "3 sur 5"], legende: "tours parfaits", places: 4 },
  etage: { nom: "Dernier étage", police: "Limelight", f: "#2b0813", c: "#4b1424", t: "#fbf1dc", d: "#d9bfa6", a: "#e0b45c", ab: "#8c6420", at: "#24150e", o: "#e0b45c", ot: "#24150e",
    ensemble: ["Tout en haut", "La chute"], total: ["15e", "6e"], legende: "étage atteint", places: 4 },
  nain: { nom: "Le nain et les 5 questions", police: "Grenze Gotisch", f: "#24140d", c: "#5a3b27", t: "#fff1d6", d: "#e6cda8", a: "#ffb52e", ab: "#b96a0e", at: "#2c1604", o: "#ffb52e", ot: "#2c1604",
    groupe: "Gagné", rangs: [["Mirabelle", 3750], ["Marmite", 1854]], perdu: [["Marmite", 4100], ["Mirabelle", 2900]], u: () => "", places: 2 },
  poids: { nom: "Le poids lourd", police: "Bowlby One", f: "#220b2a", c: "#4a1c52", t: "#fff4e0", d: "#d9bfd6", a: "#cf2f1e", ab: "#85180c", at: "#fff", o: "#ffcf33", ot: "#220b2a",
    groupe: "Dernier debout", rangs: [["Mirabelle", 1], ["Patachon", 2], ["Zebulon", 3]], perdu: [["Patachon", 1], ["Zebulon", 2], ["Mirabelle", 3]], ecrire: (n) => ["", "3 sortis", "2 sortis", "1 sorti"][n], places: 4 },
  bal: { nom: "Le bal masqué", police: "Rozha One", f: "#0a231e", c: "#174a3d", t: "#f8efd9", d: "#c9d8c6", a: "#cf2f1e", ab: "#85180c", at: "#fff6e6", o: "#f0be4c", ot: "#0a231e",
    ensemble: ["Démasqué", "Il vous a eus"], total: ["Moustique", "Moustique"], legende: "le mot des invités", places: 4 },
};
const ecrire = (j, n) => (j.ecrire ? j.ecrire(n) : `${n.toLocaleString("fr-FR")}\u00a0${j.u(n)}`.trim());
