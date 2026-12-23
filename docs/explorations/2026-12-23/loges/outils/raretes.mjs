// Les objets du Bazar (équipe Bazar, FORMAT.md) : où sont leurs modèles, et la copie de leurs fiches utiles ici. node outils/raretes.mjs
import fs from "node:fs";
import path from "node:path";
import { ICI } from "./empaqueter.mjs";

/** Le dossier du Bazar : à côté quand les deux branches sont réunies, sinon le dossier commun du projet. */
export const BAZAR = [process.env.BAZAR, path.join(ICI, "../bazar"), "/mnt/project-files/explorations-2026-12-23/bazar"].find((d) => d && fs.existsSync(path.join(d, "modeles")));
const FICHES = path.join(ICI, "src/raretes.json");
export const modeles = () => JSON.parse(fs.readFileSync(FICHES, "utf8")).map((f) => f.id);

if (import.meta.filename === process.argv[1]) {
  const lire = (f) => JSON.parse(fs.readFileSync(path.join(BAZAR, "catalogue", f), "utf8"));
  const meubles = lire("meubles.json").filter((o) => o.rayon === "meuble" && !["trone-gobelin"].includes(o.id)); // le trône est déjà dans la loge
  const garde = ({ id, nom, titre, stade, taille, sol, pieces, anims }) => ({ id, nom, titre, stade, taille, sol, pieces, anims });
  const lignes = [...meubles, ...lire("compagnons.json")].map((o) => `  ${JSON.stringify(garde(o))}`);
  fs.writeFileSync(FICHES, `[\n${lignes.join(",\n")}\n]\n`);
  console.log(`${lignes.length} fiches`);
}
