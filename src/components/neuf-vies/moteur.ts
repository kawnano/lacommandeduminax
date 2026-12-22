/**
 * Les neuf vies : la boucle. Elle fait avancer les règles (src/lib/neuf-vies/), dessine la scène, lit le clavier et les pouces,
 * et écrit le haut de l'écran à chaque image. React (NeufVies.tsx) tient les écrans ; ici, rien ne le fait redessiner.
 */
import { dejaVu, marquerVu } from "@/components/jeux/aide";
import { actionAppuyee, actionDe, lireTouche, touchesDe } from "@/components/jeux/touches";
import { deverrouiller } from "@/components/son/moteur";
import type { Montee } from "@/lib/neuf-vies/classement";
import { Partie, PAS, type Evenement } from "@/lib/neuf-vies/jeu";
import { QUARTIERS, R } from "@/lib/neuf-vies/parcours";
import { creerScene, VOISINS, type Scene } from "./scene";
import { jouerSon } from "./sons";

export type Ecran = "accueil" | "jeu" | "pause" | "fin";
/** Le record de quelqu'un : une guirlande dans la ville, et son nom au bord de l'écran. */
export type Record9 = { cle: string; hauteur: number };
/** Ce que la première partie explique, au moment où ça sert. */
export type Conseil = "saut" | "elan" | "mur" | "fragile" | "savate" | "perdue";
/** Ce que la démo de l'accueil est en train de montrer. */
export type Legende = "saut" | "mur" | "store" | "fumee" | "sardine" | "allume";

type Suivi = {
  surEcran: (e: Ecran) => void;
  surFin: (m: Montee) => void;
  surConseil: (c: Conseil | null) => void;
  surLegende: (l: Legende | null) => void;
  /** L'appareil ne sait pas dessiner en 3D. */
  surPanne: () => void;
};
export type Moteur = { jouer: () => void; accueil: () => void; pause: () => void; reprendre: () => void; records: (l: Record9[]) => void; arreter: () => void };

/** Les voisins réveillés, dans l'ordre de VOISINS. */
const PHRASES = [
  ["Y en a qui dorment !", "Chut !"],
  ["Tu sais qui je suis ?", "Encore toi ?"],
  ["Oh, ça va le bruit ?", "File d'ici !"],
  ["Est-ce que tu as une tour ?", "Pas sur mon toit !"],
];
const LEGENDES: readonly string[] = ["saut", "mur", "store", "fumee", "sardine", "allume"] satisfies Legende[];
/** Combien de temps un conseil reste, en secondes de jeu. */
const DUREE_CONSEIL = { saut: 6, elan: 5, mur: 4, fragile: 3, savate: 3.2, perdue: 4 } satisfies Record<Conseil, number>;

/** Tous les combien de mètres on fête la montée. */
const PALIER = 25;

type Bulle = { el: HTMLElement; ou: () => [number, number, number]; t: number; d: number };
type Pouce = "g" | "d" | "saut";

