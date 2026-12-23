/** Le photomaton : les trois façons de prendre une photo (studio, cabine, souvenirs), et ce qu'on en fait ensuite. */
import { surnomDe } from "@/lib/bande";
import { ACCESSOIRES, COMPAGNONS, ENDROITS, GESTES, type Endroit, type Geste } from "./bazar";
import { EXPRESSIONS, type NomExpression } from "@/lib/expressions";
import { VISAGES } from "@/lib/visages";
import { creerMoteur, projection, type Vue } from "./moteur";
import { creerStudio, DECORS, FIGURINES, FONDS, FORMATS, LUMIERES, TIRAGES, cameraDe, type Acteur, type Format, type NomDecor, type NomLumiere, type NomTirage, type Scene } from "./scene";
import { OBJETS, POSES, type NomPose } from "./poses";
import { naturellement, PARTIES, PLACEMENTS, PLANS, PRIX, accueillir, acteur, cabine, cadrer, finDePartie, nouvelleCle, placer, podium, remise, scene, type Placement, type Plan } from "./souvenirs";
import { icone, type NomIcone } from "./icones";
import { composer, ouvrirTirage, type Photo } from "./tirage";

const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
const large = matchMedia("(min-width: 960px)");
const borne = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const html = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const attendre = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
const uneImage = () => new Promise((ok) => requestAnimationFrame(ok));

// Le thème du site : clair ou sombre, d'après la page ou l'appareil
const theme = () => { const r = document.documentElement, t = r.dataset.theme; if (t === "sombre" || t === "clair") return; const v = t === "dark" ? "sombre" : t === "light" ? "clair" : matchMedia("(prefers-color-scheme: dark)").matches ? "sombre" : "clair"; r.dataset.theme = v; };
theme();
new MutationObserver(theme).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

const toile = $<HTMLCanvasElement>("toile");
let m: ReturnType<typeof creerMoteur>;
try { m = creerMoteur(toile); } catch { $("charge").textContent = "Cet appareil n'affiche pas la 3D."; throw new Error("pas de 3D"); }
const st = creerStudio(m, "./");
/** Sans carte graphique, on se contente de moins de poses. */
const lent = (() => { const e = m.gl.getExtension("WEBGL_debug_renderer_info"); return /swiftshader|llvmpipe|software/i.test(String(e ? m.gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : "")); })();
const essai = new URLSearchParams(location.search);
const POSES_VISEUR = lent ? 24 : 72, POSES_PHOTO = +(essai.get("poses") ?? (lent ? 32 : 96)), ECHELLE_PHOTO = +(essai.get("photo") ?? (lent ? 0.4 : large.matches ? 1 : 0.75));

/* ---------- L'état ---------- */
type Mode = "studio" | "cabine" | "souvenirs";
let mode: Mode = "studio", s: Scene, choisi: number | null = null, onglet = "qui", sale = true, occupe = false, derniere: Vue | null = null;
const passe: string[] = [], photos: Photo[] = [];
const elu = () => s.acteurs.find((a) => a.cle === choisi) ?? null;
const rapport = () => FORMATS[s.format].l / FORMATS[s.format].h;
const haut = (a: Acteur) => (st.haut(a.cle) + (a.id === "chat" ? 0.02 : 0)) * 1.125 + (a.tenue?.crane ? 0.22 * a.taille : 0);
/** Son nom et sa tête, figurine ou compagnon. */
const nomDe = (id: string) => COMPAGNONS[id]?.nom ?? surnomDe(id), teteDe = (id: string) => `${COMPAGNONS[id] ? "bazar" : "portraits"}/${id}.webp`;

/** Un changement : on le garde pour pouvoir revenir en arrière. */
let derniereCle = "";
function changer(f: () => void, cle = "") {
  if (!cle || cle !== derniereCle) { passe.push(JSON.stringify(s)); if (passe.length > 60) passe.shift(); }
  derniereCle = cle;
  f();
  sale = true;
  garder();
  annuler();
}
const garder = () => { if (mode === "studio") try { localStorage.setItem("photomaton", JSON.stringify(s)); } catch { /* rien à garder */ } };
const annuler = () => { const b = document.getElementById("annuler") as HTMLButtonElement | null; if (b) b.disabled = !passe.length; };
async function revenir() { const j = passe.pop(); if (!j) return; derniereCle = ""; s = JSON.parse(j); if (!elu()) choisi = null; await charger(); dessinerOutils(); garder(); }

let chargement = 0;
/** Charge ce qui manque, sans jamais bloquer ce qui est déjà là. */
/** Une seule chose à la fois dans le moteur : deux chargements en même temps s'effaceraient leurs figurines. */
let file: Promise<unknown> = Promise.resolve();
const aSonTour = <X,>(f: () => Promise<X>): Promise<X> => { const p = file.then(f, f); file = p.catch(() => {}); return p; };
async function charger() {
  const c = ++chargement, manque = !st.decor(s.decor) || s.acteurs.some((a) => !st.charge(a.cle));
  const montre = setTimeout(() => c === chargement && $("viseur").classList.add("attend"), 160);
  if (!manque) clearTimeout(montre);
  try { await aSonTour(async () => { if (c === chargement) await st.preparer(s, () => { sale = true; }, () => c === chargement); }); } finally { clearTimeout(montre); if (c === chargement) $("viseur").classList.remove("attend"); }
  sale = true;
}

/* ---------- Le viseur ---------- */
function tailler() {
  const boite = $("viseur").getBoundingClientRect(), r = rapport(), papier = $("papier"), bord = s.bord !== "aucun", leg = s.bord === "legende";
  const mx = bord ? 0.045 : 0, mb = leg ? 0.17 : bord ? 0.045 : 0; // en part de la largeur
  const L = Math.min(boite.width, boite.height / ((1 - 2 * mx) / r + mx + mb)), l = Math.floor(L * (1 - 2 * mx)), h = Math.floor(l / r);
  papier.style.width = `${Math.floor(L)}px`; papier.dataset.bord = s.bord; papier.style.setProperty("--m", `${L * mx}px`); papier.style.setProperty("--b", `${L * mb}px`);
  $("image").style.width = `${l}px`; $("image").style.height = `${h}px`;
  const d = Math.min(devicePixelRatio || 1, 2), k = Math.min(d, Math.sqrt((lent ? 2.2e5 : large.matches ? 2.4e6 : 1.5e6) / (l * h)));
  m.taille(Math.max(2, Math.round(l * k)), Math.max(2, Math.round(h * k)));
  const e = $<HTMLInputElement>("legende"); if (e.value !== s.legende) e.value = s.legende;
  e.placeholder = "Une légende";
  sale = true;
}
new ResizeObserver(() => s && tailler()).observe($("viseur"));

