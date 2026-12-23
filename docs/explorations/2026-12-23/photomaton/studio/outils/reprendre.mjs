// Reprend du Bazar et des Loges ce que les figurines portent et qui les accompagne : node outils/reprendre.mjs → bazar.json
// Les modèles restent dans leurs dossiers (branches claude/explo-bazar et claude/explo-loges) ; construire.mjs les copie dans la page.
import fs from "node:fs";
import path from "node:path";
import { BAZAR } from "./sources.mjs";
const ici = path.join(import.meta.dirname, ".."), lire = (f) => JSON.parse(fs.readFileSync(path.join(BAZAR, f), "utf8"));
const squelette = JSON.parse(fs.readFileSync(path.join(ici, "squelette.json"), "utf8")), ajust = lire("ajustements.json");
const SITE = { fantome: "Le Fantôme", pirate: "Le Pirate", astronaute: "L'Astronaute", sorciere: "La Sorcière", cowboy: "Le Cow-boy", dragon: "Le Dragon", ninja: "Le Ninja", sirene: "La Sirène" };
const BAZARS = { "chevalier-3": "Le Chevalier", "cactus-3": "Le Cactus", "dragon-2": "Le Petit Dragon", "yeti-3": "Le Yéti", momie: "La Momie", genie: "Le Génie", coupe: "La Coupe" };
const fiches = lire("catalogue/compagnons.json");
const r = {
  accessoires: Object.fromEntries(lire("catalogue/accessoires.json").map((x) => [x.id, { nom: x.nom, ou: x.repere, ...(x.couvre ? { couvre: true } : {}) }])),
  compagnons: {
    ...Object.fromEntries(Object.entries(SITE).map(([id, nom]) => [id, { nom, taille: 0.56 }])),
    ...Object.fromEntries(Object.entries(BAZARS).map(([id, nom]) => { const f = fiches.find((x) => x.id === id); return [id, { nom, taille: f.taille, pieces: f.pieces, anims: f.anims }]; })),
  },
  ajustements: Object.fromEntries(Object.keys(squelette).map((id) => [id, ajust[id]])),
};
fs.writeFileSync(path.join(ici, "bazar.json"), JSON.stringify(r) + "\n");
console.log(Object.keys(r.accessoires).length, "accessoires,", Object.keys(r.compagnons).length, "compagnons");
