/**
 * node catalogues.mjs <catalogue.json du Bazar> <liste des meubles des loges> : rassemble les objets des deux équipes voisines,
 * propose un prix pour chacun et écrit catalogues.json, que lisent mesurer.mjs et la maquette.
 *
 * Le Bazar garde les prix proposés par son équipe. Les meubles des loges n'en ont pas : ils suivent cinq prix simples, un par famille.
 */
import fs from "node:fs";
import path from "node:path";

export const FAMILLES = {
  petit: { nom: "Petit objet", prix: 40 },
  decor: { nom: "Décor et lumière", prix: 70 },
  meuble: { nom: "Meuble", prix: 100 },
  vivant: { nom: "Meuble dont la figurine se sert", prix: 140 },
  piece: { nom: "Pièce maîtresse", prix: 240 },
};
/** Donnés à chacun dès le premier jour : de quoi habiter sa loge. */
export const OFFERTS = ["fauteuil", "lit", "table-basse", "lampadaire", "tapis-long", "commode", "etagere", "affiche-jeu", "cadre-photo", "pile-livres"];
/** Le trône se gagne (exploit du Bazar), il ne se vend pas. */
const GAGNES = ["trone-gobelin"];
/** Ceux qui n'arrivent qu'au fil de l'année, un par vendredi, dans l'ordre des saisons (images/arrivages.webp). Les autres sont en vente dès le départ. */
const ARRIVAGES = [
  ["lanterne-mine", "paravent", "cristaux", "tapis-rond", "cloche-ring", "monstera", "wagonnet", "sac-frappe"],
  ["cactus", "tonneau", "piano", "coffre-fort", "cheval-bois", "bar", "mur-indices", "reverbere"],
  ["coffre", "lampe-table", "globe", "gouttiere-chat", "fenetre", "panier", "gramophone", "tas-or"],
  ["table-haute", "aquarium", "pouf", "coiffeuse", "fauteuil-suspendu", "barbe-a-papa", "bouquet", "lampe-evantail"],
  ["lampe-lave", "lune", "neon-etoile", "borne", "tapis-etoile", "tele", "boule-disco", "projecteur"],
  ["chandelier", "squelette", "horloge", "bibliotheque", "machine-a-ecrire", "arbre-a-chat", "masque-mural", "rideau-velours"],
  ["guirlande", "reveil", "cheminee", "canape"],
].flat();
/** Les plus beaux de chaque univers : ce que l'on veut longtemps. */
const MAITRESSES = ["piano", "borne", "cheval-bois", "tas-or", "arbre-a-chat", "coffre-fort", "bureau-parrain", "cabine-telephone", "aquarium", "squelette", "rideau-scene", "lustre", "wagon", "cellule", "boule-disco"];

function famille(m) {
  if (MAITRESSES.includes(m.id)) return "piece";
  const volume = m.l * m.p * m.h;
  if (volume < 0.32 && !(m.pose === "mur" && m.l > 1.2)) return "petit";
  if (m.geste && m.geste !== "admirer") return "vivant";
  if (m.pose !== "sol" || m.rayon === "lumieres" || volume < 1.1) return "decor";
  return "meuble";
}

if (import.meta.filename === path.resolve(process.argv[1])) {
  const bazar = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
  const loges = JSON.parse(fs.readFileSync(process.argv[3], "utf8")).m;
  const G = bazar.gestes;
  const listes = { ...Object.fromEntries(Object.entries(G).map(([k, v]) => [k, v])), objets: bazar.objets, auras: bazar.auras, decors: bazar.decors };
  const objets = [];
  for (const [quoi, l] of Object.entries(listes)) for (const o of l) if (["bazar", "saison"].includes(o.obtention) && o.prix) objets.push({ id: o.id, nom: o.nom, ou: "bazar", famille: o.rayon ?? quoi, prix: o.prix, teinte: o.teinte ?? o.fond?.[1] });
  for (const m of loges) {
    if (m.id.startsWith("tr-") || m.id.startsWith("bazar-") || OFFERTS.includes(m.id) || GAGNES.includes(m.id)) continue;
    const f = famille(m);
    objets.push({ id: `loge-${m.id}`, nom: m.nom, ou: "loges", famille: f, prix: FAMILLES[f].prix, ...(ARRIVAGES.includes(m.id) ? { vendredi: ARRIVAGES.indexOf(m.id) } : {}) });
  }
  if (objets.filter((o) => o.vendredi !== undefined).length !== ARRIVAGES.length) throw new Error("un arrivage n'est pas dans les loges");
  fs.writeFileSync(path.join(import.meta.dirname, "catalogues.json"), JSON.stringify({ familles: FAMILLES, offerts: OFFERTS, objets }).replaceAll('{"id"', '\n{"id"') + "\n");
  const par = {};
  for (const o of objets) ((par[`${o.ou} ${o.famille}`] ??= { n: 0, somme: 0 }).n++, (par[`${o.ou} ${o.famille}`].somme += o.prix));
  console.table(par);
  console.log("total", objets.length, objets.reduce((s, o) => s + o.prix, 0));
  for (const f of Object.keys(FAMILLES)) console.log(f, objets.filter((o) => o.famille === f).map((o) => o.nom).join(", "));
}