function reperer() {
  const e = document.querySelector<SVGEllipseElement>("#repere ellipse")!, a = elu();
  document.getElementById("repere")!.classList.toggle("la", !!a && mode === "studio" && !occupe);
  if (!a) return;
  const r = rapport(), P = projection(cameraDe(s, r), r), y = a.y + (st.decor(s.decor)?.zone.y ?? 0);
  const v = (x: number, z: number) => { const q = [0, 1, 3].map((i) => P[i] * x + P[4 + i] * y + P[8 + i] * z + P[12 + i]); return [(q[0] / q[2] + 1) * 50, (1 - q[1] / q[2]) * 50]; };
  const [cx, cy] = v(a.x, a.z), [gx] = v(a.x - 0.72 * a.taille, a.z), [, by] = v(a.x, a.z + 0.72 * a.taille);
  e.setAttribute("cx", `${cx}%`); e.setAttribute("cy", `${cy}%`); e.setAttribute("rx", `${Math.abs(cx - gx)}%`); e.setAttribute("ry", `${Math.max(0.4, Math.abs(by - cy))}%`);
}

/** Les petites images des choix, faites une à une quand l'appareil a le temps. */
const attente: { cle: string; faire: () => ImageData | null; ou: Set<HTMLCanvasElement> }[] = [], faites = new Map<string, ImageData>();
function vignette(cle: string, c: HTMLCanvasElement, faire: () => ImageData | null) {
  const f = faites.get(cle);
  if (f) return peindre(c, f);
  const deja = attente.find((x) => x.cle === cle);
  if (deja) deja.ou.add(c); else attente.push({ cle, faire, ou: new Set([c]) });
}
const peindre = (c: HTMLCanvasElement, i: ImageData) => { c.width = i.width; c.height = i.height; c.getContext("2d")!.putImageData(i, 0, 0); c.classList.add("prete"); };
const visible = (c: HTMLCanvasElement) => { const r = c.getBoundingClientRect(); return c.isConnected && r.right > -60 && r.left < innerWidth + 60 && r.bottom > -60 && r.top < innerHeight + 60; };

let bougeait = 0;
function tour(t: number) {
  requestAnimationFrame(tour);
  if (!s || occupe || mode === "souvenirs" || document.hidden) return;
  if (sale) {
    const r = st.vue(s, rapport(), calme ? Infinity : t);
    if (!r) return;
    derniere = r.v; sale = r.bouge; bougeait = t;
    m.montrer(r.v); reperer(); $("avance").style.setProperty("--a", "0");
    return;
  }
  if (attente.length && t - bougeait > 90) {
    const fin = performance.now() + (lent ? 1 : 9);
    do {
      const i = attente.findIndex((x) => [...x.ou].some(visible));
      if (i < 0) { for (let k = attente.length - 1; k >= 0; k--) if (![...attente[k].ou].some((c) => c.isConnected)) attente.splice(k, 1); break; }
      const [x] = attente.splice(i, 1), im = x.faire();
      if (im) { faites.set(x.cle, im); x.ou.forEach((c) => peindre(c, im)); }
    } while (performance.now() < fin);
    if (visagePrete) { visagePrete = false; st.vue(s, rapport(), Infinity, true); } // la figurine reprend sa vraie tête
    return;
  }
  if (t - bougeait > 140 && derniere && !tient) { const a = m.poser(derniere, POSES_VISEUR); $("avance").style.setProperty("--a", String(a)); }
}
let visagePrete = false;

/* ---------- Toucher la scène ---------- */
/** Quelqu'un a été placé à la main : on ne range plus les autres quand on ajoute une figurine. */
let aLaMain = false;
const doigts = new Map<number, { x: number; y: number }>();
let tient: { quoi: "figurine" | "lampe" | "appareil"; cle?: number; x: number; y: number; dx: number; dz: number; bouge: boolean } | null = null, ecart = 0;
const lieu = (e: { clientX: number; clientY: number }) => { const r = toile.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2] as const; };
const sol = (a: Acteur) => a.y + (st.decor(s.decor)?.zone.y ?? 0);
function tenirCadre() { const l = st.decor(s.decor)?.limites, c = s.cadre; if (!l) return; c.azimut = borne(c.azimut, ...l.azimut); c.hauteur = borne(c.hauteur, ...l.hauteur); c.distance = borne(c.distance, l.distance[0] * 0.75, l.distance[1]); c.cible[0] = borne(c.cible[0], -2.6, 2.6); c.cible[1] = borne(c.cible[1], 0.5, 3.4); }

toile.addEventListener("pointerdown", (e) => {
  if (occupe || mode !== "studio") return;
  toile.setPointerCapture(e.pointerId); doigts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (doigts.size === 2) { const [a, b] = [...doigts.values()]; ecart = Math.hypot(a.x - b.x, a.y - b.y); tient = null; return; }
  const [u, w] = lieu(e), a = st.sous(s, rapport(), u, w);
  if (a) { const p = st.auSol(s, rapport(), u, w, sol(a) + 0.9); tient = { quoi: "figurine", cle: a.cle, x: e.clientX, y: e.clientY, dx: p ? a.x - p[0] : 0, dz: p ? a.z - p[1] : 0, bouge: false }; }
  else tient = { quoi: onglet === "lumiere" && !elu() ? "lampe" : "appareil", x: e.clientX, y: e.clientY, dx: 0, dz: 0, bouge: false };
});
toile.addEventListener("pointermove", (e) => {
  const d = doigts.get(e.pointerId);
  if (!d) { if (e.pointerType === "mouse" && mode === "studio" && !occupe) { const [u, w] = lieu(e); toile.style.cursor = st.sous(s, rapport(), u, w) ? "grab" : onglet === "lumiere" && !elu() ? "crosshair" : "move"; } return; }
  const px = e.clientX - d.x, py = e.clientY - d.y; d.x = e.clientX; d.y = e.clientY;
  if (doigts.size === 2) {
    const [a, b] = [...doigts.values()], n = Math.hypot(a.x - b.x, a.y - b.y), k = ecart / Math.max(20, n), r = toile.getBoundingClientRect(); ecart = n;
    changer(() => { const c = s.cadre, pas = c.distance / (c.focale / 18) / r.height; c.distance *= k; c.cible[0] -= px * pas; c.cible[1] += py * pas; tenirCadre(); }, "pince");
    return;
  }
  if (!tient) return;
  if (!tient.bouge && Math.hypot(e.clientX - tient.x, e.clientY - tient.y) < 6) return;
  const debut = !tient.bouge; tient.bouge = true;
  if (tient.quoi === "figurine") {
    const a = s.acteurs.find((x) => x.cle === tient!.cle); if (!a) return;
    if (debut && choisi !== a.cle) { choisi = a.cle; dessinerOutils(); }
    const [u, w] = lieu(e), p = st.auSol(s, rapport(), u, w, sol(a) + 0.9), z = st.decor(s.decor)!.zone;
    if (p) aLaMain = true;
    if (p) changer(() => { a.x = borne(p[0] + tient!.dx, z.x[0] - 0.4, z.x[1] + 0.4); a.z = borne(p[1] + tient!.dz, z.z[0] - 0.2, z.z[1] + 0.5); if (a.y > 0.3) a.y = 0; }, "glisse" + a.cle);
  } else if (tient.quoi === "lampe") changer(() => { const l = s.lampe ?? lampeDe(s.lumiere); if (l) s.lampe = [borne(l[0] + px * 0.5, -175, 175), borne(l[1] - py * 0.35, -35, 80)]; }, "lampe");
  else changer(() => { s.cadre.azimut -= px * 0.16; s.cadre.hauteur += py * 0.12; tenirCadre(); }, "tourne");
});
const lacher = (e: PointerEvent) => {
  if (!doigts.delete(e.pointerId)) return;
  if (tient && !tient.bouge && e.type === "pointerup") { const avant = choisi; choisi = tient.quoi === "figurine" ? tient.cle! : null; if (choisi !== avant) { if (choisi && !avant) onglet = "pose"; if (!choisi && avant) onglet = "qui"; dessinerOutils(); reperer(); } }
  if (!doigts.size) { tient = null; derniereCle = ""; bougeait = performance.now(); }
};
toile.addEventListener("pointerup", lacher); toile.addEventListener("pointercancel", lacher);
toile.addEventListener("wheel", (e) => { if (occupe || mode !== "studio") return; e.preventDefault(); changer(() => { s.cadre.distance *= Math.exp(e.deltaY * 0.0009); tenirCadre(); }, "molette"); }, { passive: false });
toile.addEventListener("dblclick", (e) => { if (mode !== "studio" || occupe) return; const [u, w] = lieu(e), a = st.sous(s, rapport(), u, w); changer(() => { s.cadre = cadrer(s, a ? [a] : s.acteurs, a ? "buste" : "pied", st.decor(s.decor)!, haut); }); });
const lampeDe = (l: NomLumiere) => { const x = (LUMIERES[l].lampes as readonly { az: number; ht: number; mobile?: boolean }[]).find((q) => q.mobile); return x ? ([x.az, x.ht] as [number, number]) : null; };

