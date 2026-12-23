// Une tête seule (public/bande/visages/tetes) pour l'atelier des affiches : node tete.mjs <id> <expression> <regardX> <regardY> <sortie.bin>
// L'outil de l'atelier ne connaît que les figurines entières : on le relit en lui donnant l'autre dossier.
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const atelier = path.join(import.meta.dirname, "../../../../../design/affiches-jeux/atelier");
const code = readFileSync(path.join(atelier, "figurine.mjs"), "utf8").replaceAll("import.meta.dirname", JSON.stringify(atelier)).replace("public/bande/visages/${id}", "public/bande/visages/tetes/${id}");
const copie = path.join(import.meta.dirname, `.tete-${process.pid}.mjs`);
writeFileSync(copie, code);
try {
  await import(copie);
} finally {
  rmSync(copie);
}
