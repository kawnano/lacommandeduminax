// Assemble le mode soirée : node docs/explorations/2026-12-23/soiree/construire.mjs [dossier de sortie, sinon /tmp/soiree]
//  - page/    la maquette, une page qui marche seule (elle se publie telle quelle)
//  - serveur/ le serveur local : node serveur/soiree.mjs, puis le grand écran et les téléphones du même Wi-Fi
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ici = dirname(fileURLToPath(import.meta.url));
const racine = join(ici, "../../../..");
const sortie = process.argv[2] ?? "/tmp/soiree";
const page = join(sortie, "page");
const serveur = join(sortie, "serveur");
for (const d of [page, serveur]) {
  rmSync(d, { recursive: true, force: true });
  mkdirSync(d, { recursive: true });
}
const assembler = (entree, fichier, ...plus) =>
  execFileSync(
    join(racine, "node_modules/.bin/esbuild"),
    [join(ici, "src", entree), "--bundle", "--minify", "--target=es2022", `--outfile=${fichier}`, `--alias:@=${join(racine, "src")}`, `--alias:server-only=${join(racine, "node_modules/server-only/empty.js")}`, '--define:process.env.NODE_ENV="production"', '--define:process.env.BANDE_VERSION=""', "--jsx=automatic", "--loader:.css=empty", ...plus],
    { stdio: ["ignore", "ignore", "inherit"] },
  );
const lire = (...c) => readFileSync(join(racine, ...c), "utf8");
const base64 = (f) => readFileSync(f).toString("base64");
const ids = ["nain", "gobelin", "chat", "parrain", "randonneur", "coureur", "gorille", "ours", "durag"];

// Les images et les modèles dont la soirée a besoin, et rien d'autre.
const images = [
  ...ids.flatMap((i) => [`bande/portraits/${i}-128.webp`, `bande/portraits/${i}-256.webp`, `bande/portraits/${i}-512.webp`, `bande/entiere/${i}.webp`]),
  "bande/portraits/fee-256.webp",
  "bande/portraits/controleur-512.webp",
  "bande/entiere/fee.webp",
  "jeux/affiches/balance-moyen.webp",
  "jeux/affiches/poids-moyen.webp",
];
// Le visage fixe (bande/corps) sert aux lutteurs quand il n'y a pas de carte graphique.
const modeles = [...[...ids, "fee", "controleur"].map((i) => `bande/visages/${i}.corps`), ...ids.map((i) => `bande/corps/${i}.corps`)];
const polices = ["bowlby-one.woff2", "geologica-400.woff2", "geologica-600.woff2"];
const style = (base) => (lire("src/styles/tokens.css") + readFileSync(join(ici, "src/base.css"), "utf8") + readFileSync(join(ici, "src/styles.css"), "utf8")).replace(/url\(\/polices\/([\w-]+\.woff2)\)/g, (_, n) => base(n));
const propres = join(ici, "fichiers");

// --- La maquette : images, modèles et polices recopiés dans des fichiers à côté de la page (rien n'est demandé ailleurs) ---
assembler("demo.tsx", join(page, "soiree.js"));
const enTexte = (f) => `data:image/webp;base64,${base64(f)}`;
const siennes = ["affiches", "tetes", "dessins"].flatMap((d) => readdirSync(join(propres, d)).map((f) => `${d}/${f}`));
writeFileSync(
  join(page, "images.js"),
  `window.GS_IMAGES=${JSON.stringify(Object.fromEntries([...images.map((f) => [`/${f}`, enTexte(join(racine, "public", f))]), ...siennes.map((f) => [`/soiree/${f}`, enTexte(join(propres, f))])]))};`,
);
// Le plateau en images, à part : la page ne le demande que sans carte graphique.
writeFileSync(join(page, "plat.js"), `Object.assign(window.GS_IMAGES,${JSON.stringify(Object.fromEntries(readdirSync(join(propres, "plat")).filter((f) => f.endsWith(".webp")).map((f) => [`/soiree/plat/${f}`, enTexte(join(propres, "plat", f))])))});`);
writeFileSync(join(page, "soiree.css"), style((n) => `url(data:font/woff2;base64,${base64(join(racine, "public/polices", n))})`) + readFileSync(join(ici, "src/demo.css"), "utf8"));
writeFileSync(
  join(page, "donnees.js"),
  `(()=>{const d=${JSON.stringify(Object.fromEntries(modeles.map((f) => [`/${f}`, base64(join(racine, "public", f))])))};const f=window.fetch.bind(window);window.fetch=(u,o)=>{const c=typeof u==="string"?d[u.split("?")[0]]:null;if(!c)return f(u,o);const b=atob(c),t=new Uint8Array(b.length);for(let i=0;i<b.length;i++)t[i]=b.charCodeAt(i);return Promise.resolve(new Response(t))}})();`,
);
cpSync(join(ici, "src/demo.html"), join(page, "index.html"));

// --- Le serveur local ---
if (existsSync(join(ici, "src/serveur.ts"))) {
  const pub = join(serveur, "public");
  assembler("serveur.ts", join(serveur, "soiree.mjs"), "--platform=node", "--format=esm");
  assembler("tele.tsx", join(pub, "tele.js"));
  assembler("telephone.tsx", join(pub, "telephone.js"));
  for (const f of [...images, ...modeles]) cpSync(join(racine, "public", f), join(pub, f));
  for (const n of polices) cpSync(join(racine, "public/polices", n), join(pub, "polices", n));
  if (existsSync(propres)) cpSync(propres, join(pub, "soiree"), { recursive: true });
  writeFileSync(join(pub, "soiree.css"), style((n) => `url(/polices/${n})`));
}
console.log(sortie);