/* ---------- Les outils ---------- */
type Onglet = { id: string; nom: string; icone: NomIcone };
const SCENE: Onglet[] = [{ id: "qui", nom: "Qui", icone: "gens" }, { id: "place", nom: "Placer", icone: "place" }, { id: "decor", nom: "Décor", icone: "decor" }, { id: "lumiere", nom: "Lumière", icone: "lampe" }, { id: "cadre", nom: "Cadre", icone: "cadre" }, { id: "tirage", nom: "Tirage", icone: "couleurs" }];
const FIGURINE: Onglet[] = [{ id: "pose", nom: "Pose", icone: "pose" }, { id: "visage", nom: "Visage", icone: "visage" }, { id: "tenue", nom: "Tenue", icone: "chapeau" }, { id: "objet", nom: "Objet", icone: "objet" }, { id: "regler", nom: "Régler", icone: "regler" }];
const COMPAGNON: Onglet[] = [{ id: "pose", nom: "Geste", icone: "pose" }, { id: "regler", nom: "Régler", icone: "regler" }];
let famille: "figurines" | "compagnons" = "figurines", endroit: Endroit = "crane";
const NU: [number, number, number] = [0.72, 0.76, 0.8];

const yeux = (a: Acteur) => { const [e, , y] = VISAGES[a.id].place ?? [1, 0, 0]; return (1.32 * e + y) * 1.125; };
/** La figurine choisie, seule, avec un choix à essayer. */
function portrait(a: Acteur, plus: Partial<Acteur>, plan: "corps" | "tete") {
  const petit = COMPAGNONS[a.id], b = { ...a, x: 0, y: 0, z: 0, taille: 1, lacet: plan === "tete" ? 0 : -10, regarde: true, tourne: 0, penche: 0, ...plus }, h = haut(a);
  const z: Scene = { ...s, decor: "studio", fond: undefined, format: "carre", lumiere: "studio", force: 1, lampe: undefined, tirage: "naturel", acteurs: [b], cadre: { azimut: 0, hauteur: 4, distance: plan === "tete" ? 3.7 : petit ? h * 1.9 + 0.5 : 4.7, cible: [0, plan === "tete" ? yeux(a) : petit ? h * 0.6 : Math.max(1.25, h * 0.5 + 0.12), 0], focale: plan === "tete" ? 68 : 45, incline: 0, flou: 0 } };
  const r = st.vue(z, 1, Infinity, true);
  visagePrete = true;
  return r && m.vignette(r.v, 144, 144, NU);
}
const tuile = (cle: string, nom: string, choix: boolean, valeur: string, image = true, cls = "") => `<button type="button" class="tuile ${cls}" aria-pressed="${choix}" data-choix="${valeur}">${image ? `<canvas data-vignette="${cle}" width="8" height="8" aria-hidden="true"></canvas>` : ""}<span>${html(nom)}</span></button>`;
const curseur = (id: string, nom: string, v: number, a: number, b: number, pas: number, ic: [NomIcone, NomIcone]) => `<label class="curseur"><span>${nom}</span><i>${icone(ic[0])}</i><input type="range" id="${id}" min="${a}" max="${b}" step="${pas}" value="${v}"><i>${icone(ic[1])}</i></label>`;
const bascule = (id: string, nom: string, oui: boolean) => `<button type="button" class="bascule" role="switch" aria-checked="${oui}" id="${id}"><span>${nom}</span><i></i></button>`;

