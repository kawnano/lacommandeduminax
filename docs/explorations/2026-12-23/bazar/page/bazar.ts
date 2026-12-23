/**
 * La page d'essai du Bazar : l'étal, la figurine sur son socle, les achats pour de faux. Rien n'est enregistré, rien ne part sur le réseau
 * en dehors des modèles. Le moteur est dans ../moteur ; ici, seulement l'interface.
 */
import type { NomExpression } from "@/lib/expressions";
import { SURNOMS } from "@/lib/bande";
import accessoires from "../catalogue/accessoires.json";
import collections from "../catalogue/collections.json";
import compagnons from "../catalogue/compagnons.json";
import meubles from "../catalogue/meubles.json";
import { AURAS, DECORS, ENTREES, MINES, POSES, VICTOIRES, type Fait, type Geste } from "../moteur/gestes";
import type { Fiche } from "../moteur/mouvement";
import { creerPlateau, type Endroit, type Tenue } from "../moteur/plateau";

type Genre = Endroit | "decor" | "aura" | "pose" | "mine" | "victoire" | "entree";
type Article = { id: string; nom: string; genre: Genre; teinte: string; obtention: string; prix?: number; comment?: string; exemple?: number[]; collection?: string; fiche?: Fiche; fait?: Fait; mine?: NomExpression; fond?: [string, string]; image?: string };

const $ = <T extends Element = HTMLElement>(s: string, d: ParentNode = document) => d.querySelector<T>(s)!;
/** Un élément : `el("b.classe", { attributs }, enfants…)`. */
function el(quoi: string, attributs: Record<string, unknown> = {}, ...dans: (Node | string | null | false | undefined)[]) {
  const [nom, ...classes] = quoi.split("."), e = document.createElement(nom || "div");
  if (classes.length) e.className = classes.join(" ");
  for (const [c, v] of Object.entries(attributs)) if (v !== undefined && v !== false && v !== null) { if (c === "onclick") e.addEventListener("click", v as EventListener); else e.setAttribute(c, v === true ? "" : String(v)); }
  e.append(...dans.filter((x): x is Node | string => !!x));
  return e;
}
const TRACES = { croix: "M6 6l12 12M18 6 6 18", de: "M5 5h14v14H5ZM9 9h.01M15 9h.01M12 12h.01M9 15h.01M15 15h.01", coche: "M5 12.5 10 17.5 19 7", cadenas: "M6 11h12v9H6ZM8.500 11V8a3.500 3.500 0 0 1 7 0v3", droite: "M9.500 5l7 7-7 7", rejouer: "M19 12a7 7 0 1 1-2.200-5.100M19.500 3.500v4.500H15", horloge: "M12 3.500a8.500 8.500 0 1 0 .01 0ZM12 7.500V12l3 2" };
function icone(nom: keyof typeof TRACES) {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), p = document.createElementNS("http://www.w3.org/2000/svg", "path");
  s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("class", "ic"); s.setAttribute("aria-hidden", "true"); p.setAttribute("d", TRACES[nom]); s.append(p);
  return s;
}
const minax = (n: number) => el("span.minax", {}, el("span.piece", { "aria-hidden": "true" }, "M"), el("span", {}, n.toLocaleString("fr-FR")));

/* ----- Ce qui est en rayon ----- */
const fiches = new Map(([...compagnons, ...accessoires, ...meubles] as unknown as Fiche[]).map((f) => [f.id, f]));
const GENRES: Record<string, Genre> = { lunettes: "yeux", chapeau: "crane", cou: "cou", dos: "dos", compagnon: "compagnon", socle: "socle", meuble: "meuble" };
const articles = new Map<string, Article>();
for (const f of fiches.values()) if (f.rayon !== "effet") {
  const { id, teinte, obtention, prix, comment, collection } = f;
  articles.set(id, { id, nom: f.titre ?? f.nom, genre: GENRES[f.repere === "cou" || f.repere === "dos" ? f.repere : f.rayon], teinte, obtention, prix, comment, collection, exemple: (f as { exemple?: number[] }).exemple, fiche: f, image: `vignettes/${id}.webp` });
}
const faits = (genre: Genre, l: Fait[]) => l.forEach((f) => articles.set(f.id, { ...f, genre, fait: f }));
faits("pose", POSES); faits("victoire", VICTOIRES); faits("entree", ENTREES);
for (const m of MINES) articles.set(m.id, { ...m, genre: "mine", mine: m.humeur });
for (const a of AURAS) articles.set(a.id, { ...a, genre: "aura", image: `vignettes/${a.fx.at(-1)}.webp` });
for (const d of DECORS) articles.set(d.id, { ...d, genre: "decor", teinte: d.fond[1], image: `vignettes/${d.fx}.webp` });

