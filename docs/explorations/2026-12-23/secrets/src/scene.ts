import { creerRendu3D, type Modele, type Rendu3D } from "@/components/jeux/figurines3d";
import { adresseVisage, preparerVisage } from "@/components/figurines/visage-jeu";
import type { NomExpression } from "@/lib/expressions";
import { habitDeSaison } from "@/components/site/periode";
import { PROPORTIONS, type IdAnimable, type Proportions } from "@/lib/figurines-animees";

// Copie de src/components/bouton-inutile/scene.ts, avec en plus : les compagnons en 3D (« c-fantome »…), la teinte et l'éclair d'une
// figurine, une ombre au sol. À l'intégration, ces ajouts vont dans l'original.
export type Id = IdAnimable | `c-${string}`;
/** Un compagnon garde ses proportions : ni grosse tête ni jambes qui pivotent. */
const COMPAGNON: Proportions = { hr: 0.45, cou: 9, hanche: -9, larg: 0, tete: 1, corps: 1, bas: -1.44 };
const proportions = (id: Id): Proportions => PROPORTIONS[id as IdAnimable] ?? COMPAGNON;

/**
 * Le moteur des surprises : une horloge, des figurines 3D posées sur la page, un peu de poussière. Règle : tout ce qu'une surprise
 * touche sur la page passe par `Scene`, et revient en place à la fin, même si elle est coupée au milieu.
 */
/** La taille de l'écran est retenue : la relire à chaque image oblige le téléphone à recalculer toute la page. */
let large = 0;
let haute = 0;
addEventListener("resize", () => (large = haute = 0));
export const L = () => (large ||= innerWidth);
export const H = () => (haute ||= innerHeight);
/** L'écran a-t-il la colonne de gauche ? (le même seuil que navigation.css) */
export const ordi = () => matchMedia("(min-width:68.75rem)").matches;
export const hasard = (a: number, b: number) => a + Math.random() * (b - a);
export const borne = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

