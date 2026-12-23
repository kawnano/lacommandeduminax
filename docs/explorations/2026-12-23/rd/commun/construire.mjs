/**
 * Assemble un prototype en une seule page : `node docs/explorations/2026-12-23/rd/commun/construire.mjs <dossier> [sortie.html]`.
 * Le dossier contient `page.html` (le corps), `page.css`, `page.ts`, et `ressources.json` (les fichiers de public/ à embarquer).
 * Le code du site se prend par `@/…`, comme dans le site. Les adresses /bande/…, /jeux/… et /polices/… sont servies depuis la page.
 */
import { build } from "esbuild";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ici = dirname(fileURLToPath(import.meta.url));
const racine = resolve(ici, "../../../../..");
const nom = process.argv[2];
if (!nom) throw new Error("Quel prototype ?");
const dossier = resolve(ici, "..", nom);
const sortie = resolve(process.argv[3] ?? join("/tmp/rd-dist", `${nom}.html`));

const TYPES = { ".webp": "image/webp", ".png": "image/png", ".woff2": "font/woff2", ".corps": "application/octet-stream", ".json": "application/json", ".svg": "image/svg+xml" };
const lire = (chemin) => readFileSync(join(racine, "public", chemin));
const donnee = (chemin) => `data:${TYPES[extname(chemin)] ?? "application/octet-stream"};base64,${lire(chemin).toString("base64")}`;

const reglage = JSON.parse(readFileSync(join(dossier, "ressources.json"), "utf8"));
const fichiers = [...(reglage.fichiers ?? []), ...(reglage.figurines ?? []).map((f) => `/bande/visages/${f}.corps`), ...(reglage.portraits ?? []).map((f) => `/bande/portraits/${f}-256.webp`)];
const embarques = Object.fromEntries(fichiers.map((f) => [f, donnee(f)]));

// Ses propres images : `"images": ["x.webp"]` dans le dossier, servies à l'adresse /images/x.webp.
for (const f of reglage.images ?? []) embarques[`/images/${f}`] = `data:${TYPES[extname(f)]};base64,${readFileSync(join(dossier, "images", f)).toString("base64")}`;

const { outputFiles } = await build({
  entryPoints: [join(dossier, "page.ts")],
  bundle: true,
  write: false,
  format: "iife",
  target: "es2022",
  charset: "utf8",
  alias: { "@": join(racine, "src") },
  define: { "process.env.NODE_ENV": '"production"' },
  loader: { ".glsl": "text" },
  // Sans carte graphique, le site charge des figurines au visage fixe, qui ne sont pas dans la page : ici, toujours celles qui vivent.
  plugins: [{ name: "visages", setup: (b) => b.onLoad({ filter: /carte-graphique\.ts$/ }, () => ({ contents: "export const logiciel = () => false;", loader: "ts" })) }],
});

const styles = ["src/styles/tokens.css", "src/styles/composants.css"].map((f) => readFileSync(join(racine, f), "utf8")).join("\n") + readFileSync(join(ici, "commun.css"), "utf8") + readFileSync(join(dossier, "page.css"), "utf8");
const css = styles.replace(/url\((["']?)(\/[^)"']+)\1\)/g, (tout, _g, chemin) => {
  try {
    return `url(${donnee(chemin)})`;
  } catch {
    return "none";
  }
});
const corps = readFileSync(join(dossier, "page.html"), "utf8").replace(/(src|href)="(\/(?:bande|jeux|menu|decor)[^"]+)"/g, (tout, a, chemin) => `${a}="${donnee(chemin)}"`);
const fermer = (t) => t.replaceAll("</script", "<\\/script");
const page = `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<title>${reglage.titre}</title>
<meta name="claude:search" content="${reglage.recherche}">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>${css}</style>
</head>
<body>
${corps}
<script>
window.__FICHIERS__=${fermer(JSON.stringify(embarques))};
</script>
<script>${fermer(outputFiles[0].text)}</script>
</body>
</html>`;
mkdirSync(dirname(sortie), { recursive: true });
writeFileSync(sortie, page);
console.log(sortie, (page.length / 1e6).toFixed(2), "Mo");