function contenu(): string {
  const a = elu(), boutons = `<div class="boutons"><button type="button" class="bouton second petit" id="doubler">${icone("double")}Doubler</button><button type="button" class="bouton second petit" id="enlever">${icone("sortir")}Enlever</button></div>`;
  if (a && COMPAGNONS[a.id]) return onglet === "regler" ? `<div class="curseurs">${curseur("lacet", "Tourner", a.lacet, -180, 180, 1, ["tourneG", "tourneD"])}${curseur("taille", "Taille", a.taille, 0.6, 1.8, 0.01, ["petit", "grand"])}</div><div class="suite">${boutons}</div>` : `<div class="rayon">${Object.entries(GESTES).map(([k, g]) => tuile(`g/${a.id}/${k}`, g.nom, (a.geste ?? "repos") === k, k)).join("")}</div>`;
  if (a) switch (onglet) {
    case "tenue": { const la = a.tenue?.[endroit]; return `<div class="cartouche" role="group" aria-label="Où">${(Object.keys(ENDROITS) as Endroit[]).map((k) => `<button type="button" data-endroit="${k}" aria-pressed="${endroit === k}">${ENDROITS[k]}</button>`).join("")}</div><div class="rayon">${tuile("", "Rien", !la, "", false, "rien")}${Object.entries(ACCESSOIRES).filter(([, x]) => x.ou === endroit).map(([k, x]) => `<button type="button" class="tuile" aria-pressed="${la === k}" data-choix="${k}"><img class="objet" src="bazar/${k}.webp" alt="" loading="lazy"><span>${html(x.nom)}</span></button>`).join("")}</div>`; }
    case "visage": return `<div class="rayon">${Object.entries(EXPRESSIONS).map(([k, e]) => tuile(`v/${a.id}/${k}`, e.nom, a.visage === k, k)).join("")}</div>`;
    case "objet": return `<div class="rayon">${tuile(`o/${a.id}/-`, "Mains libres", !a.objet, "")}${Object.entries(OBJETS).map(([k, o]) => tuile(`o/${a.id}/${k}`, o.nom, a.objet === k, k)).join("")}</div>${a.objet ? `<div class="suite">${bascule("gaucher", "Dans l'autre main", !!a.gaucher)}${a.objet === "pancarte" ? `<label class="champ"><span>Sur la pancarte</span><input id="pancarte" maxlength="40" value="${html(s.pancarte)}"></label>` : ""}</div>` : ""}`;
    case "regler": return `<div class="curseurs">${curseur("lacet", "Tourner", a.lacet, -180, 180, 1, ["tourneG", "tourneD"])}${curseur("taille", "Taille", a.taille, 0.6, 1.5, 0.01, ["petit", "grand"])}${curseur("tourne", "Tête", a.tourne ?? 0, -45, 45, 1, ["tourneG", "tourneD"])}${curseur("penche", "Pencher", a.penche ?? 0, -28, 28, 1, ["tourneG", "tourneD"])}</div><div class="suite">${bascule("regarde", "Regarde l'appareil", a.regarde)}${boutons}</div>`;
    default: return `<div class="rayon"><button type="button" class="tuile" aria-pressed="${a.pose === "origine"}" data-choix="origine"><img class="entiere" src="origine/${a.id}.webp" alt=""><span>La sienne</span></button>${Object.entries(POSES).map(([k, p]) => tuile(`p/${a.id}/${k}`, p.nom, a.pose === k, k)).join("")}</div>`;
  }
  switch (onglet) {
    case "place": return `<div class="rayon mots">${Object.entries(PLACEMENTS).filter(([k]) => k !== "podium" || st.decor(s.decor)?.places?.some((p) => p.nom === "1")).map(([k, n]) => `<button type="button" class="tuile dessin" data-choix="${k}">${plan(k)}<span>${n}</span></button>`).join("")}</div>`;
    case "decor": return `<div class="rayon">${Object.entries(DECORS).map(([k, d]) => `<button type="button" class="tuile paysage" aria-pressed="${s.decor === k}" data-choix="${k}"><img src="vignettes/${k}.jpg" alt="" loading="lazy"><span>${d.nom}</span></button>`).join("")}</div>${s.decor === "studio" ? `<div class="suite"><div class="teintes" role="group" aria-label="Couleur du fond">${FONDS.map((c) => `<button type="button" data-fond="${c}" aria-pressed="${s.fond === c}" style="--c:${c}" aria-label="Fond ${NOMS_FONDS[FONDS.indexOf(c)]}"></button>`).join("")}</div></div>` : ""}`;
    case "lumiere": return `<div class="rayon">${Object.entries(LUMIERES).map(([k, l]) => tuile(`l/${empreinte()}/${k}`, l.nom, s.lumiere === k, k)).join("")}</div><div class="curseurs">${curseur("force", "Force", s.force, 0.4, 1.8, 0.02, ["lune", "lampe"])}${lampeDe(s.lumiere) ? `<p class="aide">Glisser dans le décor déplace la lampe.</p>` : ""}</div>`;
    case "cadre": return `<div class="cartouche formats" role="group" aria-label="Format">${Object.entries(FORMATS).map(([k, f]) => `<button type="button" data-format="${k}" aria-pressed="${s.format === k}"><i style="--r:${f.l / f.h}"></i>${f.nom}</button>`).join("")}</div><div class="rayon mots">${Object.entries(PLANS).map(([k, n]) => `<button type="button" class="pastille" data-choix="${k}">${n}</button>`).join("")}</div><div class="curseurs">${curseur("distance", "Distance", s.cadre.distance, 2.4, 11, 0.05, ["grand", "petit"])}${curseur("flou", "Flou du fond", s.cadre.flou, 0, 1, 0.02, ["net", "flou"])}${curseur("incline", "Incliner", s.cadre.incline, -20, 20, 0.5, ["tourneG", "tourneD"])}</div>`;
    case "tirage": return `<div class="rayon">${Object.entries(TIRAGES).map(([k, t]) => tuile(`t/${empreinte()}/${k}`, t.nom, s.tirage === k, k)).join("")}</div><div class="cartouche" role="group" aria-label="Bord">${[["aucun", "Sans bord"], ["blanc", "Bord blanc"], ["legende", "Avec légende"]].map(([k, n]) => `<button type="button" data-bord="${k}" aria-pressed="${s.bord === k}">${n}</button>`).join("")}</div>`;
    default: return `<div class="cartouche" role="group" aria-label="Qui">${([["figurines", "Figurines"], ["compagnons", "Compagnons"]] as const).map(([k, n]) => `<button type="button" data-famille="${k}" aria-pressed="${famille === k}">${n}</button>`).join("")}</div><div class="troupe${famille === "compagnons" ? " amis" : ""}">${(famille === "compagnons" ? Object.keys(COMPAGNONS) : FIGURINES).map((id) => { const n = s.acteurs.filter((x) => x.id === id).length; return `<button type="button" class="membre" aria-pressed="${n > 0}" data-choix="${id}"><img src="${teteDe(id)}" alt=""><span>${html(nomDe(id))}</span></button>`; }).join("")}</div>`;
  }
}
const NOMS_FONDS = ["ivoire", "rouge", "jaune", "vert", "bleu", "violet", "rose", "noir"];
const plan = (k: string) => { const p: Record<string, [number, number][]> = { ligne: [[8, 20], [20, 20], [32, 20], [44, 20]], serres: [[14, 20], [22, 19], [30, 19], [38, 20]], v: [[26, 28], [16, 20], [36, 20], [7, 12], [45, 12]], rangs: [[14, 27], [26, 27], [38, 27], [20, 14], [32, 14]], cercle: [[9, 24], [21, 11], [30, 27], [43, 15]], podium: [[26, 10], [12, 16], [40, 21]] }; return `<svg viewBox="0 0 52 38" aria-hidden="true">${k === "podium" ? '<path d="M5 36V22h14v14M19 36V16h14v20M33 36V27h14v9"/>' : ""}${p[k].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.4"/>`).join("")}</svg>`; };
/** Ce qui change l'aspect d'une petite image de la scène entière. */
const empreinte = () => { let h = 0; for (const c of JSON.stringify([s.decor, s.fond, s.acteurs, s.cadre, s.format])) h = (h * 31 + c.charCodeAt(0)) | 0; return h; };

function dessinerOutils(garde = false) {
  const o = $("outils"), a = elu();
  if (mode === "cabine") return dessinerCabine();
  const liste = a ? (COMPAGNONS[a.id] ? COMPAGNON : FIGURINE) : SCENE;
  if (!liste.some((x) => x.id === onglet)) onglet = liste[0].id;
  const ou = garde ? o.querySelector(".rayon")?.scrollLeft ?? 0 : 0, hautDe = garde ? o.querySelector(".tiroir")?.scrollTop ?? 0 : 0;
  o.innerHTML = `<div class="entete">${a ? `<button type="button" class="rond" id="fermer" aria-label="Revenir à la scène">${icone("retour")}</button><img src="${teteDe(a.id)}" alt=""><b>${html(nomDe(a.id))}</b>` : `<b>La scène</b>`}<button type="button" class="rond" id="hasard" aria-label="Au hasard">${icone("des")}</button><button type="button" class="rond" id="annuler" aria-label="Revenir en arrière" ${passe.length ? "" : "disabled"}>${icone("annule")}</button></div>
  <div class="onglets" role="tablist">${liste.map((x) => `<button type="button" role="tab" aria-selected="${x.id === onglet}" data-onglet="${x.id}">${icone(x.icone)}<span>${x.nom}</span></button>`).join("")}</div>
  <div class="tiroir" role="tabpanel">${contenu()}</div>`;
  const ray = o.querySelector<HTMLElement>(".rayon"), choix = ray?.querySelector<HTMLElement>("[aria-pressed=true]");
  if (garde) { if (ray) ray.scrollLeft = ou; o.querySelector(".tiroir")!.scrollTop = hautDe; }
  else if (ray && choix && !large.matches) ray.scrollLeft = choix.offsetLeft - ray.clientWidth / 2 + choix.clientWidth / 2;
  remplirVignettes();
}
function remplirVignettes() {
  const a = elu();
  document.querySelectorAll<HTMLCanvasElement>("canvas[data-vignette]").forEach((c) => {
    const cle = c.dataset.vignette!, [sorte, , k] = cle.split("/");
    vignette(cle, c, () => {
      if (sorte === "l" || sorte === "t") {
        const r = rapport(), l = r > 1 ? 200 : 132, r2 = st.vue({ ...s, ...(sorte === "l" ? { lumiere: k as NomLumiere, lampe: undefined, force: 1 } : { tirage: k }) }, r, Infinity, true);
        return r2 && m.vignette(r2.v, l, Math.round(l / r));
      }
      if (!a) return null;
      if (sorte === "g") return portrait(a, { geste: k as Geste, moment: 0 }, "corps");
      if (sorte === "v") return portrait(a, { visage: k as NomExpression, pose: "naturelle", objet: undefined }, "tete");
      if (sorte === "o") return portrait(a, { objet: k === "-" ? undefined : k, pose: k === "-" ? "naturelle" : "contraposto", gaucher: false }, "corps");
      return portrait(a, { pose: k as NomPose, objet: undefined }, "corps");
    });
  });
}

const marquer = (b: Element) => b.closest(".rayon, .teintes, .cartouche")?.querySelectorAll("[aria-pressed]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
$("outils").addEventListener("click", async (e) => {
  const b = (e.target as Element).closest<HTMLElement>("button"); if (!b || occupe) return;
  const a = elu(), k = b.dataset.choix;
  if (mode === "cabine") return clicCabine(b);
  if (b.dataset.onglet) { onglet = b.dataset.onglet; return dessinerOutils(); }
  if (b.id === "fermer") { choisi = null; onglet = "qui"; dessinerOutils(); return reperer(); }
  if (b.id === "annuler") return revenir();
  if (b.id === "hasard") return auHasard();
  if (b.dataset.famille) { famille = b.dataset.famille as typeof famille; return dessinerOutils(); }
  if (b.dataset.endroit) { endroit = b.dataset.endroit as Endroit; return dessinerOutils(); }
  if (b.dataset.fond) { changer(() => { s.fond = b.dataset.fond; }); return marquer(b); }
  if (b.dataset.format) { changer(() => { s.format = b.dataset.format as Format; s.cadre = { ...cadrer(s, s.acteurs, "pied", st.decor(s.decor)!, haut), azimut: s.cadre.azimut, hauteur: s.cadre.hauteur, flou: s.cadre.flou }; }); tailler(); return dessinerOutils(true); }
  if (b.dataset.bord) { changer(() => { s.bord = b.dataset.bord as Scene["bord"]; }); tailler(); return marquer(b); }
  if (b.id === "regarde" && a) { changer(() => { a.regarde = !a.regarde; }); return dessinerOutils(true); }
  if (b.id === "gaucher" && a) { changer(() => { a.gaucher = !a.gaucher; }); return dessinerOutils(true); }
  if (b.id === "doubler" && a) { if (s.acteurs.length >= 10) return; const c = { ...a, cle: nouvelleCle(), x: a.x + 1.1 * (a.x > 0 ? -1 : 1) }; changer(() => s.acteurs.push(c)); choisi = c.cle; await charger(); return dessinerOutils(true); }
  if (b.id === "enlever" && a) { changer(() => { s.acteurs = s.acteurs.filter((x) => x !== a); }); choisi = null; onglet = "qui"; charger(); return dessinerOutils(); }
  if (k === undefined) return;
  if (a && COMPAGNONS[a.id]) { const g = k as Geste; changer(() => { a.moment = (a.geste ?? "repos") === g ? (a.moment ?? 0) + 1 : 0; a.geste = g; }); return marquer(b); }
  if (a) {
    if (onglet === "tenue") { changer(() => { a.tenue = { ...a.tenue, [endroit]: k || undefined }; }); marquer(b); return charger(); }
    if (onglet === "visage") { changer(() => { a.visage = k as NomExpression; }); return marquer(b); }
    if (onglet === "objet") { changer(() => { a.objet = k || undefined; if (k && a.pose === "origine") a.pose = "naturelle"; }); await charger(); return dessinerOutils(true); }
    if (onglet === "pose") { changer(() => { a.pose = k as Acteur["pose"]; if (k === "origine") a.objet = undefined; }); marquer(b); return charger(); }
    return;
  }
  if (onglet === "decor") {
    const avant = s.decor; marquer(b);
    await st.chargerDecor(k);
    changer(() => { s.decor = k as NomDecor; const t = st.decor(k)!; for (const x of s.acteurs) { if (k === "theatre" || avant === "theatre") x.y = 0; x.x = borne(x.x, t.zone.x[0] - 0.3, t.zone.x[1] + 0.3); x.z = borne(x.z, ...t.zone.z); } if (avant !== k) s.cadre = { ...cadrer(s, s.acteurs, "pied", t, haut), flou: s.cadre.flou }; });
    return dessinerOutils(true);
  }
  if (onglet === "lumiere") { changer(() => { s.lumiere = k as NomLumiere; s.lampe = undefined; }); return dessinerOutils(true); }
  if (onglet === "tirage") { changer(() => { s.tirage = k as NomTirage; }); return marquer(b); }
  if (onglet === "cadre") { changer(() => { s.cadre = { ...cadrer(s, s.acteurs, k as Plan, st.decor(s.decor)!, haut), azimut: s.cadre.azimut }; tenirCadre(); }); return dessinerOutils(true); }
  if (onglet === "place") { aLaMain = false; changer(() => { s.acteurs = placer(s.acteurs, k as Placement, st.decor(s.decor)!, Math.floor(Math.random() * 1e6), s.format === "paysage" ? 5 : s.format === "histoire" ? 3 : 4); if (k === "serres" && s.acteurs.length > 1) s.acteurs.forEach((x) => { if (!x.objet) x.pose = "epaule"; }); s.cadre = { ...cadrer(s, s.acteurs, "pied", st.decor(s.decor)!, haut), flou: s.cadre.flou, azimut: s.cadre.azimut }; }); return charger(); }
  if (onglet === "qui") {
    const la = s.acteurs.filter((x) => x.id === k);
    if (!la.length && s.acteurs.length >= 10) return;
    changer(() => {
      const t = st.decor(s.decor)!;
      if (la.length) s.acteurs = s.acteurs.filter((x) => x.id !== k);
      else if (COMPAGNONS[k]) s.acteurs.push(accueillir(s.acteurs, acteur(k, { geste: "joie" }), t));
      else if (aLaMain) s.acteurs.push(accueillir(s.acteurs, acteur(k, { visage: "content" }), t));
      else s.acteurs = naturellement([...s.acteurs, acteur(k, { visage: "content" })], s.format, t);
    });
    b.setAttribute("aria-pressed", String(!la.length));
    await charger();
    s.cadre = { ...cadrer(s, s.acteurs, "pied", st.decor(s.decor)!, haut), flou: s.cadre.flou, azimut: s.cadre.azimut }; sale = true;
  }
});
$("outils").addEventListener("input", (e) => {
  const c = e.target as HTMLInputElement, a = elu(), v = +c.value;
  if (c.id === "pancarte") return changer(() => { s.pancarte = c.value; }, "pancarte");
  if (c.type !== "range") return;
  changer(() => {
    if (c.id === "force") s.force = v; else if (c.id === "distance") { s.cadre.distance = v; tenirCadre(); } else if (c.id === "flou") s.cadre.flou = v; else if (c.id === "incline") s.cadre.incline = Math.abs(v) < 1 ? 0 : v;
    else if (a) (a as unknown as Record<string, number>)[c.id] = v;
  }, c.id);
});
$("legende").addEventListener("input", (e) => changer(() => { s.legende = (e.target as HTMLInputElement).value; }, "legende"));

function auHasard() {
  const r = Math.random, un = <T,>(l: readonly T[]) => l[Math.floor(r() * l.length)], a = elu();
  const poses = Object.keys(POSES) as NomPose[], visages = Object.keys(EXPRESSIONS) as NomExpression[];
  const gestes = Object.keys(GESTES) as Geste[], auPif = (x: Acteur) => { x.geste = un(gestes.filter((g) => g !== x.geste)); x.moment = Math.floor(r() * 3); };
  if (a && COMPAGNONS[a.id]) { changer(() => auPif(a)); return dessinerOutils(true); }
  if (a && onglet === "tenue") { changer(() => { a.tenue = {}; for (const ou of Object.keys(ENDROITS) as Endroit[]) if (ou === "crane" || r() < 0.45) a.tenue[ou] = un(Object.keys(ACCESSOIRES).filter((k) => ACCESSOIRES[k].ou === ou)); }); charger(); return dessinerOutils(true); }
  if (a) { changer(() => { if (onglet === "visage") a.visage = un(visages); else { a.pose = un(poses.filter((p) => p !== a.pose)); a.visage = un(visages); } }); charger(); return dessinerOutils(true); }
  changer(() => { for (const x of s.acteurs) { x.pose = un(poses); x.visage = un(visages); if (COMPAGNONS[x.id]) auPif(x); } if (onglet === "place") s.acteurs = placer(s.acteurs, un(["v", "cercle", "ligne"] as const), st.decor(s.decor)!, Math.floor(r() * 1e6)); });
  charger();
}

/* ---------- Déclencher ---------- */
const barre = $("declencheur");
function dessinerDeclencheur() {
  barre.innerHTML = mode === "cabine" ? `<button type="button" class="bouton prendre" id="prendre">${icone("quatre")}<span>Quatre poses</span></button>` : `<button type="button" class="obturateur" id="prendre" aria-label="Prendre la photo"><i></i></button>`;
}
barre.addEventListener("click", (e) => { if ((e.target as Element).closest("#prendre")) { if (mode === "cabine") quatrePoses(); else prendre(s); } });
async function eclair() { if (calme) return; const e = $("eclair"); e.classList.remove("va"); void e.offsetWidth; e.classList.add("va"); await attendre(60); }
const nomPhoto = () => { const d = new Date(), z = (n: number) => String(n).padStart(2, "0"); return `photomaton-${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}`; };

/** La vraie photo : la même scène, en grand, pose après pose. */
async function prendre(z: Scene, source: HTMLCanvasElement = toile) {
  if (occupe) return;
  occupe = true; reperer();
  try {
    await eclair();
    const f = FORMATS[z.format], court = Math.min(m.limite, 2160) * ECHELLE_PHOTO, k = court / Math.min(f.l, f.h), l = Math.round((f.l * k) / 2) * 2, h = Math.round((f.h * k) / 2) * 2;
    const r = st.vue(z, f.l / f.h); if (!r) return;
    const fiche = ouvrirTirage({ apercu: source.toDataURL("image/jpeg", 0.9), rapport: f.l / f.h, scene: z, retoucher: mode === "souvenirs" ? () => retoucher(z) : undefined });
    await uneImage(); await uneImage();
    const image = await m.photo(r.v, l, h, POSES_PHOTO, async (a) => { fiche.avance(a); await uneImage(); });
    const photo = await composer(image, z, nomPhoto());
    photos.unshift(photo); photos.splice(24); vignetteAlbum(); fiche.prete(photo);
  } finally { occupe = false; sale = true; }
}

/* ---------- La cabine ---------- */
const RIDEAUX: { nom: string; fond: string }[] = [{ nom: "Rouge", fond: "#e63b2e" }, { nom: "Jaune", fond: "#f2b632" }, { nom: "Vert", fond: "#2f8f5b" }, { nom: "Bleu", fond: "#2b6fd6" }, { nom: "Rose", fond: "#f08fb0" }, { nom: "Crème", fond: "#e9e5dc" }];
const cab = { ids: ["durag", "chat"], fond: "#e63b2e", tirage: "argentique" as NomTirage, graine: 1 };
function sceneCabine(): Scene {
  const t = st.decor("cabine")!, acteurs = cab.ids.map((id, i) => acteur(id, { x: (i - (cab.ids.length - 1) / 2) * 1.12, z: 0.75, pose: (["salut", "paix", "hanches"] as const)[i], visage: (["content", "clin", "sourire"] as const)[i], lacet: -(i - (cab.ids.length - 1) / 2) * 10 }));
  const z = scene({ decor: "cabine", acteurs, format: large.matches ? "paysage" : "portrait" });
  z.cadre = { ...cadrer(z, acteurs, "large", t, haut), flou: 0.1 };
  z.cadre.distance = Math.min(t.vue.distance, t.limites.distance[1]); z.cadre.cible = [...t.vue.cible]; z.cadre.azimut = 0;
  return z;
}
function dessinerCabine() {
  $("outils").innerHTML = `<div class="entete"><b>Qui entre ?</b><span class="nb">${cab.ids.length} sur 3</span></div><div class="tiroir"><div class="troupe">${FIGURINES.map((id) => `<button type="button" class="membre" aria-pressed="${cab.ids.includes(id)}" data-membre="${id}"><img src="portraits/${id}.webp" alt=""><span>${html(surnomDe(id))}</span></button>`).join("")}</div>
  <div class="suite"><div class="teintes" role="group" aria-label="Rideau">${RIDEAUX.map((c) => `<button type="button" data-rideau="${c.fond}" aria-pressed="${cab.fond === c.fond}" style="--c:${c.fond}" aria-label="Rideau ${c.nom.toLowerCase()}"></button>`).join("")}</div>
  <div class="cartouche" role="group" aria-label="Tirage">${(["argentique", "noir", "eclat"] as const).map((k) => `<button type="button" data-tirage="${k}" aria-pressed="${cab.tirage === k}">${TIRAGES[k].nom}</button>`).join("")}</div></div></div>`;
}
async function clicCabine(b: HTMLElement) {
  const id = b.dataset.membre;
  if (id) { const la = cab.ids.includes(id); if (la && cab.ids.length === 1) return; cab.ids = la ? cab.ids.filter((x) => x !== id) : [...cab.ids, id].slice(-3); s = sceneCabine(); dessinerCabine(); await charger(); return; }
  if (b.dataset.rideau) { cab.fond = b.dataset.rideau; marquer(b); }
  if (b.dataset.tirage) { cab.tirage = b.dataset.tirage as NomTirage; marquer(b); }
}
async function quatrePoses() {
  if (occupe) return;
  occupe = true; document.body.classList.add("en-cabine");
  const graine = Math.floor(Math.random() * 1e6), vues: ImageData[] = [], compte = $("compte");
  try {
    await aSonTour(async () => {
    await st.chargerDecor("studio");
    const t = st.decor("studio")!, l = Math.round(1200 * Math.max(0.4, ECHELLE_PHOTO)), h = Math.round(l * 0.78);
    let z = cabine(cab.ids, cab.fond, t, 0, graine, cab.tirage, haut);
    const cles = z.acteurs.map((a) => a.cle);
    for (let k = 0; k < 4; k++) {
      z = cabine(cab.ids, cab.fond, t, k, graine, cab.tirage, haut);
      z.acteurs.forEach((a, i) => { a.cle = cles[i]; });
      await st.preparer(z);
      s = z; $("image").style.width = ""; tailler();
      // elles prennent la pose pendant le compte à rebours
      const debut = performance.now(), duree = calme ? 500 : k ? 1100 : 1900;
      while (performance.now() - debut < duree) { const r = st.vue(z, rapport(), calme ? Infinity : performance.now()); if (r) m.montrer(r.v); compte.textContent = String(Math.max(1, Math.ceil(((duree - (performance.now() - debut)) / duree) * (k ? 2 : 3)))); await uneImage(); }
      compte.textContent = "";
      const pret = st.vue(z, l / h); if (!pret) throw new Error("pas de vue");
      await eclair();
      vues.push(await m.photo(pret.v, l, h, lent ? 12 : 48));
      await uneImage();
    }
    const photo = await composer(vues, z, nomPhoto());
    photos.unshift(photo); photos.splice(24); vignetteAlbum();
    ouvrirTirage({ apercu: photo.url, rapport: photo.l / photo.h, scene: z, bande: true }).prete(photo);
    });
  } finally { compte.textContent = ""; occupe = false; document.body.classList.remove("en-cabine"); s = sceneCabine(); await charger(); tailler(); }
}

/* ---------- Les souvenirs ---------- */
type Souvenir = { titre: string; sous: string; decor: NomDecor; faire: (prise: number) => Scene; prise: number; format: Format };
const lesSouvenirs: Souvenir[] = [
  ...PARTIES.map((p) => ({ titre: p.jeu, sous: p.quand, decor: p.decor, prise: 1, format: p.format ?? ("portrait" as Format), faire: (n: number) => finDePartie(p, st.decor(p.decor)!, n, haut) })),
  { titre: "Le podium", sous: "The Jungles 2026", decor: "theatre" as NomDecor, prise: 1, format: "portrait" as Format, faire: (n: number) => podium(["nain", "gorille", "fee"], "Personnalité de l'année", st.decor("theatre")!, n, haut) },
  ...PRIX.map((p) => ({ titre: p.titre, sous: "The Jungles 2026", decor: "theatre" as NomDecor, prise: 1, format: "portrait" as Format, faire: (n: number) => remise(p, st.decor("theatre")!, n, haut) })),
];
let souvenirsPrets = false;
async function montrerSouvenirs() {
  const o = $("souvenirs");
  if (!souvenirsPrets) {
    souvenirsPrets = true;
    const carte = (x: Souvenir, i: number) => `<article class="souvenir" data-i="${i}" style="--r:${rapportDe(x.format)}"><button type="button" class="tirage-papier" data-voir="${i}" aria-label="Voir ${html(x.titre)}"><canvas width="4" height="5"></canvas><em></em></button><div><b>${html(x.titre)}</b><span>${html(x.sous)}</span></div><button type="button" class="rond" data-autre="${i}" aria-label="Une autre prise">${icone("des")}</button></article>`;
    const n = PARTIES.length;
    o.innerHTML = `<h2>Après une partie</h2><div class="mur">${lesSouvenirs.slice(0, n).map(carte).join("")}</div><h2>The Jungles</h2><div class="mur">${lesSouvenirs.slice(n).map((x, i) => carte(x, i + n)).join("")}</div><p class="aide">Parties et résultats inventés pour l'essai.</p>`;
  }
  const c = ++chargement;
  for (let i = 0; i < lesSouvenirs.length; i++) { if (mode !== "souvenirs" || c !== chargement) return; const carte = o.querySelector(`[data-i="${i}"]`)!; if (!carte.classList.contains("faite")) await aSonTour(() => developper(i)); }
}
const rapportDe = (f: Format) => FORMATS[f].l / FORMATS[f].h;
async function developper(i: number) {
  const x = lesSouvenirs[i], carte = $("souvenirs").querySelector<HTMLElement>(`[data-i="${i}"]`)!, c = carte.querySelector("canvas")!;
  carte.classList.add("attend");
  await st.chargerDecor(x.decor);
  // la taille des figurines n'est connue qu'une fois chargées : on compose, on charge, on recompose avec les mêmes
  let z = x.faire(x.prise); const cles = z.acteurs.map((a) => a.cle);
  await st.preparer(z); z = x.faire(x.prise); z.acteurs.forEach((a, k) => { a.cle = cles[k]; });
  scenes.set(i, z);
  const r = rapportDe(x.format), l = lent ? 300 : 560, v = st.vue(z, r); if (!v) return;
  const im = await m.photo(v.v, l, Math.round(l / r), lent ? 10 : 32, async () => { await uneImage(); });
  peindre(c, im); carte.querySelector("em")!.textContent = z.legende;
  carte.classList.remove("attend"); carte.classList.add("faite");
}
const scenes = new Map<number, Scene>();
$("souvenirs").addEventListener("click", async (e) => {
  const b = (e.target as Element).closest<HTMLElement>("button"); if (!b || occupe) return;
  if (b.dataset.autre) { const i = +b.dataset.autre; lesSouvenirs[i].prise++; occupe = true; try { await aSonTour(() => developper(i)); } finally { occupe = false; } return; }
  if (b.dataset.voir) { const i = +b.dataset.voir, z = scenes.get(i); if (z) await aSonTour(async () => { await st.preparer(z); await prendre(z, b.querySelector("canvas")!); }); }
});
async function retoucher(z: Scene) { s = JSON.parse(JSON.stringify(z)); choisi = null; onglet = "qui"; passe.length = 0; await changerMode("studio", true); }