type Courbe = (t: number) => number;
const droit: Courbe = (t) => t;
export const doux: Courbe = (t) => t * t * (3 - 2 * t);
export const sort: Courbe = (t) => 1 - (1 - t) ** 3;
export const entre: Courbe = (t) => t * t * t;
export const elastique: Courbe = (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;

/** La taille des figurines sur cet écran : pixels par unité (une figurine fait environ 3,2 unités de haut). */
export const T = () => borne(Math.min(L() * 0.165, H() * 0.115), 46, 108);
/** Le sol : le bas de l'écran, au-dessus du menu au téléphone. */
export const sol = () => (ordi() ? H() - 26 : H() - 104);

export const visible = (e: Element) => {
  const r = e.getBoundingClientRect();
  return r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < H() && r.right > 0 && r.left < L() && getComputedStyle(e).visibility !== "hidden";
};
/** Le premier élément visible : Next garde dans la page les écrans déjà visités, cachés. */
export const trouver = (selecteur: string, dans: ParentNode = document) => [...dans.querySelectorAll<HTMLElement>(selecteur)].find(visible) ?? null;
export const tous = (selecteur: string, dans: ParentNode = document) => [...dans.querySelectorAll<HTMLElement>(selecteur)].filter(visible);

export function el<K extends keyof HTMLElementTagNameMap = "div">(classe: string, html = "", balise: K = "div" as K): HTMLElementTagNameMap[K] {
  const e = document.createElement(balise);
  e.className = classe;
  e.innerHTML = html;
  return e;
}

// --- Les couches : posées sur la page le temps d'une surprise, retirées ensuite ---

type Couches = { voile: HTMLElement; fond: HTMLElement; toile: HTMLCanvasElement; poudre: HTMLCanvasElement; dessus: HTMLElement };
let couches: Couches | null = null;
let rendu: Rendu3D | null = null;
let pc: CanvasRenderingContext2D | null = null;
const modeles = new Map<string, Promise<Modele>>();

/** Pose les couches sur la page. La carte graphique a pu reprendre la toile entre deux surprises : on la refait alors. */
function monter(): Couches {
  if (!couches || rendu?.perdue()) {
    couches?.toile.remove();
    modeles.clear();
    couches = {
      voile: couches?.voile ?? el("bi-voile"),
      fond: couches?.fond ?? el("bi-fond"),
      toile: el("bi-toile", "", "canvas"),
      poudre: couches?.poudre ?? el("bi-toile bi-poudre", "", "canvas"),
      dessus: couches?.dessus ?? el("bi-dessus"),
    };
    rendu = creerRendu3D(couches.toile);
    pc = couches.poudre.getContext("2d");
  }
  document.body.append(couches.voile, couches.fond, couches.toile, couches.poudre, couches.dessus);
  return couches;
}

function demonter() {
  if (!couches) return;
  for (const e of Object.values(couches)) e.remove();
  // Une toile de la taille de l'écran pèse lourd : on la vide en attendant la prochaine.
  for (const t of [couches.toile, couches.poudre]) t.width = t.height = 1;
}

function modele(id: Id, habit: string): Promise<Modele> {
  const cle = id + habit;
  let m = modeles.get(cle);
  if (!m) {
    if (!rendu) return Promise.reject(new Error("pas de 3D ici"));
    m = rendu.charger(adresseVisage(id, habit), undefined, preparerVisage(id, matchMedia("(prefers-reduced-motion: reduce)").matches));
    m.catch(() => modeles.delete(cle));
    modeles.set(cle, m);
  }
  return m;
}

// --- L'horloge ---

type Tache = (dt: number) => void;
type Grain = { sorte: "poussiere" | "papier" | "piece"; x: number; y: number; vx: number; vy: number; g: number; a: number; va: number; r: number; vie: number; t: number; c: string };

let acteurs: Acteur[] = [];
let grains: Grain[] = [];
const taches = new Set<Tache>();
let tourne = 0;
let dernier = 0;
let horloge = 0;
export const maintenant = () => horloge;

function image(t: number) {
  tourne = requestAnimationFrame(image);
  const dt = Math.min(0.05, (t - dernier) / 1000 || 0);
  dernier = t;
  horloge += dt;
  for (const f of [...taches]) f(dt);
  for (const a of acteurs) a.vivre(dt);
  grains = grains.filter((g) => (g.t += dt) < g.vie);
  for (const g of grains) {
    g.vy += g.g * dt;
    g.x += g.vx * dt;
    g.y += g.vy * dt;
    g.a += g.va * dt;
  }
  dessiner();
}

function dessiner() {
  if (!couches) return;
  const l = L();
  const h = H();
  const r = Math.min(devicePixelRatio || 1, 2);
  const lr = Math.round(l * r);
  const hr = Math.round(h * r);
  if (rendu) {
    rendu.effacer(lr, hr, { x: l / 2, y: h / 2, hx: l / 2, hy: h / 2 });
    for (const a of acteurs) {
      if (!a.modele || !a.vu) continue;
      const { angle, jA, jB, penche, regard, taille, flash, teinte } = a;
      rendu.dessiner({ modele: a.modele, proportions: proportions(a.id), x: a.x, y: h - a.y, angle, jA, jB, ecrase: a.ecrase + a.souffle, penche, regard, taille, flash, teinte, humeur: { nom: a.humeur, t: horloge * 1000, parle: horloge < a.parle } });
    }
  }
  if (!pc) return;
  const { poudre } = couches;
  if (poudre.width !== lr || poudre.height !== hr) {
    poudre.width = lr;
    poudre.height = hr;
  }
  pc.setTransform(r, 0, 0, r, 0, 0);
  pc.clearRect(0, 0, l, h);
  for (const g of grains) dessinerGrain(pc, g);
}

function dessinerGrain(c: CanvasRenderingContext2D, g: Grain) {
  const rond = (y: number, r: number, couleur: string) => {
    c.beginPath();
    c.arc(0, y, r, 0, 7);
    c.fillStyle = couleur;
    c.fill();
  };
  c.save();
  c.translate(g.x, g.y);
  c.rotate(g.a);
  c.globalAlpha = Math.min(1, (g.vie - g.t) * 3);
  if (g.sorte === "papier") {
    c.scale(1, Math.cos(g.t * 9 + g.a));
    c.fillStyle = g.c;
    c.fillRect(-g.r, -g.r * 0.6, g.r * 2, g.r * 1.2);
  } else if (g.sorte === "piece") {
    c.scale(Math.max(0.12, Math.abs(Math.cos(g.t * 5 + g.a))), 1);
    rond(0, g.r, "#c78414");
    rond(-g.r * 0.08, g.r * 0.84, "#ffd35c");
    c.fillStyle = "#8a5608";
    c.font = `${g.r * 1.05}px Bungee`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("M", 0, g.r * 0.04);
  } else rond(0, g.r * (1 + g.t * 0.7), g.c);
  c.restore();
}

export const grain = (o: Partial<Grain> & { x: number; y: number }) => grains.push({ sorte: "poussiere", vx: 0, vy: 0, g: 0, a: hasard(0, 6), va: 0, r: 6, vie: 1, t: 0, c: "#fff", ...o });

export function poussiere(x: number, y: number, n = 16, f = 230) {
  const c = document.documentElement.dataset.theme === "sombre" ? "rgb(190 200 206/.5)" : "rgb(255 255 255/.9)";
  for (let i = 0; i < n; i++) grain({ x: x + hasard(-30, 30), y, vx: hasard(-f, f), vy: hasard(-f * 0.6, -20), g: 260, r: hasard(5, 14), vie: hasard(0.4, 0.9), c });
}

const COULEURS = ["#c62a1b", "#f3b72e", "#8f3ff0", "#2f7dd8", "#33a56b", "#fff"];
export function papiers(x: number, y: number, n = 36, f = 420) {
  for (let i = 0; i < n; i++)
    grain({ sorte: "papier", x, y, vx: hasard(-f, f), vy: hasard(-f * 1.3, -f * 0.3), g: 760, va: hasard(-6, 6), r: hasard(4, 8), vie: hasard(1, 1.9), c: COULEURS[i % 6] });
}

// --- Une surprise en cours ---

/** Jetée dans la surprise quand elle est coupée. */
export class Fini extends Error {}

type Propriete = "translate" | "rotate" | "scale" | "visibility" | "transformOrigin" | "overflow" | "overflowX";
const MOUVEMENTS = ["translate", "rotate", "scale"] as const;

let demontage: ReturnType<typeof setTimeout> | undefined;

export class Scene {
  vivant = true;
  readonly dessus: HTMLElement;
  readonly voile: HTMLElement;
  readonly fond: HTMLElement;
  readonly en3D: boolean;
  /** Lancée au clavier : ce qui apparaît à toucher prend la main, et la rend au bouton à la fin. */
  readonly clavier: boolean;
  private attentes = new Set<(e: Fini) => void>();
  private apres: (() => void)[] = [];
  private styles = new Map<HTMLElement, Partial<Record<Propriete, string>>>();

  constructor(readonly bouton: HTMLElement) {
    clearTimeout(demontage);
    const c = monter();
    this.dessus = c.dessus;
    this.voile = c.voile;
    this.fond = c.fond;
    this.en3D = !!rendu;
    this.clavier = bouton.matches(":focus-visible");
    grains = [];
    // Rien de ce qui bouge n'allonge la page, et la colonne laisse sortir ses morceaux (sauf si elle défile).
    const haut = bouton.closest<HTMLElement>(".haut");
    if (haut && ordi() && haut.scrollHeight <= haut.clientHeight + 1) this.style(haut, { overflow: "visible" });
    this.style(document.body, document.documentElement.scrollHeight <= H() + 1 ? { overflow: "hidden" } : { overflowX: "clip" });
    if (!tourne) {
      dernier = performance.now();
      tourne = requestAnimationFrame(image);
    }
    const large = L();
    this.ecouter(window, "resize", () => L() !== large && this.arreter());
  }

  /** Coupe la surprise : tout ce qu'elle attend s'arrête. */
  arreter() {
    this.vivant = false;
    for (const f of [...this.attentes]) f(new Fini());
    this.attentes.clear();
  }

  /** Appelle `f` à chaque image pendant `ms`, avec l'avancement de 0 à 1. */
  faire(ms: number, f: (k: number, dt: number) => void = () => {}, courbe: Courbe = droit): Promise<void> {
    return new Promise((ok, non) => {
      if (!this.vivant) return non(new Fini());
      let t = 0;
      const pas = (dt: number) => {
        t += dt * 1000;
        const k = Math.min(1, t / ms);
        f(courbe(k), dt);
        if (k < 1) return;
        taches.delete(pas);
        this.attentes.delete(jeter);
        ok();
      };
      const jeter = (e: Fini) => {
        taches.delete(pas);
        non(e);
      };
      taches.add(pas);
      this.attentes.add(jeter);
    });
  }
  attendre = (ms: number) => this.faire(ms);

  /** Attend un geste : la valeur donnée à `ok`, ou undefined une fois le délai passé. */
  geste<V>(ms: number, brancher: (ok: (v: V) => void) => void): Promise<V | undefined> {
    return new Promise((ok, non) => {
      if (!this.vivant) return non(new Fini());
      this.attentes.add(non);
      const finir = (v?: V) => {
        this.attentes.delete(non);
        ok(v);
      };
      brancher(finir);
      this.faire(ms).then(
        () => finir(),
        () => {},
      );
    });
  }

  /** Appelle `f` à chaque image jusqu'à la fin de la surprise, ou jusqu'à l'appel de la fonction rendue. */
  toujours(f: Tache): () => void {
    taches.add(f);
    this.apres.push(() => taches.delete(f));
    return () => taches.delete(f);
  }

  /** Change le style d'un élément de la page ; sa valeur d'avant revient à la fin. */
  style(e: HTMLElement, o: Partial<Record<Propriete, string>>) {
    const avant = this.styles.get(e) ?? {};
    this.styles.set(e, avant);
    for (const k of Object.keys(o) as Propriete[]) {
      if (!(k in avant)) avant[k] = e.style[k];
      e.style[k] = o[k]!;
    }
  }
  /** Cache un élément de la page. Rend de quoi le remontrer avant la fin. */
  absent(e: HTMLElement): () => void {
    this.style(e, { visibility: "hidden" });
    return () => {
      e.style.visibility = this.styles.get(e)?.visibility ?? "";
    };
  }
  /** Pose quelque chose par-dessus la page, retiré à la fin. */
  poser<E extends HTMLElement>(e: E, dans: HTMLElement = this.dessus): E {
    dans.append(e);
    return e;
  }
  ensuite(f: () => void) {
    this.apres.push(f);
  }
  ecouter<K extends keyof WindowEventMap>(cible: Window | HTMLElement, type: K, f: (e: WindowEventMap[K]) => void, avant = false) {
    cible.addEventListener(type, f as EventListener, avant);
    this.apres.push(() => cible.removeEventListener(type, f as EventListener, avant));
  }

  /** Une figurine 3D, dans son habit de saison s'il existe. */
  async figurine(id: Id, o: Partial<Acteur> = {}): Promise<Acteur> {
    const habit = id === "dore" || id === "pere-noel" || id.startsWith("c-") ? "" : habitDeSaison();
    // Le bouton s'impatiente tant que la figurine n'est pas là.
    this.bouton.dataset.attend = "";
    const m = await modele(id, habit)
      .catch((e: unknown) => {
        if (!habit) throw e;
        return modele(id, "");
      })
      .finally(() => delete this.bouton.dataset.attend);
    if (!this.vivant) throw new Fini();
    const a = new Acteur(this, id, m);
    Object.assign(a, o);
    acteurs.push(a);
    return a;
  }
  /** Les figurines de derrière d'abord. */
  ranger3D() {
    acteurs.sort((a, b) => a.y - b.y);
  }

  /** Un voile sur toute la page, sous les figurines. */
  voiler(fond: string, ms = 350, melange = "normal") {
    Object.assign(this.voile.style, { background: fond, transition: `opacity ${ms}ms`, mixBlendMode: melange, opacity: "0" });
    void this.voile.offsetWidth;
    this.voile.style.opacity = "1";
  }
  devoiler() {
    this.voile.style.opacity = "0";
  }

  /** Remet la page comme avant : ce qui était encore de travers glisse à sa place. */
  ranger() {
    this.arreter();
    for (const f of this.apres.reverse()) f();
    this.apres = [];
    const rendre = this.clavier && (document.activeElement === document.body || this.dessus.contains(document.activeElement));
    for (const [e, avant] of this.styles) {
      const deplace = MOUVEMENTS.filter((k) => k in avant && e.style[k] !== avant[k]);
      const de = Object.fromEntries(deplace.map((k) => [k, getComputedStyle(e)[k]]));
      for (const k of Object.keys(avant) as Propriete[]) e.style[k] = avant[k]!;
      if (deplace.length) e.animate([de, Object.fromEntries(deplace.map((k) => [k, getComputedStyle(e)[k]]))], { duration: 350, easing: "ease-out" });
    }
    this.styles.clear();
    acteurs = [];
    this.dessus.replaceChildren();
    this.fond.replaceChildren();
    this.devoiler();
    if (rendre) this.bouton.focus();
    // La poussière finit de retomber, puis tout s'en va.
    clearTimeout(demontage);
    demontage = setTimeout(() => {
      cancelAnimationFrame(tourne);
      tourne = 0;
      taches.clear();
      grains = [];
      this.voile.replaceChildren();
      this.voile.removeAttribute("style");
      demonter();
    }, 700);
  }
}

/** La hauteur du haut de la tête, en unités, quand elle n'est pas de 3,2. */
const HAUTEUR: Partial<Record<Id, number>> = { chat: 3.75, gorille: 2.85, nain: 2.02 };

/** Une figurine sur la page : les pieds en (x, y), en pixels depuis le haut à gauche. */
export class Acteur {
  x = L() / 2;
  y = sol();
  taille = T();
  angle = 0;
  jA = 0;
  jB = 0;
  ecrase = 0;
  souffle = 0;
  penche = 0;
  regard = 0;
  vu = true;
  flash = 0;
  teinte: readonly [number, number, number] | undefined = undefined;
  /** Le retire de la scène avant la fin. */
  partir() {
    this.taire();
    acteurs = acteurs.filter((a) => a !== this);
  }
  /** Devient une autre figurine, sur place. */
  devenir(a: Acteur) {
    [this.id, a.id] = [a.id, this.id];
    [this.modele, a.modele] = [a.modele, this.modele];
  }
  /** Ce que dit son visage, et jusqu'à quand il parle. */
  humeur: NomExpression = "neutre";
  parle = 0;
  /** Cadence des pas ; zéro à l'arrêt. */
  marche = 0;
  /** Où poser la bulle, si ce n'est pas au-dessus de la tête. */
  tete: [number, number] | null = null;
  private phase = 0;
  private graine = hasard(0, 9);
  private bulle: HTMLElement | null = null;

  constructor(
    private c: Scene,
    public id: Id,
    public modele: Modele,
  ) {}

  vivre(dt: number) {
    this.souffle = Math.sin(horloge * 3.1 + this.graine) * 0.012;
    if (this.marche) {
      this.phase += dt * this.marche;
      this.jA = Math.sin(this.phase) * 0.85;
      this.jB = -this.jA;
    }
    if (this.bulle) this.placerBulle(this.bulle);
  }
  /** Sa hauteur, en unités. */
  get stature() {
    return this.id.startsWith("c-") ? this.modele.haut - this.modele.bas : (HAUTEUR[this.id] ?? 3.2);
  }
  haut() {
    return this.y - this.taille * this.stature;
  }
  private placerBulle(b: HTMLElement) {
    const [x, y] = this.tete ?? [this.x, this.haut()];
    placerBulle(b, x, y - 12);
  }
  dire(phrase: string, classe = "") {
    this.taire();
    const texte = phrase.replace(/ (?=[?!:;…])/g, "\u00a0");
    this.parle = horloge + 0.25 + texte.length * 0.055;
    this.bulle = this.c.poser(el(`bi-bulle ${classe}`, `${texte}<i></i>`));
    this.placerBulle(this.bulle);
  }
  taire() {
    this.bulle?.remove();
    this.bulle = null;
  }

  /** Marche ou court jusqu'à x, à tant de pixels par seconde, tournée vers sa route. */
  async aller(x: number, vitesse: number, cadence = 11) {
    const x0 = this.x;
    const a0 = this.angle;
    const sens = Math.sign(x - x0);
    let t = 0;
    this.marche = cadence;
    await this.c.faire((Math.abs(x - x0) / vitesse) * 1000, (k, dt) => {
      t += dt;
      this.x = mix(x0, x, k);
      this.angle = mix(a0, sens * 1.15, Math.min(1, t * 6));
      this.penche = -sens * 0.06;
    });
    this.marche = this.jA = this.jB = this.penche = 0;
  }
  tourner(a: number, ms = 260) {
    const a0 = this.angle;
    return this.c.faire(ms, (k) => (this.angle = mix(a0, a, k)), doux);
  }
  async sauter(h: number, ms = 420) {
    const y = this.y;
    await this.c.faire(90, (k) => (this.ecrase = -0.16 * k));
    await this.c.faire(ms, (k) => {
      this.y = y - 4 * h * k * (1 - k);
      this.ecrase = 0.1 * (1 - k);
    });
    this.y = y;
    await this.c.faire(140, (k) => (this.ecrase = -0.16 * (1 - k)));
  }
}

/** La taille d'une bulle, mesurée une fois par texte. */
const bulles = new WeakMap<HTMLElement, { texte: string | null; l: number; h: number }>();
function tailleBulle(b: HTMLElement) {
  let t = bulles.get(b);
  if (!t || t.texte !== b.textContent) bulles.set(b, (t = { texte: b.textContent, l: b.offsetWidth, h: b.offsetHeight }));
  return t;
}

/** Place une bulle au-dessus d'un point, sans sortir de l'écran ; sa pointe reste sur le point. */
function placerBulle(b: HTMLElement, x: number, y: number) {
  const { l, h } = tailleBulle(b);
  const g = borne(x - l / 2, 10, L() - l - 10);
  b.style.transform = `translate(${g}px,${Math.max(8, y - h)}px)`;
  b.style.setProperty("--pointe", `${borne(x - g, 20, l - 20)}px`);
}

/** Une bulle au-dessus d'un point : c'est le bouton qui parle. */
export function bulleA(c: Scene, x: number, y: number, texte: string): HTMLElement {
  const b = c.poser(el("bi-bulle", `${texte}<i></i>`));
  placerBulle(b, x, y - 14);
  return b;
}
export function surLeBouton(c: Scene, texte: string): HTMLElement {
  const r = c.bouton.getBoundingClientRect();
  return bulleA(c, r.left + r.width / 2, r.top, texte);
}

// --- Les morceaux de la page ---

/** Les morceaux visibles de la page : ce que les surprises secouent, soulèvent ou penchent. */
export function blocs(): HTMLElement[] {
  const menu = tous(`.menu>a,.barre.fixe>a,.logo,${ordi() ? ".carte-compte" : ".carte-compte>*"}`);
  const accueil = trouver(".accueil");
  if (accueil) return [...menu, ...tous(".affiche,.ticket,.carrousel-jeux>li", accueil)];
  const main = trouver("main");
  return main ? [...menu, ...decouper(main)] : menu;
}

/** Sur une autre page que l'accueil : on ouvre les grands contenants jusqu'à trouver des morceaux de taille raisonnable. */
function decouper(e: HTMLElement): HTMLElement[] {
  const l: HTMLElement[] = [];
  for (const f of e.children) {
    if (!(f instanceof HTMLElement) || l.length > 40) continue;
    const { display, position } = getComputedStyle(f);
    if (display === "none" || position === "fixed") continue;
    if (display === "contents") l.push(...decouper(f));
    else if (visible(f)) {
      const r = f.getBoundingClientRect();
      const grand = r.width * r.height > L() * H() * 0.3;
      if (grand && f.childElementCount > 1 && !f.matches(".affiche")) l.push(...decouper(f));
      else if (!display.startsWith("inline")) l.push(f);
    }
  }
  return l;
}

/** Le plus grand morceau de la page : l'affiche sur l'accueil, la loge sur le profil. */
export function grandBloc(): HTMLElement | null {
  const affiche = trouver(".affiche,.loge");
  if (affiche) return affiche;
  const aire = (e: HTMLElement) => e.offsetWidth * e.offsetHeight;
  return blocs().sort((a, b) => aire(b) - aire(a))[0] ?? null;
}

/** Une secousse : tout saute, plus fort près du choc, puis se repose. `sauf` garde sa rotation (l'affiche qui pend). */
export function secouer(c: Scene, x: number, y: number, force = 1, sauf?: HTMLElement) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const l = blocs().map((e) => {
    const r = e.getBoundingClientRect();
    const d = Math.hypot(r.left + r.width / 2 - x, r.top + r.height / 2 - y);
    return { e, h: force * 58 * Math.exp(-d / 620) * hasard(0.8, 1.2), a: hasard(-4, 4) * force, retard: d / 2600 };
  });
  for (const b of l) c.style(b.e, b.e === sauf ? { translate: "0 0" } : { translate: "0 0", rotate: "0deg" });
  let t = 0;
  const fin = c.toujours((dt) => {
    t += dt;
    let reste = false;
    for (const b of l) {
      const u = t - b.retard;
      const k = u < 0 ? 0 : Math.exp(-u * 4.2);
      if (u < 0 || k > 0.01) reste = true;
      b.e.style.translate = `0 ${-Math.abs(Math.sin(u * 8)) * b.h * k}px`;
      if (b.e !== sauf) b.e.style.rotate = `${Math.sin(u * 13) * b.a * k}deg`;
    }
    if (reste) return;
    fin();
    for (const b of l) {
      b.e.style.translate = "";
      if (b.e !== sauf) b.e.style.rotate = "";
    }
  });
}