const tous = [...articles.values()], de = (...g: Genre[]) => tous.filter((a) => g.includes(a.genre));
const RAYONS: { id: string; nom: string; sections: [string, Article[]][] }[] = [
  { id: "compagnons", nom: "Compagnons", sections: [["Ils grandissent avec toi", de("compagnon").filter((a) => a.fiche!.stade === 1 && fiches.has(`${a.fiche!.lignee}-2`))], ["Ils se méritent", de("compagnon").filter((a) => !fiches.has(`${a.fiche!.lignee}-2`))]] },
  { id: "porter", nom: "À porter", sections: [["Chapeaux", de("crane")], ["Lunettes", de("yeux")], ["Cou et dos", de("cou", "dos")]] },
  { id: "gestes", nom: "Gestes", sections: [["Victoires", de("victoire")], ["Entrées en scène", de("entree")], ["Poses", de("pose")], ["Mines", de("mine")]] },
  { id: "decor", nom: "Décor", sections: [["Socles", de("socle")], ["Fonds de profil", de("decor")], ["Auras", de("aura")], ["Meubles de loge", de("meuble")]] },
  { id: "collections", nom: "Collections", sections: [] },
];
const FIGURINES = ["gobelin", "nain", "chat", "parrain", "randonneur", "coureur", "gorille", "ours", "durag", "fee", "base"];
const surnom = (id: string) => SURNOMS[id] ?? "La figurine de base";

/* ----- La partie : tout est fictif, et repart de zéro à chaque visite ----- */
let bourse = 640, qui = "gobelin", rayon = "compagnons", choisi: Article | null = null, chargement = 0;
const aMoi = new Set(["dragon-1", "lunettes-coeur", "collier-fleurs", "cactus-1", "juke-box", "haut-de-forme", "lunettes-pixel", "bob", "socle-or", "coupe", "trone-gobelin", ...tous.filter((a) => a.prix === 0).map((a) => a.id)]);
const trouves = new Set<string>(), SECRETS = ["aureole", "oeuf-au-plat", "genie"];
let tenue: Tenue = { compagnon: "dragon-1" }, entree: Fait = ENTREES[0];
const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;

const secret = (a: Article) => a.obtention === "secret" && !trouves.has(a.id);
const dispo = (a: Article) => a.prix !== undefined && (a.obtention === "bazar" || a.id === "bonnet-pompon" || a.id === "cheminee-noel");
const clef = (g: Genre) => g as keyof Tenue;
const porte = (a: Article) => (a.genre === "mine" ? (tenue.mine ?? "neutre") === a.mine : a.genre === "pose" ? (tenue.pose ?? "pose-naturel") === a.id : a.genre === "entree" ? entree.id === a.id : a.genre === "victoire" ? choisi?.id === a.id : a.genre === "compagnon" ? fiches.get(tenue.compagnon ?? "")?.lignee === a.fiche!.lignee : tenue[clef(a.genre)] === a.id);

/* ----- La scène ----- */
const toile = $<HTMLCanvasElement>("#toile"), scene = $("#scene"), rond = $("#rond");
const plateau = creerPlateau(toile, {
  fiches, calme, modele: (id) => `modeles/${id}.bin`, figurine: (id) => `figurines/${id}.bin`,
  socle: (x, y, l, h) => { rond.style.cssText = `left:${x * 100}%;top:${y * 100}%;width:${l * 100}%;height:${h * 100}%`; },
});
let finesse = Math.min(2, devicePixelRatio || 1), lent = 0;
function mesurer() { plateau?.tailler(Math.max(2, Math.round(toile.clientWidth * finesse)), Math.max(2, Math.round(toile.clientHeight * finesse))); }
new ResizeObserver(mesurer).observe(toile);

