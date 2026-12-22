// Comment chaque figurine se déforme : hauteur du cou et de la hanche (dans le modèle), largeur des jambes,
// agrandissement de la tête et réduction du corps.
window.REGLAGES = {
  nain:       { hr: 0.45, cou: -0.66, hanche: -1.2,  larg: 0.34, tete: 1.25, corps: 0.95 },
  gobelin:    { hr: 0.52, cou: -0.36, hanche: -1.12, larg: 0.38, zmin: -0.25, tete: 1.4,  corps: 0.8 },
  chat:       { hr: 0.55, cou: -0.27, hanche: -1.0,  larg: 0.4,  zmax: 0.22, tete: 1.45, corps: 0.8 },
  parrain:    { hr: 0.6, cou: -0.18, hanche: -1.28, larg: 0.42, tete: 1.5,  corps: 0.8 },
  randonneur: { hr: 0.55, cou: -0.26, hanche: -1.1,  larg: 0.4,  tete: 1.45, corps: 0.8 },
  coureur:    { hr: 0.55, cou: -0.04, hanche: -1.0,  larg: 0.42, tete: 1.5,  corps: 0.8 },
  gorille:    { hr: 0.42, cou: 0.0,   hanche: -1.1,  larg: 0.48, tete: 1.85, corps: 0.78 },
  ours:       { hr: 0.62, cou: -0.25, hanche: -1.0,  larg: 0.42, tete: 1.45, corps: 0.8 },
  durag:      { hr: 0.55, cou: -0.15, hanche: -1.25, larg: 0.4,  tete: 1.5,  corps: 0.8 },
  // Les personnages à débloquer.
  rat:         { hr: 0.52, cou: -0.31, hanche: -1.1,  larg: 0.4,  tete: 1.45, corps: 0.8 },
  controleur:  { hr: 0.55, cou: -0.26, hanche: -1.12, larg: 0.38, tete: 1.45, corps: 0.8 },
  troll:       { hr: 0.55, cou: -0.34, hanche: -1.1,  larg: 0.42, tete: 1.4,  corps: 0.82 },
  livreur:     { hr: 0.55, cou: -0.27, hanche: -1.1,  larg: 0.4,  tete: 1.45, corps: 0.8 },
  arbitre:     { hr: 0.55, cou: -0.27, hanche: -1.1,  larg: 0.4,  tete: 1.45, corps: 0.8 },
  dore:        { hr: 0.55, cou: -0.27, hanche: -1.1,  larg: 0.4,  tete: 1.45, corps: 0.8 },
  "pere-noel": { hr: 0.55, cou: -0.28, hanche: -1.1,  larg: 0.44, tete: 1.45, corps: 0.8 },
};