/* ---------- L'album ---------- */
function vignetteAlbum() { const b = $("album-bouton"); b.innerHTML = photos[0] ? `<img src="${photos[0].url}" alt="">` : icone("album"); b.toggleAttribute("disabled", !photos.length); }
$("album-bouton").addEventListener("click", () => {
  const d = $<HTMLDialogElement>("album");
  d.innerHTML = `<div class="entete"><b>Mes photos</b><button type="button" class="rond" data-fermer aria-label="Fermer">${icone("fermer")}</button></div><div class="planche">${photos.map((p, i) => `<button type="button" data-photo="${i}" aria-label="Photo ${i + 1}"><img src="${p.url}" alt=""></button>`).join("")}</div><p class="aide">Elles restent ici tant que la page est ouverte.</p>`;
  d.showModal();
});
$("album").addEventListener("click", (e) => {
  const d = $<HTMLDialogElement>("album"), b = (e.target as Element).closest<HTMLElement>("button");
  if (e.target === d || b?.hasAttribute("data-fermer")) return d.close();
  if (b?.dataset.photo) { const p = photos[+b.dataset.photo]; d.close(); ouvrirTirage({ apercu: p.url, rapport: p.l / p.h, scene: p.scene, bande: p.bande }).prete(p); }
});

/* ---------- Les trois modes ---------- */
let studioGarde: Scene | null = null;
async function changerMode(q: Mode, tel = false) {
  if (occupe) return;
  if (mode === "studio" && !tel && s) studioGarde = s;
  mode = q; document.body.dataset.mode = q; chargement++;
  document.querySelectorAll<HTMLElement>("[data-mode]").forEach((b) => b !== document.body && b.setAttribute("aria-pressed", String(b.dataset.mode === q)));
  $("souvenirs").hidden = q !== "souvenirs"; document.querySelector("main")!.hidden = q === "souvenirs";
  if (location.hash.slice(1) !== q) history.replaceState(null, "", `#${q}`);
  attente.length = 0; choisi = null;
  if (q === "souvenirs") return montrerSouvenirs();
  if (q === "cabine") { await st.chargerDecor("cabine"); if (mode !== "cabine") return; s = sceneCabine(); }
  else if (!tel) s = studioGarde ?? depart();
  dessinerOutils(); dessinerDeclencheur(); tailler();
  await charger();
  if (q === "cabine" && mode === "cabine") tailler();
}
document.querySelector(".modes")!.addEventListener("click", (e) => { const b = (e.target as Element).closest<HTMLElement>("[data-mode]"); if (b) changerMode(b.dataset.mode as Mode); });
addEventListener("hashchange", () => { const h = location.hash.slice(1) as Mode; if (["studio", "cabine", "souvenirs"].includes(h) && h !== mode) changerMode(h); });