let avant = 0, boucle = 0, visible = true;
function image(ms: number) {
  boucle = 0;
  if (!visible || document.hidden) return;
  const dt = avant ? Math.min(400, ms - avant) : 16;
  avant = ms;
  // Un appareil qui peine dessine moins fin, plutôt que de saccader.
  if (!figee) { lent = dt > 30 ? lent + 1 : Math.max(0, lent - 2); if (lent > 40 && finesse > 1) { finesse = Math.max(1, finesse - 0.5); lent = 0; mesurer(); } }
  photo();
  plateau?.dessiner(ms, dt);
  surveiller(ms);
  if (!figee) relancer();
}
let figee = false;
const relancer = () => { if (!boucle && !figee) boucle = requestAnimationFrame(image); };
new IntersectionObserver(([e]) => { visible = e.isIntersecting; avant = 0; if (visible) relancer(); }).observe(scene);
document.addEventListener("visibilitychange", () => { avant = 0; if (immobile !== Infinity) immobile = performance.now(); relancer(); });

/* Les cartes des gestes : ta figurine, dans la pose. Une photo par image, seulement celles que l'on voit. */
const INSTANT: Record<string, [number, number]> = { "vic-salto": [0.235, 0.6], "vic-toupie": [0.86, 1], "vic-sumo": [0.2, 0.5], "vic-fusee": [0.36, 0.5], "vic-glisse": [0.3, 0.17], "vic-geant": [0.6, 1], "vic-pluie": [0.5, 0.2], "vic-coeur": [0.3, 0.6], "ent-pouf": [0.8, 0.5], "ent-chute": [0.24, 0.42], "ent-tornade": [0.62, 1], "ent-eclair": [0.3, 0.3], "ent-teleport": [0.52, 1], "ent-ressort": [0.3, 0.5], "ent-jackpot": [0.7, 1], "pose-danse": [0, 0.35], "pose-sieste": [0, 1], "pose-equilibre": [0, 0.4] };
const gestuel = (a: Article) => !!a.fait || !!a.mine;
let vues = new Map<string, { carte: HTMLCanvasElement; vue: boolean; faite: string }>();
const oeil = new IntersectionObserver((l) => l.forEach((e) => { const v = vues.get((e.target as HTMLElement).dataset.id!); if (v) v.vue = e.isIntersecting; }), { rootMargin: "80px" });
const allure = () => [plateau?.qui, tenue.yeux, tenue.crane, tenue.cou, tenue.dos].join();
function photo() {
  if (chargement || !plateau?.qui) return;
  const cle = allure();
  for (const [id, v] of vues) if (v.vue && v.faite !== cle) {
    const a = articles.get(id)!, [u, t] = INSTANT[id] ?? [0.5, 0.5];
    if (plateau.photographier(v.carte, a.fait ? (g: Geste) => a.fait!.faire(g, u, t) : null, a.mine ?? null, id, !!a.mine)) { v.faite = cle; v.carte.dataset.pret = ""; }
    return;
  }
}

async function habiller(voulu: Tenue, figurine = qui, fait?: Fait) {
  const autre = figurine !== qui || !plateau?.qui;
  qui = figurine; tenue = voulu;
  scene.style.setProperty("--fond-1", DECORS.find((d) => d.id === tenue.decor)?.fond[0] ?? "");
  scene.style.setProperty("--fond-2", DECORS.find((d) => d.id === tenue.decor)?.fond[1] ?? "");
  scene.toggleAttribute("data-decor", !!tenue.decor);
  scene.toggleAttribute("data-socle", !!tenue.socle);
  chargement++;
  const attente = setTimeout(() => scene.setAttribute("data-charge", ""), 250);
  peindre();
  try { await plateau?.mettre(qui, tenue, fait ?? (autre ? entree : undefined)); scene.removeAttribute("data-panne"); }
  catch { scene.setAttribute("data-panne", ""); }
  chargement--;
  clearTimeout(attente);
  if (!chargement) scene.removeAttribute("data-charge");
  relancer();
}