export function demarrerMoteur(jeu: HTMLElement, suivi: Suivi): Moteur {
  const piece = <E extends HTMLElement = HTMLElement>(nom: string) => jeu.querySelector<E>(`[data-r="${nom}"]`)!;
  const [cadre, haut, vies, jauge, nSardines, bullesEl, quartierEl, repereEl, commandes] = ["cadre", "haut", "vies", "sardines", "n-sardines", "bulles", "quartier", "reperes", "commandes"].map((n) => piece(n));
  const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;

  let scene: Scene | null = null;
  let toile: HTMLCanvasElement | null = null;
  let partie = new Partie(3, { demo: true });
  let ecran: Ecran = "accueil";
  let arrete = false;
  let anime = 0;
  let dernier = 0;
  let reste = 0;
  let finDans = 0;
  let qualite = Math.min(2, devicePixelRatio || 1);
  let moyenne = 12;
  let mesurees = 0;
  /** L'appareil a déjà peiné : on économise aussi les ombres. */
  let ralenti = false;
  /** L'accueil montre une seule image de la démo : mouvements réduits, ou appareil qui ne suivrait pas (`?ville3d` la garde animée). */
  let immobile = calme;
  let figee = true;
  let bulles: Bulle[] = [];
  let records: Record9[] = [];
  const passes = new Set<string>();
  /** L'élan a déjà été au maximum pendant cette montée. */
  let plein = false;
  let conseilT = 0;
  let legendeT = 0;
  let legende: string | null = null;
  const cmd = { x: 0, saut: false };
  const tenues = new Set<string>();
  const doigts = new Map<number, Pouce>();

  /* ---------- La scène ---------- */
  /** Une toile neuve à chaque fois : un contexte 3D rendu (page quittée) ou perdu (téléphone en veille) ne se reprend pas. */
  function monter() {
    scene?.detruire();
    toile?.remove();
    toile = document.createElement("canvas");
    toile.className = "nv-toile";
    scene = creerScene(toile);
    if (!scene) {
      toile = null;
      suivi.surPanne();
      return;
    }
    cadre.append(toile);
    if (scene.logiciel && !ralenti && !new URLSearchParams(location.search).has("ville3d")) {
      ralenti = true;
      qualite = 0.5;
      figer();
    }
    mesurer();
    installer();
    const s = scene;
    // Le Chat d'abord ; les voisins ensuite, l'un après l'autre : on ne les croise qu'en montant.
    void (async () => {
      for (const id of ["chat", ...VOISINS] as const) {
        if (arrete || s !== scene) return;
        await s.charger(id).catch(() => {});
        if (id === "chat") jeu.dataset.pret = "";
        figee = false;
      }
    })();
  }
  /** La partie du moment posée dans la scène, tout de suite à sa place. */
  function installer() {
    scene?.nouvelle(partie, ecran === "accueil" ? [] : records.map((r) => ({ y: r.hauteur })));
    scene?.rendre(0, { fixe: true });
    figee = false;
  }
  function mesurer() {
    const l = jeu.clientWidth,
      h = jeu.clientHeight;
    if (!l || !h) return;
    scene?.taille(Math.round(l * qualite), Math.round(h * qualite));
    jeu.toggleAttribute("data-large", l / h > 0.85);
    figee = false;
  }

  /* ---------- Les écrans ---------- */
  function aller(e: Ecran) {
    ecran = e;
    suivi.surEcran(e);
  }
  function nettoyer() {
    for (const b of bulles) b.el.remove();
    bulles = [];
    quartierEl.removeAttribute("data-vu");
    suivi.surConseil(null);
    suivi.surLegende(null);
    conseilT = legendeT = finDans = reste = 0;
    legende = null;
    tenues.clear();
    doigts.clear();
    commander();
  }
  /** La démo sans mouvement : une seule image, un peu plus haut dans la ville. */
  function monterUnPeu() {
    for (let i = 0; i < 9 / PAS && partie.t < 9; i++) partie.pas(PAS, cmd);
    partie.evts = [];
  }
  function figer() {
    immobile = true;
    figee = false;
    if (ecran !== "accueil") return;
    monterUnPeu();
    suivi.surLegende(null);
  }
  function accueil() {
    partie = new Partie(3 + Math.floor(Math.random() * 40) * 7919, { demo: true });
    if (immobile) monterUnPeu();
    aller("accueil");
    nettoyer();
    installer();
  }
  function jouer() {
    deverrouiller();
    partie = new Partie(Math.floor(Math.random() * 1e9));
    passes.clear();
    plein = false;
    haut.parentElement!.removeAttribute("data-palier");
    aller("jeu");
    nettoyer();
    installer();
    ecrit = {};
    ecrire();
    dire("Habiboo !", () => [partie.c.x, partie.c.y + 2.5, 0], 1.8);
    conseiller("saut");
  }
  const pause = () => {
    if (ecran !== "jeu" || finDans) return;
    tenues.clear();
    doigts.clear();
    commander();
    aller("pause");
  };
  const reprendre = () => {
    if (ecran === "pause") aller("jeu");
  };

  /* ---------- Le haut de l'écran ---------- */
  let ecrit: { h?: number; v?: number; s?: number } = {};
  function ecrire() {
    if (ecrit.h !== partie.haut) {
      // Tous les 25 m, les mètres bondissent.
      if (Math.floor(partie.haut / PALIER) > Math.floor((ecrit.h ?? 0) / PALIER)) {
        jouerSon("palier");
        haut.parentElement!.removeAttribute("data-palier");
        void haut.offsetWidth;
        haut.parentElement!.dataset.palier = "";
      }
      haut.textContent = String((ecrit.h = partie.haut));
    }
    if (ecrit.v !== partie.vies) {
      ecrit.v = partie.vies;
      [...vies.children].forEach((e, i) => e.toggleAttribute("data-perdue", i >= partie.vies));
      vies.setAttribute("aria-label", partie.vies > 1 ? `${partie.vies} vies` : `${partie.vies} vie`);
    }
    if (ecrit.s !== partie.sardines) {
      ecrit.s = partie.sardines;
      jauge.style.setProperty("--v", String(partie.sardines / 10));
      nSardines.textContent = String(partie.sardines);
    }
  }
  function dire(texte: string, ou: Bulle["ou"], d = 1.6, nom = "nv-bulle") {
    const el = document.createElement("div");
    el.className = nom;
    el.textContent = texte;
    bullesEl.append(el);
    bulles.push({ el, ou, t: 0, d });
  }
  /** Une seule fois sur cet appareil. */
  const dits = new Set<Conseil>();
  function conseiller(c: Conseil) {
    if (dits.has(c)) return;
    dits.add(c);
    if (dejaVu(`neuf:${c}`)) return;
    marquerVu(`neuf:${c}`);
    conseilT = DUREE_CONSEIL[c];
    suivi.surConseil(c);
  }
  /** Les bulles suivent celui qui parle ; les noms des amis restent à la hauteur de leur record. */
  function placer() {
    if (!scene) return;
    const l = jeu.clientWidth,
      h = jeu.clientHeight;
    for (const b of bulles) {
      const [x, y] = scene.projeter(...b.ou(), l, h),
        w = b.el.offsetWidth / 2 + 8;
      b.el.style.transform = `translate(${Math.max(w, Math.min(l - w, x))}px,${y}px) translate(-50%,-100%)`;
      b.el.toggleAttribute("data-parti", b.t > b.d);
    }
    if (ecran === "accueil") return;
    const occupe = [-99, -99];
    for (const li of repereEl.children as HTMLCollectionOf<HTMLElement>) {
      const y = Number(li.dataset.y),
        cle = li.dataset.cle!,
        py = scene.projeter(0, y + 0.3, -1.2, l, h)[1];
      if (!passes.has(cle) && ecran === "jeu" && partie.haut >= y) {
        passes.add(cle);
        jouerSon("depasse");
      }
      li.toggleAttribute("data-passe", passes.has(cle));
      if (py < 96 || py > h) {
        li.style.visibility = "hidden";
        continue;
      }
      // À droite, sauf si un voisin y a sa fenêtre ou si un autre nom y est déjà.
      let cote = partie.p.savates.some((s) => s.x > 0 && Math.abs(s.y + 1 - y) < 3) ? 0 : 1;
      if (Math.abs(occupe[cote] - py) < 40) cote = 1 - cote;
      const libre = Math.abs(occupe[cote] - py) >= 40;
      if (libre) occupe[cote] = py;
      li.style.visibility = libre ? "visible" : "hidden";
      li.toggleAttribute("data-gauche", cote === 0);
      li.style.transform = `translateY(${py}px) translateY(-50%)`;
    }
  }

  /* ---------- Ce qui arrive dans la partie ---------- */
  function vivre(e: Evenement) {
    scene?.evenement(e);
    if (ecran === "accueil") {
      if (LEGENDES.includes(e.type) && legendeT <= 0 && legende !== e.type) {
        legende = e.type;
        legendeT = 2;
        suivi.surLegende(e.type as Legende);
      }
      return;
    }
    jouerSon(e.type, e.type === "sardine" || e.type === "elan" ? e.n : e.type === "pose" ? e.force : 0);
    switch (e.type) {
      case "pose":
        if (partie.haut >= 6) conseiller("elan");
        return;
      case "elan":
        if (e.n < 2) return;
        if (e.n === R.elanMax && !plein) {
          plein = true;
          return dire("Habiboo !", () => [partie.c.x, partie.c.y + 2.5, 0], 1.2);
        }
        if (e.n < R.elanMax) dire(`×${e.n}`, () => [e.x, e.y + 2.3, 0], 0.4, "nv-elan");
        return;
      case "griffe":
        return conseiller("mur");
      case "craque":
        return conseiller("fragile");
      case "allume": {
        conseiller("savate");
        const l = PHRASES[e.s.qui],
          { x, y } = e.s;
        return dire(l[Math.floor(Math.random() * l.length)], () => [x, y + 2.5, -1], 1.7);
      }
      case "perdue":
        if (e.vies === R.vies - 1) conseiller("perdue");
        navigator.vibrate?.(60);
        return;
      case "vie":
        return dire("Une vie de plus", () => [partie.c.x, partie.c.y + 2.6, 0], 1.5);
      case "quartier":
        quartierEl.textContent = QUARTIERS[e.q].nom;
        quartierEl.removeAttribute("data-vu");
        void quartierEl.offsetWidth;
        quartierEl.dataset.vu = "";
        return;
      case "fin":
        // La brume se referme avant que le résultat n'arrive.
        finDans = 0.9;
    }
  }

  function image(dt: number) {
    if (ecran === "pause" || ecran === "fin" || (immobile && ecran === "accueil")) {
      // Rien ne bouge : on ne redessine que si l'écran a changé de taille ou si une figurine vient d'arriver.
      if (!figee) {
        figee = true;
        scene?.rendre(0, { fixe: true });
        placer();
      }
      return;
    }
    reste += dt;
    while (reste >= PAS) {
      partie.pas(PAS, cmd);
      reste -= PAS;
    }
    const evts = partie.evts;
    partie.evts = [];
    evts.forEach(vivre);
    if (ecran === "accueil") {
      if (legendeT > 0 && (legendeT -= dt) <= 0) suivi.surLegende(null);
      if (partie.t > 55) return accueil();
    } else {
      ecrire();
      if (conseilT > 0 && (conseilT -= dt) <= 0) suivi.surConseil(null);
    }
    for (const b of bulles) b.t += dt;
    bulles = bulles.filter((b) => b.t < b.d + 0.25 || (b.el.remove(), false));
    scene?.rendre(dt, { econome: ralenti });
    placer();
    if (finDans > 0 && (finDans -= dt) <= 0) {
      suivi.surConseil(null);
      aller("fin");
      suivi.surFin({ hauteur: partie.haut, sardines: partie.totalSardines, duree: Math.floor(partie.t) });
    }
  }
  function boucle(t: number) {
    if (arrete) return;
    anime = requestAnimationFrame(boucle);
    const brut = (t - dernier) / 1000;
    dernier = t;
    if (scene?.perdue()) return monter();
    // La finesse de l'image baisse toute seule si l'appareil peine ; les 20 premières images (tout se prépare) ne comptent pas.
    if ((ecran === "jeu" || ecran === "accueil") && brut < 0.5 && ++mesurees > 20) {
      moyenne += (brut * 1000 - moyenne) * 0.05;
      // Un écran très fin passe d'abord à une finesse normale : la fluidité compte plus que les détails.
      if ((moyenne > 19.5 && qualite > 1) || (moyenne > 24 && (!ralenti || qualite > 0.5))) {
        ralenti ||= moyenne > 24;
        qualite = Math.max(qualite > 1 ? 1 : 0.5, qualite - 0.35);
        moyenne = 14;
        mesurees = 0;
        mesurer();
      } else if (moyenne > 70 && !immobile) figer();
    }
    // Même si l'appareil peine, le jeu garde sa vitesse.
    image(Math.min(0.1, brut));
  }

  /* ---------- Le clavier et les pouces ---------- */
  const pouces = { g: piece("p-g"), d: piece("p-d"), saut: piece("p-saut") };
  function commander() {
    const tient = (a: Pouce) => tenues.has(a) || [...doigts.values()].includes(a);
    cmd.x = Number(tient("d")) - Number(tient("g"));
    cmd.saut = tient("saut");
    for (const a of ["g", "d", "saut"] as const) pouces[a].toggleAttribute("data-appuye", tient(a));
  }
  const enBas = (e: KeyboardEvent) => {
    if (e.key === "Escape" && !document.querySelector("dialog[open]")) return ecran === "jeu" ? pause() : reprendre();
    const a = actionAppuyee("neuf", e);
    if (!a || (ecran !== "jeu" && ecran !== "pause")) return;
    if (a === "pause") {
      if (!e.repeat) (ecran === "jeu" ? pause : reprendre)();
      return;
    }
    if (ecran !== "jeu") return;
    e.preventDefault();
    jeu.dataset.clavier = "";
    tenues.add(a);
    commander();
  };
  const enHaut = (e: KeyboardEvent) => {
    const a = actionDe("neuf", touchesDe("neuf"), lireTouche(e));
    if (a && tenues.delete(a)) commander();
  };
  /** Le pouce gauche glisse d'une flèche à l'autre sans se lever ; toute la moitié droite saute. */
  const zone = (e: PointerEvent): Pouce => {
    const r = jeu.getBoundingClientRect(),
      x = e.clientX - r.left;
    if (x > r.width * 0.55) return "saut";
    return x < (pouces.g.getBoundingClientRect().right + pouces.d.getBoundingClientRect().left) / 2 - r.left ? "g" : "d";
  };
  const poser = (e: PointerEvent) => {
    if (ecran !== "jeu") return;
    e.preventDefault();
    try {
      commandes.setPointerCapture(e.pointerId);
    } catch {
      /* le doigt est déjà relevé : son « pointerup » suit */
    }
    doigts.set(e.pointerId, zone(e));
    commander();
  };
  const glisser = (e: PointerEvent) => {
    const avant = doigts.get(e.pointerId);
    if (!avant || avant === "saut") return;
    const z = zone(e);
    doigts.set(e.pointerId, z === "saut" ? "d" : z);
    commander();
  };
  const lever = (e: PointerEvent) => {
    if (doigts.delete(e.pointerId)) commander();
  };
  const toucher = (e: PointerEvent) => {
    if (e.pointerType === "touch") delete jeu.dataset.clavier;
  };
  const cacher = () => {
    if (document.hidden) pause();
  };
  const sansMenu = (e: Event) => e.preventDefault();
  const observe = new ResizeObserver(mesurer);

  const fin = new AbortController();
  const o = { signal: fin.signal };
  addEventListener("keydown", enBas, o);
  addEventListener("keyup", enHaut, o);
  addEventListener("blur", pause, o);
  document.addEventListener("visibilitychange", cacher, o);
  jeu.addEventListener("contextmenu", sansMenu, o);
  jeu.addEventListener("pointerdown", toucher, { ...o, capture: true });
  commandes.addEventListener("pointerdown", poser, o);
  commandes.addEventListener("pointermove", glisser, o);
  for (const n of ["pointerup", "pointercancel", "lostpointercapture"] as const) commandes.addEventListener(n, lever, o);
  observe.observe(jeu);

  accueil();
  monter();
  anime = requestAnimationFrame((t) => {
    dernier = t;
    boucle(t);
  });

  return {
    jouer,
    accueil,
    pause,
    reprendre,
    records: (l) => {
      records = l;
    },
    arreter: () => {
      arrete = true;
      cancelAnimationFrame(anime);
      fin.abort();
      observe.disconnect();
      for (const b of bulles) b.el.remove();
      scene?.detruire();
      toile?.remove();
      delete jeu.dataset.pret;
    },
  };
}