addEventListener("keydown", (e) => {
  if (mode !== "studio" || occupe || /INPUT|TEXTAREA/.test((e.target as Element).tagName) && (e.target as HTMLInputElement).type !== "range" || document.querySelector("dialog[open]")) return;
  const a = elu(), pas = e.shiftKey ? 0.25 : 0.07;
  if ((e.ctrlKey || e.metaKey) && e.key === "z") { e.preventDefault(); return void revenir(); }
  if (e.key === "Escape" && a) { choisi = null; onglet = "qui"; dessinerOutils(); return reperer(); }
  if (document.activeElement !== toile) return;
  if (a && e.key.startsWith("Arrow")) { e.preventDefault(); aLaMain = true; return changer(() => { if (e.key === "ArrowLeft") a.x -= pas; if (e.key === "ArrowRight") a.x += pas; if (e.key === "ArrowUp") a.z -= pas; if (e.key === "ArrowDown") a.z += pas; }, "fleches"); }
  if (a && (e.key === "Delete" || e.key === "Backspace")) document.getElementById("enlever") ?? (changer(() => { s.acteurs = s.acteurs.filter((x) => x !== a); }), (choisi = null), dessinerOutils(), charger());
  if (e.key === "Tab" && s.acteurs.length && !e.ctrlKey) { const i = s.acteurs.findIndex((x) => x.cle === choisi) + (e.shiftKey ? -1 : 1); if (i >= 0 && i < s.acteurs.length) { e.preventDefault(); if (!a) onglet = "pose"; choisi = s.acteurs[i].cle; dessinerOutils(); reperer(); } }
  if (e.key === "Enter") prendre(s);
});