function essayer(a: Article) {
  plateau?.reveiller();
  if (secret(a)) { choisi = a; peindre(); return; }
  const deja = porte(a) && choisi?.id === a.id;
  choisi = a;
  if (a.genre === "victoire") { plateau?.jouer(a.fait!); peindre(); return; }
  if (a.genre === "entree") { entree = a.fait!; plateau?.jouer(a.fait!); peindre(); return; }
  const t: Tenue = { ...tenue };
  if (a.genre === "mine") t.mine = deja || a.mine === "neutre" ? undefined : a.mine;
  else if (a.genre === "pose") t.pose = deja || a.id === "pose-naturel" ? undefined : a.id;
  else if (deja) { delete t[clef(a.genre)]; choisi = null; }
  else (t as Record<string, string>)[a.genre] = a.id;
  if (a.genre === "crane" && !deja && a.id === "toque" && tenue.crane === "casserole") trouver("oeuf-au-plat");
  const dos = a.genre === "dos" && !deja;
  if (!dos && calme) plateau?.face();
  void habiller(t).then(() => { if (dos && tenue.dos === a.id) plateau?.montrerDos(); });
}
function voirStade(id: string) { choisi = articles.get(id)!; void habiller({ ...tenue, compagnon: id }); }

function acheter(a: Article) {
  if (!dispo(a) || bourse < a.prix! || aMoi.has(a.id)) return;
  bourse -= a.prix!;
  aMoi.add(a.id);
  plateau?.pluie("fx-piece", 14);
  if (!plateau?.occupe && a.genre !== "victoire") plateau?.jouer(CONTENT);
  completer(a);
  peindre();
}
/** Un petit saut de joie, quand on vient de gagner quelque chose. */
const CONTENT: Fait = { id: "joie", nom: "", obtention: "", teinte: "", duree: 0.9, signe: "", faire: (g, u) => { g.y = 0.35 * 4 * u * (1 - u); g.ecrase = 0.1 * Math.sin(u * Math.PI * 2); g.bD = g.bG = 60 * Math.sin(Math.PI * u); g.humeur = "victoire"; } };
const complete = (c: (typeof collections)[number]) => c.objets.every((o) => aMoi.has(o));
let fetee = "";
function completer(a: Article) {
  const c = collections.find((x) => x.id === a.collection);
  if (!c || !complete(c)) return;
  fetee = c.id;
  bourse += 100;
  setTimeout(() => plateau?.pluie("fx-confetti", 40), 500);
  annoncer(`${c.nom} : collection complète`, 100);
}
function annoncer(texte: string, gain?: number) {
  const m = $("#mot");
  m.replaceChildren(el("b", {}, texte), gain ? minax(gain) : "");
  m.hidden = true; void m.offsetWidth; m.hidden = false;
  clearTimeout(motFin); motFin = window.setTimeout(() => (m.hidden = true), 4200);
}
let motFin = 0;

/* ----- Les secrets : ils se trouvent en jouant avec sa figurine ----- */
let immobile = performance.now(), tours = 0;
function trouver(id: string) {
  if (trouves.has(id)) return;
  trouves.add(id); aMoi.add(id);
  const a = articles.get(id)!;
  setTimeout(() => { choisi = a; annoncer(`Secret trouvé : ${a.nom}`); plateau?.pluie("fx-etoile", 18); const avant = tenue.crane;
    void habiller({ ...tenue, [a.genre]: id }).then(() => plateau?.jouer(CONTENT));
    // L'auréole vient toute seule : elle ne fait que passer, et rend sa place au chapeau (ou à la couronne).
    if (id === "aureole") setTimeout(() => { if (tenue.crane === id) { if (choisi === a) choisi = null; void habiller({ ...tenue, crane: avant }); } }, 6000); }, id === "oeuf-au-plat" ? 900 : 0);
  if (SECRETS.every((s) => trouves.has(s))) setTimeout(() => trouver("armoire-secrete"), 4500);
}
function surveiller(ms: number) { if (ms - immobile > 10000 && !figee && plateau?.qui && !chargement) { immobile = Infinity; trouver("aureole"); } }
for (const e of ["pointerdown", "keydown", "wheel", "scroll"]) addEventListener(e, () => { if (immobile !== Infinity) immobile = performance.now(); }, { passive: true, capture: true });