/** Une doublure du bouton, libre de bouger sur la page ; l'original se cache pendant ce temps. `vivante` : des yeux et des pattes. */
export class Doublure {
  readonly e: HTMLButtonElement;
  readonly l: number;
  readonly h: number;
  readonly chez: { x: number; y: number };
  x: number;
  y: number;
  a = 0;
  s = 1;
  private revoir: () => void;

  constructor(c: Scene, vivante = false) {
    const r = c.bouton.getBoundingClientRect();
    this.l = c.bouton.offsetWidth;
    this.h = this.l * 0.835;
    this.chez = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    this.x = this.chez.x;
    this.y = this.chez.y;
    this.e = c.poser(el(`bi-double${vivante ? " vivant" : ""}`, `${vivante ? '<span class="bi-pattes"></span>' : ""}${DESSIN}`, "button"));
    this.e.type = "button";
    this.e.dataset.son = "aucun";
    this.e.setAttribute("aria-label", "Le bouton");
    this.e.style.width = `${this.l}px`;
    this.revoir = c.absent(c.bouton);
    if (c.clavier && vivante) this.e.focus();
    this.poser();
  }
  poser() {
    this.e.style.transform = `translate(${this.x - this.l / 2}px,${this.y - this.h / 2}px) rotate(${this.a}deg) scale(${this.s})`;
  }
  /** Le vrai bouton reprend sa place. */
  montrer() {
    this.revoir();
    this.e.remove();
  }
}

export const DESSIN =
  '<span class="bi-corps"><img class="bi-leve" src="menu/bouton-haut.webp" alt="" draggable="false"><img class="bi-enfonce" src="menu/bouton-bas.webp" alt="" draggable="false"></span>';