/** La scène qui attend à l'ouverture. */
function depart(): Scene {
  try { const j = localStorage.getItem("photomaton"); if (j && !essai.has("neuf")) { const z = JSON.parse(j) as Scene; if (z.acteurs?.every((a) => (FIGURINES.includes(a.id) || a.id in COMPAGNONS) && Object.values(a.tenue ?? {}).every((x) => !x || x in ACCESSOIRES) && (a.pose === "origine" || a.pose in POSES)) && z.decor in DECORS) { z.acteurs.forEach((a) => { a.cle = nouvelleCle(); }); return z; } } } catch { /* une scène neuve */ }
  const A = (id: string, x: number, z: number, lacet: number, pose: NomPose, visage: NomExpression, plus: Partial<Acteur> = {}) => acteur(id, { x, z, lacet, pose, visage, ...plus });
  return scene({ fond: "#f2b632", acteurs: [A("gobelin", -1.1, -0.45, 12, "contraposto", "malicieux", { y: 0.62, objet: "sceptre" }), A("nain", -0.72, 0.8, 6, "pouce", "content"), A("gorille", 0.05, -0.6, 0, "muscles", "fier", { y: 0.62 }), A("fee", 0.72, 0.75, -8, "paix", "content"), A("chat", 1.15, -0.45, -12, "salut", "rire", { y: 0.62 })], cadre: { azimut: 0, hauteur: 4, distance: 7.1, cible: [0.03, 1.52, 0.3], focale: 50, incline: 0, flou: 0.24 } });
}
vignetteAlbum();
document.fonts?.load('400 40px "Bowlby One"').then(() => { sale = true; }).catch(() => {});
changerMode((["cabine", "souvenirs"].includes(location.hash.slice(1)) ? location.hash.slice(1) : "studio") as Mode);
requestAnimationFrame(tour);
Object.assign(window, { photomaton: { etat: () => s, poser: (z: Partial<Scene>) => { Object.assign(s, z); tailler(); return charger().then(() => dessinerOutils()); }, choisir: (i: number) => { choisi = s.acteurs[i]?.cle ?? null; onglet = "pose"; dessinerOutils(); reperer(); }, photos } });