/* ----- Le doigt sur la scène ----- */
let doigt: { x: number; y: number; t: number; v: number; bouge: boolean } | null = null;
toile.addEventListener("pointerdown", (e) => { doigt = { x: e.clientX, y: e.clientY, t: e.timeStamp, v: 0, bouge: false }; toile.setPointerCapture(e.pointerId); });
toile.addEventListener("pointermove", (e) => {
  if (!doigt) return;
  const dx = e.clientX - doigt.x;
  if (!doigt.bouge && Math.abs(dx) < 5) return;
  doigt.bouge = true;
  const da = (dx / toile.clientWidth) * 5.2, dt = Math.max(1, e.timeStamp - doigt.t);
  doigt.v = doigt.v * 0.6 + (da / dt) * 0.4; doigt.x = e.clientX; doigt.t = e.timeStamp;
  tours = Math.sign(da) === Math.sign(tours) || !tours ? tours + da : da;
  if (Math.abs(tours) > Math.PI * 6) trouver("genie");
  plateau?.tourner(da);
});
const lever = (e: PointerEvent) => {
  if (!doigt) return;
  const d = doigt;
  doigt = null;
  plateau?.lacher(d.bouge && e.timeStamp - d.t < 60 ? d.v : 0);
  if (d.bouge || e.type === "pointercancel") return;
  const b = toile.getBoundingClientRect(), quoi = plateau?.toucher((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height);
  if (quoi === "compagnon") plateau?.amuser("special");
  else if (quoi === "meuble") plateau?.feter();
  else if (quoi === "figurine" && !plateau?.occupe) plateau?.jouer(choisi?.genre === "victoire" || choisi?.genre === "entree" ? choisi.fait! : CONTENT);
};
toile.addEventListener("pointerup", lever); toile.addEventListener("pointercancel", lever);
setInterval(() => { if (!doigt) tours *= 0.5; }, 1500);
toile.addEventListener("keydown", (e) => {
  const s = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
  if (s) { e.preventDefault(); plateau?.tourner(s * 0.25); plateau?.lacher(0); }
  else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); plateau?.amuser("special"); plateau?.jouer(CONTENT); }
});

/* ----- L'interface ----- */
const tetes = $("#tetes");
for (const id of FIGURINES) tetes.append(el("button", { type: "button", "aria-label": surnom(id), title: surnom(id), "data-id": id, onclick: (e: Event) => { (e.currentTarget as HTMLElement).scrollIntoView({ block: "nearest", inline: "center", behavior: calme ? "auto" : "smooth" }); choisi = null; void habiller(tenue, id); } }, el("img", { src: `tetes/${id}.webp`, alt: "", width: 48, height: 48, draggable: "false" })));

$("#hasard").append(icone("de"));
$("#hasard").addEventListener("click", () => {
  const un = (g: Genre, chance: number) => { const l = de(g).filter((a) => !secret(a) && a.prix !== 0 && a.id !== (tenue as Record<string, string>)[g]); return Math.random() < chance ? l[Math.floor(Math.random() * l.length)]?.id : undefined; };
  const t: Tenue = { yeux: un("yeux", 0.75), crane: un("crane", 0.85), compagnon: un("compagnon", 1), socle: un("socle", 0.6), decor: un("decor", 0.65), aura: un("aura", 0.2), pose: Math.random() < 0.35 ? POSES[1 + Math.floor(Math.random() * 7)].id : undefined };
  t[Math.random() < 0.5 ? "dos" : "cou"] = un(Math.random() < 0.5 ? "dos" : "cou", 0) ?? undefined;
  const col = de("cou", "dos")[Math.floor(Math.random() * de("cou", "dos").length)];
  (t as Record<string, string>)[col.genre] = col.id;
  choisi = null;
  const l = VICTOIRES.filter((v) => v.duree < 2.3);
  void habiller(t).then(() => plateau?.jouer(l[Math.floor(Math.random() * l.length)]));
});
$("#rien").append(icone("croix"));
$("#rien").addEventListener("click", () => { choisi = null; plateau?.face(); void habiller({}); });

const pastilles = $("#rayons");
for (const r of RAYONS) pastilles.append(el("button", { type: "button", "data-id": r.id, onclick: () => { rayon = r.id; etaler(); peindre(); const e = $("#etal"); if (matchMedia("(min-width: 60rem)").matches) scrollTo({ top: 0 }); else e.scrollTop = 0; $(`[data-id=${r.id}]`, pastilles).scrollIntoView({ block: "nearest", inline: "center" }); } }, r.nom));

