/** Branche chaque secret sur le geste qui le déclenche, dans une copie des vraies pages du site. */
import { deverrouiller } from "@/components/son/moteur";
import { arreter as arreterBouton, lancer } from "@/components/bouton-inutile/lancer";
import { aller, arreter, calme, choisirHeure, estNuit, finirLaNuit, jouer, laPage, laScene, montrerDoigt, note, occupe, ordi, pageDe, quandCestFini, quandLaPageChange, son, trouve, trouver, type Page, type Scene } from "./noyau";
import * as A from "./accueil";
import * as D from "./dates";
import { code } from "./jeux";
import { cavale } from "./jeux";
import { sousSol } from "./dessous";
import { porte, type Visite } from "./bazar";
import * as Loge from "./loge";
import { bouc } from "./bouc";
import { rideau } from "./rideau";
import { meriteDe, peutPartir, type Automatique, type Resultat } from "./quand";

type Secret = { page: Page; jouer: () => void };
const scene = (id: string, page: Page, f: (c: Scene) => Promise<void>, ancre?: () => HTMLElement | null): Secret => ({ page, jouer: () => void jouer(id, f, ancre?.()) });
const bi = () => trouver(".bi");
/** Ce qui part tout seul se passe d'un toucher, n'importe où ; le toucher garde son effet sur la page. Sur le site : une fois par jour au plus. */
const passable = (f: (c: Scene) => Promise<void>) => (c: Scene) => {
  c.ecouter(window, "pointerdown", () => setTimeout(arreter), true);
  return f(c);
};
const visiter = (v: Visite) => scene("porte", "bazar", (c) => porte(c, v));
const mot = (m: string) => scene(m === "IMPOTS" ? "codes" : `code-${m}`, "jeux", (c) => code(c, m));

/** Ce que « Montrer » lance. */
const SECRETS: Record<string, Secret> = {
  toucher: { page: "profil", jouer: () => void Loge.montrerPatience() },
  bouder: { page: "profil", jouer: () => void Loge.montrerBouderie() },
  attraper: { page: "profil", jouer: () => void Loge.montrerLancer() },
  compagnon: { page: "profil", jouer: () => void Loge.montrerTour() },
  nuit: { page: "profil", jouer: () => void Loge.montrerReveil() },
  visite: { page: "profil", jouer: () => void Loge.montrerVisite() },
  bouc: scene("bouc", "accueil", bouc),
  rideau: scene("rideau", "jungles", rideau),
  soleil: scene("soleil", "accueil", A.soleil, bi),
  guirlande: scene("guirlande", "accueil", A.guirlande),
  neige: scene("neige", "accueil", A.neige),
  tetes: scene("tetes", "accueil", A.tetes),
  piece: scene("piece", "accueil", A.piece),
  rouge: scene("rouge", "accueil", A.rouge, bi),
  condoleances: scene("condoleances", "accueil", passable(A.condoleances)),
  tapis: scene("tapis", "accueil", passable(A.tapis)),
  apparition: scene("apparition", "accueil", A.apparition),
  somnambule: scene("somnambule", "accueil", async (c) => {
    document.documentElement.setAttribute("data-nuit", "");
    c.ensuite(finirLaNuit);
    await D.somnambule(c);
  }),
  souris: scene("souris", "accueil", A.souris),
  cavale: scene("cavale", "jeux", cavale),
  codes: mot("IMPOTS"),
  "sous-sol": scene("sous-sol", "jeux", sousSol),
  porte: scene("porte", "bazar", porte),
  "porte:entrer": visiter("entrer"),
  "porte:coffre": visiter("coffre"),
  "porte:bouton": visiter("o-bouton"),
  "porte:oeuf": visiter("o-oeuf"),
  avril: scene("avril", "jeux", D.avril),
  impots: scene("impots", "accueil", D.impots),
};

