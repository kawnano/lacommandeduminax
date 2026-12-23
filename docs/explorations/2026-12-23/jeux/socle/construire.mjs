/**
 * Construit un prototype : node docs/explorations/2026-12-23/jeux/socle/construire.mjs <jeu> [dossier de sortie]
 * Rend un dossier qui s'ouvre tel quel (python3 -m http.server) : la page, son code, les styles et les figurines du site.
 */
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const ici = dirname(fileURLToPath(import.meta.url));
const racine = resolve(ici, "../../../../..");
const jeu = process.argv[2];
const sortie = resolve(process.argv[3] ?? `/tmp/explo/${jeu}`);
const dossier = join(ici, "..", jeu);
const reglages = JSON.parse(readFileSync(join(dossier, "prototype.json"), "utf8"));

rmSync(sortie, { recursive: true, force: true });
mkdirSync(join(sortie, "modeles/tetes"), { recursive: true });
mkdirSync(join(sortie, "polices"), { recursive: true });
mkdirSync(join(sortie, "portraits"), { recursive: true });
await build({
  entryPoints: [join(dossier, "jeu.ts")],
  bundle: true,
  format: "iife",
  target: "es2022",
  charset: "utf8",
  legalComments: "inline",
  outfile: join(sortie, "jeu.js"),
  alias: { "@": join(racine, "src") },
  logLevel: "warning",
});
const site = join(racine, "src/styles");
const css = [join(site, "tokens.css"), join(site, "composants.css"), join(ici, "base.css"), join(dossier, "jeu.css")].map((f) => readFileSync(f, "utf8")).join("\n");
const polices = new Set();
writeFileSync(
  join(sortie, "jeu.css"),
  css.replace(/url\(["']?\/polices\/([^"')]+)["']?\)/g, (_, p) => {
    polices.add(p);
    return `url(polices/${p.replaceAll("/", "-")})`;
  }),
);
for (const p of polices) cpSync(join(racine, "public/polices", p), join(sortie, "polices", p.replaceAll("/", "-")));
const enTexte = (de, vers) => writeFileSync(join(sortie, `modeles/${vers}.json`), JSON.stringify(readFileSync(join(racine, "public/bande/visages", `${de}.corps`)).toString("base64")));
for (const id of reglages.figurines ?? []) enTexte(id, id);
for (const id of reglages.tetes ?? []) enTexte(`tetes/${id}`, `tetes/${id}`);
for (const id of reglages.portraits ?? reglages.figurines ?? []) cpSync(join(racine, `public/bande/portraits/${id}-256.webp`), join(sortie, `portraits/${id}.webp`));
if (existsSync(join(dossier, "images"))) cpSync(join(dossier, "images"), join(sortie, "images"), { recursive: true });
writeFileSync(join(sortie, "index.html"), readFileSync(join(dossier, "index.html"), "utf8"));
console.log(`${jeu} → ${sortie}`);