const cartes = new Map<string, HTMLElement>();
function etaler() {
  const etal = $("#etal");
  cartes.clear(); vues = new Map(); oeil.disconnect();
  if (rayon === "collections") { etal.replaceChildren(el("div.albums", {}, ...collections.map(album))); return; }
  etal.replaceChildren(...RAYONS.find((r) => r.id === rayon)!.sections.map(([nom, l]) => el("section", {}, el("h2", {}, nom), el("ul", {}, ...l.map((a) => el("li", {}, carte(a)))))));
}
function carte(a: Article) {
  const fond = a.fond ? `radial-gradient(circle at 50% 40%, ${a.fond[0]}, ${a.fond[1]})` : null;
  const im = el("span.carte-objet-image", { style: fond ? `background:${fond}` : `--teinte:${a.teinte}` });
  if (gestuel(a)) {
    const c = el("canvas", { width: 300, height: 250, "data-id": a.id }) as HTMLCanvasElement;
    vues.set(a.id, { carte: c, vue: false, faite: "" });
    oeil.observe(c);
    im.append(c);
  } else im.append(el("img", { src: a.image, alt: "", loading: "lazy", draggable: "false" }));
  const c = el("button.carte-objet", { type: "button", "data-id": a.id, "data-genre": a.genre, onclick: () => essayer(a) }, im, el("b", {}), el("small", {}));
  cartes.set(a.id, c);
  return c;
}
/** Où en est un article, en deux mots, sur sa carte. */
function etatCarte(a: Article): (Node | string)[] {
  const lignee = a.genre === "compagnon" ? a.fiche!.lignee : null;
  if (secret(a)) return ["Secret"];
  if (aMoi.has(a.id)) {
    if (lignee && fiches.has(`${lignee}-2`)) return [el("span.stades", { "aria-label": "Trois âges" }, ...[1, 2, 3].map((s) => el("i", { "data-ok": aMoi.has(`${lignee}-${s}`) })))];
    return [icone("coche"), a.prix === 0 ? "Offert" : "À toi"];
  }
  if (dispo(a)) return [minax(a.prix!)];
  if (a.obtention === "saison") return [icone("horloge"), "Saison"];
  return [icone("cadenas"), "Exploit"];
}
function album(c: (typeof collections)[number]) {
  const objets = c.objets.map((id) => articles.get(id)!);
  const enfile = () => {
    const t: Tenue = {};
    for (const a of objets) if (!secret(a) && !gestuel(a)) (t as Record<string, string>)[a.genre] = a.id;
    choisi = null;
    const f = objets.find((a) => a.fait && a.genre === "victoire")?.fait ?? objets.find((a) => a.genre === "entree")?.fait;
    void habiller(t).then(() => { if (f) plateau?.jouer(f); });
  };
  return el("article.album", { style: `--teinte:${c.teinte}`, "data-id": c.id },
    el("header", {}, el("h2", {}, c.nom), el("span.album-compte")),
    el("div.album-objets", {}, ...objets.map((a) => el("button", { type: "button", "data-objet": a.id, onclick: () => essayer(a) }, gestuel(a) ? el("img", { src: `vignettes/${a.fait!.jets?.[0]?.fx ?? "fx-etoile"}.webp`, alt: "", draggable: "false" }) : el("img", { src: a.image, alt: "", loading: "lazy", draggable: "false" })))),
    el("footer", {}, el("button.bouton.second.petit", { type: "button", onclick: enfile }, "Tout essayer"), el("span.tampon", {}, "Complète"), el("span.album-gain", {}, "Complète :", minax(100))));
}

function peindre() {
  $("#solde").replaceChildren(minax(bourse));
  for (const b of tetes.children) b.setAttribute("aria-pressed", String((b as HTMLElement).dataset.id === qui));
  for (const b of pastilles.children) b.setAttribute("aria-pressed", String((b as HTMLElement).dataset.id === rayon));
  for (const [id, c] of cartes) {
    const a = articles.get(id)!, s = secret(a);
    c.setAttribute("aria-pressed", String(!s && porte(a)));
    c.toggleAttribute("data-secret", s);
    $("b", c).textContent = s ? "???" : a.genre === "compagnon" ? a.fiche!.nom : a.nom;
    $("small", c).replaceChildren(...etatCarte(a));
  }
  for (const c of collections) {
    const e = document.querySelector<HTMLElement>(`.album[data-id=${c.id}]`);
    if (!e) continue;
    const n = c.objets.filter((o) => aMoi.has(o)).length;
    $(".album-compte", e).textContent = `${n} / ${c.objets.length}`;
    e.toggleAttribute("data-complete", complete(c));
    e.toggleAttribute("data-fete", fetee === c.id);
    for (const b of e.querySelectorAll<HTMLElement>("[data-objet]")) {
      const a = articles.get(b.dataset.objet!)!;
      b.toggleAttribute("data-moi", aMoi.has(a.id)); b.toggleAttribute("data-secret", secret(a)); b.setAttribute("aria-pressed", String(!secret(a) && porte(a) && a.genre !== "victoire"));
      b.setAttribute("aria-label", secret(a) ? "Objet secret" : a.nom); b.title = secret(a) ? "???" : a.nom;
    }
  }
  for (const [id, b] of [["rien", Object.values(tenue).some(Boolean)]] as const) $<HTMLButtonElement>(`#${id}`).disabled = !b;
  fiche();
}