/** Après « Montrer », le geste à faire, si ça se joue : où appuyer, et jusqu'où tirer. */
const GESTES: Record<string, [string, string?, number?]> = { tetes: [".tete-balle:last-of-type", ".panier"], guirlande: [".lampe.appelle"], rouge: [".interdit"], neige: [".banc", undefined, 90], "sous-sol": [".dessous .roue"], rideau: [".rideau .pan", ".rideau .miroir"] };
let aide = 0;
function aider(id: string) {
  clearTimeout(aide);
  const g = GESTES[id];
  if (!g) return;
  const attendre = (reste: number) => {
    aide = window.setTimeout(() => {
      const de = document.querySelector(g[0]);
      const c = laScene();
      if (!c || !reste) return;
      if (!de) return attendre(reste - 1);
      montrerDoigt(c, de, g[1] ? (document.querySelector(g[1]) ?? undefined) : undefined, g[2]).catch(() => {});
      if (reste > 5) attendre(5);
    }, 1900);
  };
  attendre(8);
}
addEventListener("pointerdown", () => clearTimeout(aide), true);

function montrer(id: string) {
  arreterBouton();
  const s = id.startsWith("code:") ? mot(id.slice(5)) : SECRETS[id];
  if (!s) return;
  if (id === "nuit") choisirHeure(3.2);
  const change = laPage() !== s.page;
  if (change || (id === "nuit" && s.page === "profil")) aller(s.page);
  setTimeout(s.jouer, change ? 450 : 60);
  aider(id);
}

// --- Ce qui part tout seul : une fois par jour, et jamais quand on préfère moins de mouvement ---

const memoire = (() => {
  try {
    localStorage.getItem("minax:secrets");
    return localStorage;
  } catch {
    return { getItem: () => null, setItem: () => {} };
  }
})();
function partirSeul(id: Automatique) {
  if (calme() || occupe() || !peutPartir(id, new Date(), memoire)) return false;
  SECRETS[id].jouer();
  return true;
}

// --- Les gestes, comme sur le site ---

// Tirer un pan du rideau, sur l'affiche de The Jungles : ses bords, dans sa moitié haute.
let pan: { x: number; y: number } | null = null;
let tirage = false;
addEventListener("pointerdown", (e) => {
  tirage = false;
  const a = laPage() === "accueil" || laPage() === "jungles" ? trouver(".affiche") : null;
  if (!a || occupe()) return;
  const r = a.getBoundingClientRect();
  const u = (e.clientX - r.left) / r.width;
  const v = (e.clientY - r.top) / r.height;
  if (v > 0.06 && v < 0.6 && ((u > 0 && u < 0.2) || (u > 0.8 && u < 1))) pan = { x: e.clientX, y: e.clientY };
});
addEventListener("pointermove", (e) => {
  if (!pan || Math.abs(e.clientX - pan.x) < 46 || Math.abs(e.clientX - pan.x) < Math.abs(e.clientY - pan.y)) return;
  pan = null;
  tirage = true;
  if (!occupe()) void jouer("rideau", rideau);
});
for (const n of ["pointerup", "pointercancel"]) addEventListener(n, () => (pan = null));
// Tirer n'est pas appuyer : le lien sous le doigt ne s'ouvre pas.
addEventListener("click", (e) => tirage && ((tirage = false), e.preventDefault(), e.stopPropagation()), true);
addEventListener("dragstart", (e) => e.preventDefault());

let dernier = performance.now();
let compte = 0;
const encore = (n: number, ms: number) => {
  const t = performance.now();
  compte = t - dernier < ms ? compte + 1 : 1;
  dernier = t;
  return compte >= n;
};