/** Sous la figurine : ce que l'on regarde, et une seule chose à faire. */
function fiche() {
  const f = $("#fiche"), a = choisi;
  f.removeAttribute("data-ages"); f.removeAttribute("data-achat");
  if (!a) {
    const ami = tenue.compagnon ? articles.get(tenue.compagnon) : null;
    f.replaceChildren(el("div", {}, el("h2", {}, surnom(qui)), el("p", {}, ami ? `Avec ${ami.fiche!.nom.replace(/^L/, "l")}. Touche-le.` : "Touche un objet pour l'essayer.")));
    return;
  }
  if (secret(a)) { f.replaceChildren(el("div", {}, el("h2", {}, "???"), el("p", {}, a.comment!))); return; }
  const lignee = a.genre === "compagnon" ? [1, 2, 3].map((s) => fiches.get(`${a.fiche!.lignee}-${s}`)).filter((x): x is Fiche => !!x) : [];
  if (lignee.length === 3) {
    const base = articles.get(lignee[0].id)!, s = a.fiche!.stade!;
    const sous = s === 1 ? (aMoi.has(base.id) ? "3 jours ensemble, encore 4" : null) : `Après ${a.comment!}`;
    f.replaceChildren(
      el("div", {}, el("h2", {}, a.nom), el("p", {}, sous ?? "Il grandit avec toi.")),
      el("div.ages", { role: "group", "aria-label": "Ses trois âges" }, ...lignee.map((x) => el("button", { type: "button", "aria-pressed": String(x.id === a.id), "aria-label": x.titre, title: x.titre, onclick: () => voirStade(x.id) }, el("img", { src: `vignettes/${x.id}.webp`, alt: "", draggable: "false" })))),
      ...(aMoi.has(base.id) ? [] : [achat(base)]),
    );
    f.toggleAttribute("data-ages", true);
    f.toggleAttribute("data-achat", !aMoi.has(base.id));
    return;
  }
  const moi = aMoi.has(a.id), rejoue = a.genre === "victoire" || a.genre === "entree";
  const quoi = moi ? (a.prix === 0 ? "Offert à tout le monde." : a.comment && a.obtention !== "bazar" ? a.comment : "À toi.") : dispo(a) ? (collections.find((c) => c.id === a.collection)?.nom ?? "") : a.comment!;
  const texte = el("div", {}, el("h2", {}, a.nom), el("p", {}, quoi));
  if (!moi && !dispo(a) && a.exemple) texte.append(el("span.jauge-ligne", {}, el("span.jauge", {}, el("i", { style: `width:${(100 * a.exemple[0]) / a.exemple[1]}%` })), el("b", {}, `${a.exemple[0]} / ${a.exemple[1]}`)));
  f.replaceChildren(texte);
  if (dispo(a) && !moi) f.append(achat(a));
  else if (rejoue) f.append(el("button.bouton.second", { type: "button", onclick: () => plateau?.jouer(a.fait!) }, icone("rejouer"), "Revoir"));
}
function achat(a: Article) {
  const manque = a.prix! - bourse;
  return el("button.bouton", { type: "button", disabled: manque > 0, onclick: () => acheter(a) }, manque > 0 ? "Il manque" : "Acheter", minax(manque > 0 ? manque : a.prix!));
}

etaler();
if (!plateau) scene.setAttribute("data-panne", "");
void habiller(tenue);

// Pour les vérifications (outils/verifier.mjs) : arrêter la boucle et dessiner une image précise.
Object.assign(window, { bazar: { figer: () => { figee = true; cancelAnimationFrame(boucle); boucle = 0; }, image, essayer: (id: string) => essayer(articles.get(id)!), habiller, stade: voirStade, plateau, articles, pret: () => !chargement, trouver, etat: () => ({ tenue, bourse, aMoi: [...aMoi], trouves: [...trouves] }) } });