let appuisViolets = 0;
document.addEventListener("click", (e) => {
  const cible = e.target as Element;
  const violet = cible.closest<HTMLElement>(".bi");
  if (violet) {
    arreter();
    // Sur le site : au centième appui. Ici, au quatrième.
    if (++appuisViolets % 4 === 0 && laPage() === "accueil") return SECRETS.rouge.jouer();
    void lancer(violet).then(() => laPage() === "profil" && Loge.entrer());
    return;
  }
  const lien = cible.closest("a");
  if (lien) {
    e.preventDefault();
    if (lien.matches(".logo")) {
      if (encore(5, 450)) {
        compte = 0;
        if (laPage() !== "accueil") aller("accueil");
        return SECRETS.tetes.jouer();
      }
      if (laPage() !== "accueil") aller("accueil");
      return;
    }
    if (longAppui) return;
    if (lien.matches('[data-jeu="course"]') && laPage() === "jeux" && !occupe()) return SECRETS.cavale.jouer();
    const p = pageDe(lien.getAttribute("href") ?? "");
    if (p && !(p === laPage() && occupe())) {
      if (p !== laPage()) son("toucher");
      aller(p);
    }
    return;
  }
  // Trois coups sur l'enseigne du Bazar.
  const enseigne = cible.closest<HTMLElement>(".bazar-etal>header");
  if (enseigne && !occupe()) {
    note(170, 0, 0.09, 0.3, { forme: "square", vers: 80, filtre: [800, 300] });
    enseigne.animate([{ rotate: "0deg" }, { rotate: "-1.6deg" }, { rotate: "0deg" }], 140);
    if (encore(3, 900)) {
      compte = 0;
      SECRETS.porte.jouer();
    }
  }
});

// Un doigt qui reste sur ses Minax.
let longAppui = false;
let minuteur = 0;
document.addEventListener("pointerdown", (e) => {
  deverrouiller();
  const cible = e.target as Element;
  longAppui = false;
  clearTimeout(minuteur);
  if (cible.closest(".solde")) {
    minuteur = window.setTimeout(() => {
      longAppui = true;
      SECRETS.piece.jouer();
    }, 420);
    return;
  }
  if (occupe() && laPage() !== "profil") return;
  if (cible.closest(".ampoule")) {
    e.preventDefault();
    return SECRETS.guirlande.jouer();
  }
  // La neige posée sur le haut de l'affiche.
  const a = trouver(".affiche");
  if (a && laPage() === "accueil") {
    const r = a.getBoundingClientRect();
    if (e.clientX > r.left && e.clientX < r.right && e.clientY > r.top - 12 && e.clientY < r.top + 20) {
      e.preventDefault();
      SECRETS.neige.jouer();
    }
  }
});
document.addEventListener("pointerup", () => clearTimeout(minuteur));
document.addEventListener("contextmenu", (e) => (e.target as Element).closest(".solde,.ampoule,img") && e.preventDefault());

// Plus un geste pendant un moment : ils sortent. (Quarante secondes sur le site, dix ici.)
let bouge = performance.now();
let deja = false;
for (const n of ["pointermove", "pointerdown", "keydown", "wheel", "touchmove"]) addEventListener(n, () => (bouge = performance.now()), { passive: true });
setInterval(() => {
  if (deja || calme() || occupe() || laPage() !== "accueil" || estNuit() || document.hidden || !document.hasFocus()) return;
  if (performance.now() - bouge > 10000) {
    deja = true;
    partirSeul("soleil");
  }
}, 500);

// La souris qu'on secoue.
let sens = 0;
let virages: number[] = [];
let mx = 0;
addEventListener("pointermove", (e) => {
  if (e.pointerType !== "mouse" || !ordi()) return;
  const d = e.clientX - mx;
  mx = e.clientX;
  if (Math.abs(d) < 14 || Math.sign(d) === sens) return;
  sens = Math.sign(d);
  const t = performance.now();
  virages = [...virages.filter((v) => t - v < 900), t];
  if (virages.length >= 7 && !occupe() && laPage() !== "profil") {
    virages = [];
    void jouer("souris", A.souris);
  }
});

// Le champ « Code d'une partie ».
const formulaire = document.querySelector<HTMLFormElement>(".rejoindre-partie");
const champ = formulaire?.querySelector("input");
const rejoindre = formulaire?.querySelector("button");
champ?.addEventListener("input", () => {
  champ.value = champ.value.toUpperCase();
  if (rejoindre) rejoindre.disabled = !champ.value.trim();
});
formulaire?.addEventListener("submit", (e) => {
  e.preventDefault();
  const m = champ!.value.trim().normalize("NFD").replace(/[^A-Z0-9]/g, "").replace(/^IMPOT$/, "IMPOTS");
  champ!.blur();
  void mot(m).jouer();
  champ!.value = "";
  rejoindre!.disabled = true;
});

// Tirer la page plus bas que le bas.
let tire = 0;
let doigt = 0;
const auFond = () => innerHeight + scrollY >= document.documentElement.scrollHeight - 3 && document.documentElement.scrollHeight > innerHeight + 40;
const tirer = (d: number) => {
  if (occupe() || !auFond() || d <= 0) return void (tire = 0);
  tire += d;
  const main = trouver("main");
  if (main) main.style.translate = `0 ${-Math.min(40, tire * 0.12)}px`;
  if (tire > (ordi() ? 900 : 260)) {
    lache();
    void jouer("sous-sol", sousSol);
  }
};
const lache = () => {
  tire = 0;
  const main = trouver("main");
  if (main?.style.translate) {
    main.animate([{ translate: main.style.translate }, { translate: "0 0" }], { duration: 260, easing: "ease-out" });
    main.style.translate = "";
  }
};
let calmeur = 0;
addEventListener("wheel", (e) => {
  tirer(e.deltaY);
  clearTimeout(calmeur);
  calmeur = window.setTimeout(lache, 260);
}, { passive: true });
addEventListener("touchstart", (e) => (doigt = e.touches[0].clientY), { passive: true });
addEventListener("touchmove", (e) => {
  const y = e.touches[0].clientY;
  tirer(doigt - y);
  doigt = y;
}, { passive: true });
addEventListener("touchend", lache, { passive: true });

addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  arreterBouton();
  arreter();
  Loge.entrer();
});

quandLaPageChange((p) => {
  if (p === "profil") setTimeout(Loge.entrer, 60);
});
quandCestFini(() => Loge.entrer());

addEventListener("message", (e) => {
  const d = e.data ?? {};
  if (typeof d.montrer === "string") montrer(d.montrer);
  if (typeof d.sombre === "boolean") document.documentElement.dataset.theme = d.sombre ? "sombre" : "clair";
  if (Array.isArray(d.resultats)) {
    const id = meriteDe(d.resultats as Resultat[]);
    if (id) partirSeul(id);
  }
  if ("heure" in d) {
    choisirHeure(d.heure);
    if (laPage() === "profil") aller("profil");
    else if (estNuit() && laPage() === "accueil") partirSeul("somnambule");
  }
  if (d.figurine) {
    Loge.choisirFigurine(d.figurine);
    if (laPage() !== "profil") aller("profil");
  }
  if (d.compagnon) {
    Loge.choisirCompagnon(d.compagnon);
    if (laPage() !== "profil") aller("profil");
  }
});
Object.assign(window, { __secrets: { montrer, aller, jouer: SECRETS, choisirHeure, Loge } });
// Le logo : une tête, puis la suivante.
const TETES = ["gobelin", "nain", "chat", "parrain", "gorille", "randonneur", "coureur", "ours", "durag"];
let tete = 0;
const logo = document.querySelector<HTMLImageElement>(".logo-tete");
if (logo && !matchMedia("(prefers-reduced-motion: reduce)").matches)
  setInterval(async () => {
    if (occupe() && laPage() !== "profil") return;
    const suivante = `bande/tetes/${TETES[++tete % TETES.length]}-2x.webp`;
    await logo.animate([{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }], { duration: 260, easing: "ease-in" }).finished;
    logo.src = suivante;
    logo.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: 260, easing: "ease-out" });
  }, 4200);
choisirHeure(null);
aller("accueil");
trouve("");
parent.postMessage({ pret: true }, "*");
