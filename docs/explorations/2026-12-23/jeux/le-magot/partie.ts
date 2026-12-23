/**
 * Une partie du Magot, telle qu'on la voit : l'accueil, sept coffres (la parole, le choix secret, la nuit, la lumière), puis la planche
 * et le chapeau. Les règles sont dans regles.ts, les adversaires dans ordinateur.ts, l'image dans scene.ts.
 */
import { SURNOMS, sansArticle, surnomDansPhrase } from "@/lib/bande";
import { boutonsSon, el, garder, rond, tete } from "../socle/page";
import { CALME } from "../socle/toile";
import { CARACTERES, decider, intention, menteurDuPerroquet, parler, type Parole } from "./ordinateur";
import { PLANCHE, ESTRADE } from "./modeles";
import { ENSEMBLE, dire as phraseDe } from "./paroles";
import { AMENDE, OR_DEPART, PIRATES_MAX, PIRATES_MIN, appliquer, classement, creerPartie, finie, hasardDe, resoudre, type Acte, type IdPirate, type Particularite, type Partie, type Resultat } from "./regles";
import type { SceneMagot } from "./scene";
import { GRAVES, sons } from "./sons";

export const PIRATES: readonly IdPirate[] = ["nain", "gobelin", "chat", "parrain", "ours", "coureur", "gorille", "randonneur", "durag"];
const nom = (id: string) => SURNOMS[id];
const debut = (id: string) => surnomDansPhrase(id, { debut: true });
const court = (id: string) => sansArticle(nom(id));

const TRAITS = {
  partager: '<circle cx="8" cy="9" r="5.2"/><circle cx="16.4" cy="15.4" r="5.2"/><path d="M8 6.6v4.8M16.4 13v4.8"/>',
  voler: '<path d="M8.4 7.2 6.6 3.6h10.8l-1.8 3.6M8.4 7.2h7.2c3 2.6 5 6 5 8.8 0 3-2 4.6-5 4.6H8.4c-3 0-5-1.6-5-4.6 0-2.8 2-6.2 5-8.8z"/><path d="M12 10.8v6"/>',
  surveiller: '<path d="M2 12c2.7-4.6 6-6.8 10-6.8s7.3 2.2 10 6.8c-2.7 4.6-6 6.8-10 6.8S4.7 16.6 2 12z"/><circle cx="12" cy="12" r="3.2"/>',
  vite: '<path d="M4 6l7 6-7 6zM12.5 6l7 6-7 6z"/>',
  carnet: '<path d="M6 3.5h11.5a1.5 1.5 0 0 1 1.5 1.5v14a1.5 1.5 0 0 1-1.5 1.5H6zM6 3.5v17M3.5 8H6M3.5 12H6M3.5 16H6M10 8.5h5M10 12h5"/>',
};
function trait(quoi: keyof typeof TRAITS) {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("viewBox", "0 0 24 24");
  s.setAttribute("class", "ic");
  s.setAttribute("aria-hidden", "true");
  s.innerHTML = TRAITS[quoi];
  return s;
}

/** `?graine=5` : toujours la même partie (tests et captures). */
const GRAINE = Number(new URLSearchParams(location.search).get("graine")) || 0;

type Note = { tics: number; coffres: number; vols: number };
type Carnet = Partial<Record<IdPirate, Note>>;
type Reglages = { figurine: IdPirate; nombre: number };
/** Deux mensonges trahis par le même signe, et le carnet le note. */
const PERCE = 2;

const PARTICULARITES: Record<Particularite, [titre: string, sous: string] | null> = {
  aucune: null,
  double: ["Coffre double", "Deux fois plus d'or"],
  silence: ["Silence !", "Personne ne parle"],
  perroquet: ["Le perroquet", "Il se pose sur un menteur"],
  dernier: ["Dernier coffre", "Le plus gros"],
};

export function creerJeu(hote: HTMLElement, s: SceneMagot) {
  const carnet = garder<Carnet>("le-magot-carnet", {});
  const reglages = garder<Reglages>("le-magot-reglages", { figurine: "nain", nombre: 6 });
  const victoires = garder<number>("le-magot-victoires", 0);
  /** A déjà touché l'écran pour accélérer. */
  const vite = garder<boolean>("le-magot-vite", false);

  // ── Le temps : tout attend l'horloge de la scène ; un toucher la fait courir plus vite. ──
  let vitesse = 1;
  /** Une fois les règles vues (deux coffres), tout va plus vite, un peu moins les paroles : il faut lire les visages. Le dernier coffre reprend son temps. */
  const allure = (paroles = false) => (partie && partie.tour >= 2 && partie.tour < partie.coffres.length - 1 ? (paroles ? 1.25 : 1.55) : 1);
  function normal(v = allure()) {
    vitesse = v;
    boutonVite.classList.remove("ici");
  }
  function accelerer() {
    vitesse = 2.8;
    boutonVite.classList.add("ici");
    if (!vite.lire()) vite.ecrire(true);
  }
  let attentes: { reste: number; fini: () => void }[] = [];
  /** Une partie quittée s'arrête : ses attentes ne se terminent jamais. */
  let numero = 0;
  const attendre = (sec: number) => new Promise<void>((fini) => attentes.push({ reste: sec, fini }));
  function pas(dt: number) {
    const d = dt * vitesse;
    s.pas(d);
    const finies = attentes.filter((a) => (a.reste -= d) <= 0);
    if (finies.length) {
      attentes = attentes.filter((a) => a.reste > 0);
      for (const a of finies) a.fini();
    }
  }

  // ── La page ──
  const haut = el("header", { class: "haut" });
  const pistes = el("div", { class: "coffres", role: "img" });
  const tetes = el("ol", { class: "bourses" });
  const sur = el("div", { class: "sur", "aria-hidden": "true" });
  const voix = el("p", { class: "lecture", role: "status" });
  const bas = el("section", { class: "bas" });
  const sortir = rond("sortir", "Quitter la partie", () => accueil());
  const boutonCarnet = el("button", { class: "rond", type: "button", "aria-label": "Carnet", title: "Carnet", "aria-expanded": "false", click: () => ouvrirCarnet() }, trait("carnet"));
  haut.append(el("div", { class: "groupe" }, sortir, pistes), el("div", { class: "groupe" }, boutonCarnet, ...boutonsSon()));
  const pouce = matchMedia("(pointer: coarse)").matches;
  const boutonVite = el("button", { class: "vite", type: "button", "aria-label": "Accélérer", hidden: true, click: () => accelerer() }, trait("vite"), el("span", {}, pouce ? "Touche pour accélérer" : "Clique pour accélérer"));
  hote.append(haut, tetes, sur, bas, voix, boutonVite);

  let partie: Partie | null = null;
  let puces: { e: HTMLElement; qui: number | readonly number[]; plus: number }[] = [];
  let choisirSurScene: ((qui: number) => void) | null = null;
  let question = new AbortController();

  /** Laisse à la scène la place que l'interface ne prend pas. */
  function caler() {
    const h = hote.clientHeight;
    const l = hote.clientWidth;
    const b = bas.firstElementChild?.getBoundingClientRect();
    const finHaut = tetes.hidden || !tetes.childElementCount ? haut.getBoundingClientRect().bottom : Math.max(haut.getBoundingClientRect().bottom, tetes.getBoundingClientRect().bottom);
    // Sur un écran large, l'accueil et la fin tiennent à gauche ; sinon, en bas.
    const cote = !!b && b.width < l * 0.6 && b.left < l * 0.2 && getComputedStyle(bas).alignContent === "center";
    s.marges(cote ? [Math.max(0, finHaut), 0, 0, b.right] : [Math.max(0, finHaut) + 6, 0, b ? Math.max(0, h - b.top) + 6 : 0, 0], h > l && !b ? h * 0.1 : 0);
  }
  function montrer(...quoi: HTMLElement[]) {
    bas.replaceChildren(...quoi);
    boutonVite.hidden = !!quoi.length || !partie;
    boutonVite.classList.toggle("connu", vite.lire());
    caler();
  }
  function annonce(texte: string, sous = "", duree = 1.5, ton = "") {
    document.querySelector(".annonce")?.remove();
    const a = el("div", { class: `annonce ${ton}` }, el("b", {}, texte), sous ? el("span", {}, sous) : null);
    hote.append(a);
    voix.textContent = sous ? `${texte}. ${sous}` : texte;
    void attendre(duree).then(() => a.classList.add("part"));
    void attendre(duree + 0.32).then(() => a.remove());
  }

  function bourses() {
    if (!partie) return;
    const rang = classement(partie);
    // Le premier et le dernier ne se voient que s'ils sont seuls à l'être.
    const ors = partie.pirates.map((p) => p.or);
    const seul = (i: number) => ors.filter((o) => o === ors[i]).length === 1;
    tetes.replaceChildren(
      ...partie.pirates.map((p, i) =>
        el("li", { class: `${i === 0 ? "moi " : ""}${seul(i) && rang[0] === i ? "premier" : seul(i) && rang[rang.length - 1] === i ? "dernier" : ""}`, "aria-label": `${i === 0 ? "Toi" : nom(p.figurine)} : ${p.or}` }, tete(p.figurine), el("b", {}, String(p.or))),
      ),
    );
  }
  function piste() {
    if (!partie) return;
    const { tour, coffres } = partie;
    pistes.setAttribute("aria-label", `Coffre ${Math.min(coffres.length, tour + 1)} sur ${coffres.length}`);
    pistes.replaceChildren(...coffres.map((c, i) => el("i", { class: `${i < tour ? "fait" : i === tour ? "ici" : ""} ${c.particularite === "double" || c.particularite === "dernier" ? "gros" : ""}` })));
  }

  // ── Ce qui flotte au-dessus des têtes ──
  function puce(qui: number | readonly number[], classe: string, plus: number, ...dedans: (Node | string)[]) {
    const e = el("div", { class: `puce ${classe}` }, el("span", {}, ...dedans));
    sur.append(e);
    puces.push({ e, qui, plus });
    return e;
  }
  /** Celui que la caméra regarde, quand il parle. */
  let cadre: number | readonly number[] | null = null;
  const retirer = (classe?: string) => {
    puces = puces.filter((p) => {
      const part = !classe || p.e.classList.contains(classe);
      if (part) p.e.remove();
      return !part;
    });
  };
  const signe = (a: Acte): Node[] => (a.quoi === "surveiller" && partie ? [trait("surveiller"), tete(partie.pirates[a.qui].figurine, "tete")] : [trait(a.quoi)]);
  function suivre() {
    const large = hote.clientWidth;
    for (const p of puces) {
      const tous = typeof p.qui === "number" ? [s.surEcran(p.qui, p.plus)] : p.qui.map((i) => s.surEcran(i, p.plus));
      const x = tous.reduce((a, q) => a + q.x, 0) / tous.length;
      const y = Math.min(...tous.map((q) => q.y));
      const demi = p.e.offsetWidth / 2 + 4;
      // La caméra regarde quelqu'un d'autre : son signe attend hors de l'image.
      const dehors = !p.e.classList.contains("mot") && (x < 0 || x > large || (typeof cadre === "number" ? cadre !== p.qui : cadre !== null && typeof p.qui === "number" && !cadre.includes(p.qui)));
      p.e.style.visibility = dehors ? "hidden" : "";
      p.e.style.transform = `translate(${Math.max(demi, Math.min(large - demi, x)).toFixed(1)}px,${Math.max(p.e.classList.contains("mot") ? 150 : 40, y).toFixed(1)}px)`;
    }
  }

  // ── L'accueil ──
  function equipageDe({ figurine, nombre }: Reglages): IdPirate[] {
    const autres = PIRATES.filter((f) => f !== figurine);
    const tirage = GRAINE ? hasardDe(GRAINE) : Math.random;
    // Un autre équipage à chaque partie.
    for (let i = autres.length - 1; i > 0; i--) {
      const j = Math.floor(tirage() * (i + 1));
      [autres[i], autres[j]] = [autres[j], autres[i]];
    }
    return [figurine, ...autres.slice(0, nombre - 1)];
  }
  let equipage: IdPirate[] = [];
  function installer() {
    s.equipage(equipage);
    s.marins().forEach((_, i) => s.poserOr(i, 10));
    s.coiffer(null);
    s.garder([]);
    s.projecteur(null);
    s.nuit(false);
    s.grandir(1);
    s.remplir(1, true);
    s.ouvrir(1);
  }
  function remettre() {
    numero++;
    attentes = [];
    normal(1);
    choisirSurScene = null;
    question.abort();
    cadre = null;
    retirer();
    hote.classList.remove("souvenir");
    // Une partie quittée en cours de route n'éteint plus ses propres affiches.
    hote.querySelectorAll(".annonce,.trahi,.note").forEach((e) => e.remove());
    fermerCarnet();
  }
  function accueil() {
    remettre();
    partie = null;
    hote.dataset.ecran = "accueil";
    sortir.hidden = pistes.hidden = tetes.hidden = true;
    const r = reglages.lire();
    equipage = equipageDe(r);
    installer();
    s.filmer("accueil");
    s.humeur(0, "defi");
    const choix = el(
      "div",
      { class: "figurines", role: "radiogroup", "aria-label": "Ton pirate" },
      ...PIRATES.map((id) =>
        el("button", { type: "button", role: "radio", "aria-checked": String(id === r.figurine), "aria-label": nom(id), title: nom(id), "data-id": id, click: () => choisir(id) }, tete(id)),
      ),
    );
    const combien = el("output", {}, "");
    const moins = el("button", { class: "rond", type: "button", "aria-label": "Un pirate de moins", click: () => changer(-1) }, "−");
    const plus = el("button", { class: "rond", type: "button", "aria-label": "Un pirate de plus", click: () => changer(1) }, "+");
    const dire = () => {
      combien.textContent = `${r.nombre} pirates`;
      moins.disabled = r.nombre <= PIRATES_MIN;
      plus.disabled = r.nombre >= PIRATES_MAX;
    };
    function choisir(id: IdPirate) {
      sons.toucher();
      r.figurine = id;
      reglages.ecrire(r);
      for (const b of choix.children) b.setAttribute("aria-checked", String((b as HTMLElement).dataset.id === id));
      const ailleurs = equipage.indexOf(id);
      if (ailleurs > 0) equipage[ailleurs] = equipage[0];
      equipage[0] = id;
      installer();
      s.humeur(0, "defi");
      s.sauter(0);
    }
    function changer(d: number) {
      const n = Math.max(PIRATES_MIN, Math.min(PIRATES_MAX, r.nombre + d));
      if (n === r.nombre) return;
      sons.toucher();
      r.nombre = n;
      reglages.ecrire(r);
      dire();
      equipage = n < equipage.length ? equipage.slice(0, n) : [...equipage, PIRATES.filter((f) => !equipage.includes(f))[Math.floor(Math.random() * (PIRATES_MAX - equipage.length))]];
      installer();
      s.humeur(0, "defi");
    }
    dire();
    const v = victoires.lire();
    montrer(
      el(
        "div",
        { class: "accueil" },
        el("h1", { class: "titre-jeu" }, "Le magot"),
        el("p", {}, "Partage, vole, surveille, ou saute."),
        choix,
        el("div", { class: "nombre" }, moins, combien, plus),
        el("button", { class: "bouton", type: "button", click: () => void jouerPartie() }, "Embarquer"),
        v ? el("small", {}, `${v} fois capitaine`) : null,
      ),
    );
  }

  // ── Le panneau : ce qu'on dit, puis ce qu'on fait ──
  function demander(temps: "parole" | "choix"): Promise<Acte> {
    const p = partie!;
    question = new AbortController();
    normal(allure(temps === "parole"));
    cadre = null;
    s.filmer(temps === "parole" ? "tous" : "choix");
    return new Promise((rendre) => {
      const fini = (a: Acte) => {
        if (!choisirSurScene) return;
        choisirSurScene = null;
        question.abort();
        (temps === "parole" ? sons.toucher : sons.secret)();
        montrer();
        rendre(a);
      };
      const { or } = p.coffres[p.tour];
      const dire = temps === "parole";
      const carte = (quoi: "partager" | "voler", titre: string, sous: string) => el("button", { type: "button", class: `acte ${quoi}`, click: () => fini({ quoi }) }, trait(quoi), el("b", {}, titre), el("span", {}, sous));
      const autres = p.pirates.map((q, i) => ({ q, i })).slice(1);
      const panneau = el(
        "div",
        { class: `panneau ${temps}`, role: "group", "aria-label": dire ? "Ce que tu dis" : "Ce que tu fais" },
        el("h2", {}, dire ? "Que dis-tu aux autres ?" : "En secret, que fais-tu ?"),
        carte("partager", dire ? "Je partage" : "Partager", dire ? "" : "L'or est divisé"),
        carte("voler", dire ? "Je vole" : "Voler", dire ? "" : `${or} si tu es seul`),
        el(
          "div",
          { class: "acte surveiller" },
          trait("surveiller"),
          el("b", {}, dire ? "Je surveille…" : "Surveiller"),
          el("span", {}, dire ? "" : `S'il vole, il te paie ${Math.round(or * AMENDE)}`),
          el("div", { class: "qui", "data-nb": String(autres.length) }, ...autres.map(({ q, i }) => el("button", { type: "button", "aria-label": `Surveiller ${surnomDansPhrase(q.figurine)}`, title: nom(q.figurine), click: () => fini({ quoi: "surveiller", qui: i }) }, tete(q.figurine)))),
        ),
      );
      const clavier = (e: KeyboardEvent) => {
        if (e.metaKey || e.ctrlKey || e.altKey || !feuille.hidden) return;
        const k = e.key.toLowerCase();
        if (k === "p") fini({ quoi: "partager" });
        else if (k === "v") fini({ quoi: "voler" });
        else if (/^[1-8]$/.test(k) && Number(k) < p.pirates.length) fini({ quoi: "surveiller", qui: Number(k) });
      };
      choisirSurScene = (qui) => qui > 0 && fini({ quoi: "surveiller", qui });
      addEventListener("keydown", clavier, { signal: question.signal });
      montrer(panneau);
      voix.textContent = dire ? "Que dis-tu aux autres ?" : "En secret, que fais-tu ?";
    });
  }
  /** Ce que la personne annonce : simplement ce qu'elle a touché. */
  const maPhrase = (a: Acte) => (a.quoi === "partager" ? "Je partage" : a.quoi === "voler" ? "Je vole !" : `Je surveille ${surnomDansPhrase(partie!.pirates[a.qui].figurine)}`);
  /** Pour ne pas dire deux fois de suite la même chose. */
  const dernierMot = new Map<IdPirate, string>();
  /** La sienne : à sa façon, et parfois en montrant quelqu'un du doigt. */
  function saPhrase(p: Partie, i: number, d: Parole) {
    const vers = d.dit.quoi === "surveiller" ? d.dit.qui : d.accuse;
    const { figurine } = p.pirates[i];
    const une = () => phraseDe(figurine, d.accuse === null ? d.dit.quoi : "accuser", vers === null ? null : { qui: vers, id: p.pirates[vers].figurine }, Math.random());
    let texte = une();
    for (let k = 0; k < 4 && texte === dernierMot.get(figurine); k++) texte = une();
    dernierMot.set(figurine, texte);
    return texte;
  }
  /** Quelqu'un parle : la caméra va le voir, sa bulle sort, puis il n'en reste qu'un signe au-dessus de sa tête. */
  async function prendreLaParole(i: number, d: Parole, texte: string, duree: number) {
    const id = partie!.pirates[i].figurine;
    s.filmer({ pirate: i }, 6.5);
    cadre = i;
    await attendre(0.16);
    s.humeur(i, d.visage);
    s.face(i);
    s.avancer(i);
    s.parler(i, duree * 0.55);
    const vers = d.dit.quoi === "surveiller" ? d.dit.qui : d.accuse;
    if (vers !== null) s.regarder(i, vers);
    sons.voix(GRAVES[id], d.dit.quoi === "surveiller" ? 6 : 4, d.tic);
    puce(i, "mot", 0.12, texte);
    voix.textContent = `${i ? nom(id) : "Toi"} : ${texte}`;
    await attendre(duree);
    retirer("mot");
    cadre = null;
    s.reculer(i);
    puce(i, "dit", 0.06, ...signe(d.dit));
    cadre = i;
  }
  /** Des voisins qui promettent la même chose parlent ensemble : une seule bulle, et leurs visages côte à côte. */
  async function parlerEnsemble(qui: readonly number[], dits: readonly (Parole | null)[], duree: number, aussi: boolean) {
    s.filmer({ pirates: qui }, 6.5);
    cadre = qui;
    await attendre(0.16);
    for (const i of qui) {
      s.humeur(i, dits[i]!.visage);
      s.face(i);
      s.avancer(i, true);
      s.parler(i, duree * 0.5);
      sons.voix(GRAVES[partie!.pirates[i].figurine], 4, dits[i]!.tic);
    }
    const texte = aussi ? ENSEMBLE[Math.floor(Math.random() * ENSEMBLE.length)] : ENSEMBLE[0];
    puce(qui, "mot", 0.2, texte);
    voix.textContent = `${qui.map((i) => nom(partie!.pirates[i].figurine)).join(", ")} : ${texte}`;
    await attendre(duree);
    retirer("mot");
    for (const i of qui) {
      s.reculer(i);
      puce(i, "dit", 0.06, ...signe(dits[i]!.dit));
    }
  }

  // ── Une partie ──
  async function jouerPartie(memes = false) {
    remettre();
    const ici = numero;
    sons.toucher();
    if (!memes || equipage.length !== reglages.lire().nombre) {
      if (partie) equipage = equipageDe(reglages.lire());
    }
    const graine = GRAINE || Math.floor(Math.random() * 2 ** 31);
    partie = creerPartie(equipage, [0], graine);
    hote.dataset.ecran = "partie";
    hote.style.setProperty("--n", String(equipage.length));
    sortir.hidden = pistes.hidden = tetes.hidden = false;
    installer();
    s.marins().forEach((_, i) => (s.poserOr(i, OR_DEPART), s.humeur(i, "neutre")));
    bourses();
    piste();
    montrer();
    while (!finie(partie)) {
      await unCoffre(partie);
      if (ici !== numero) return;
    }
    await finir(partie);
  }

  async function unCoffre(p: Partie) {
    const { or, particularite } = p.coffres[p.tour];
    const n = p.pirates.length;
    piste();
    normal();
    s.marins().forEach((_, i) => s.humeur(i, "neutre"));
    s.ouvrir(0);
    s.remplir(1, true);
    s.grandir(0.86 + p.tour * 0.045 + (particularite === "double" ? 0.14 : 0));
    s.filmer("coffre", 3.6);
    await attendre(p.tour ? 0.25 : 0.7);
    s.ouvrir(1);
    sons.coffre();
    s.pluie(0, 1.4, 0.7, 26);
    s.marins().forEach((_, i) => i % 2 && s.humeur(i, "emerveille"));
    const special = PARTICULARITES[particularite];
    annonce(`${or} pièces`, special ? `${special[0]} · ${special[1]}` : p.tour ? `Coffre ${p.tour + 1}` : "Regarde bien les visages", special || !p.tour ? 1.9 : 1.25, "or");
    await attendre(special || !p.tour ? 2.1 : 1.45);
    s.marins().forEach((_, i) => s.humeur(i, "neutre"));

    const paroles: (Acte | null)[] = p.pirates.map(() => null);
    const dits: (Parole | null)[] = p.pirates.map(() => null);
    const texteDe: string[] = p.pirates.map(() => "Je partage");
    const penses: (Acte | null)[] = p.pirates.map((_, i) => (i ? intention(p, i) : null));
    if (particularite !== "silence") {
      paroles[0] = await demander("parole");
      await prendreLaParole(0, { dit: paroles[0], visage: paroles[0].quoi === "voler" ? "malicieux" : paroles[0].quoi === "surveiller" ? "suspicieux" : "sourire", tic: false, accuse: null }, maPhrase(paroles[0]), 0.7);
      for (let i = 1; i < n; i++) {
        dits[i] = parler(p, i, penses[i]!);
        paroles[i] = dits[i]!.dit;
      }
      const promet = (i: number) => dits[i]?.dit.quoi === "partager" && dits[i]!.accuse === null && p.pirates[i].figurine !== "randonneur";
      const court = n > 6 ? 1 : 1.2;
      for (let i = 1; i < n; ) {
        // Ceux du fond sont côte à côte : deux ou trois à promettre d'affilée parlent ensemble. Le Randonneur parle
        // seul : sa petite compagne cacherait son voisin.
        let j = i;
        while (j < n - 1 && j - i < 3 && promet(j)) j++;
        if (j - i > 1) {
          const qui = Array.from({ length: j - i }, (_, k) => i + k);
          await parlerEnsemble(qui, dits, court + 0.3 * qui.length, paroles.slice(0, i).some((a) => a?.quoi === "partager"));
          i = j;
        } else {
          const d = dits[i]!;
          texteDe[i] = saPhrase(p, i, d);
          await prendreLaParole(i, d, texteDe[i], court + (texteDe[i].length > 22 ? 0.25 : 0));
          i++;
        }
      }
      if (particularite === "perroquet") {
        const qui = menteurDuPerroquet(p, penses, paroles);
        s.filmer("tous");
        cadre = null;
        await attendre(0.4);
        sons.perroquet();
        if (qui !== null) {
          s.perroquet(qui);
          await attendre(1.15);
          sons.perroquet();
          s.humeur(qui, "choque");
          puce(qui, "mot cri", 0.5, "Menteur !");
          await attendre(1.3);
          s.humeur(qui, dits[qui]?.visage ?? "neutre");
          retirer("mot");
        } else {
          annonce("Aucun menteur", "Le perroquet ne bouge pas", 1.4);
          await attendre(1.6);
        }
      }
    }
    const monChoix = await demander("choix");
    const choix = p.pirates.map((_, i) => (i ? decider(p, i, penses[i]!, paroles, dits.map((d) => d?.accuse ?? null)) : monChoix));
    const r = resoudre(p, choix, paroles);
    await reveler(p, choix, r);
    const demasque = noter(p, choix, dits, r);
    appliquer(p, choix, r);
    bourses();
    piste();
    await attendre(finie(p) ? 1.6 : 2.1);
    retirer();
    if (demasque !== null) await souvenir(p, demasque, dits[demasque]!, texteDe[demasque]);
    s.garder([]);
    s.projecteur(null);
    s.perroquet(null);
    s.marins().forEach((_, i) => (s.rentrer(i), s.sac(i, false)));
  }

  /** Un mensonge vient d'être dévoilé : on revoit le visage qu'il faisait en le disant, et ce qui le trahissait. */
  async function souvenir(p: Partie, qui: number, d: Parole, texte: string) {
    const id = p.pirates[qui].figurine;
    normal(1);
    s.garder([]);
    s.sac(qui, false);
    s.marins().forEach((_, i) => (s.rentrer(i, 9), s.humeur(i, "neutre")));
    hote.classList.add("souvenir");
    sons.carnet();
    s.filmer({ pirate: qui }, 9);
    cadre = qui;
    s.face(qui);
    s.avancer(qui);
    s.humeur(qui, d.visage);
    await attendre(0.35);
    s.parler(qui, 0.7);
    puce(qui, "mot", 0.12, texte);
    await attendre(0.75);
    const t = el("div", { class: "trahi" }, el("b", {}, CARACTERES[id].trahi), el("span", {}, "Il mentait"));
    hote.append(t);
    voix.textContent = `${nom(id)} mentait. ${CARACTERES[id].trahi}.`;
    await attendre(1.9);
    t.remove();
    retirer();
    cadre = null;
    hote.classList.remove("souvenir");
  }

  /** La nuit tombe, quelqu'un marche, puis la lumière dit tout. */
  async function reveler(p: Partie, choix: readonly Acte[], r: Resultat) {
    const n = p.pirates.length;
    const qui = (i: number) => (i ? debut(p.pirates[i].figurine) : "Tu");
    const voleurs = choix.flatMap((c, i) => (c.quoi === "voler" ? [i] : []));
    normal();
    retirer();
    s.marins().forEach((_, i) => s.regarder(i, null));
    s.filmer("coffre", 2.6);
    sons.noir();
    s.nuit(true);
    await attendre(0.75);
    voleurs.forEach((v, k) => s.auCoffre(v, k, voleurs.length, 5.5));
    if (voleurs.length) sons.pas(4 + Math.min(4, voleurs.length));
    await attendre(0.95);
    sons.roulement(0.6);
    await attendre(0.65);
    // Une seule lumière : sur le coffre, et sur ceux qui y ont la main.
    sons.lumiere();
    s.projecteur([0, 0.9, 0]);
    for (const v of voleurs) {
      s.humeur(v, "surpris");
      s.sauter(v, 2);
    }
    for (const i of p.pirates.keys()) if (!voleurs.includes(i)) s.humeur(i, "neutre");
    s.eclair();
    s.nuit(false);
    await attendre(0.35);
    const reste = () => choix.forEach((c, i) => puce(i, `dit fait ${r.menteurs.includes(i) ? "menti" : ""}`, 0.06, ...signe(c), ...(r.menteurs.includes(i) ? [el("em", {}, "menti")] : [])));

    // D'abord ceux qui se font prendre.
    if (r.pris.length) {
      s.garder(r.pris.flatMap((q) => q.gardes.map((g) => ({ qui: g, cible: q.voleur }))));
      for (const q of r.pris) {
        s.humeur(q.voleur, "choque");
        s.trembler(q.voleur, 1.2);
        for (const g of q.gardes) {
          s.humeur(g, "fier");
          s.sauter(g, 3);
        }
      }
      sons.pris();
      s.secouer(0.5);
      const [q] = r.pris;
      const moi = r.pris.find((x) => x.voleur === 0 || x.gardes.includes(0)) ?? q;
      annonce("Pris !", moi.voleur === 0 ? `Tu paies ${moi.amende}` : moi.gardes.includes(0) ? `${debut(p.pirates[moi.voleur].figurine)} te paie ${Math.round(moi.amende / moi.gardes.length)}` : `${debut(p.pirates[q.voleur].figurine)} paie ${q.amende}`, 1.6);
      await attendre(0.7);
      let duree = 0;
      for (const x of r.pris) for (const g of x.gardes) duree = Math.max(duree, s.envoyer(x.amende / x.gardes.length, x.voleur, g, sons.piece));
      await attendre(Math.max(1.25, duree));
      for (const x of r.pris) s.humeur(x.voleur, "boude");
    }
    s.filmer("tous", 3);

    if (r.issue === "vol") {
      const [v] = r.libres;
      s.humeur(v, "malicieux");
      sons.vole();
      annonce("Volé !", v ? `${debut(p.pirates[v].figurine)} prend tout` : "Tout est à toi", 1.5);
      s.pluie(0, 1.3, 0.4, 34);
      const d = s.envoyer(p.coffres[p.tour].or, "coffre", v, sons.piece, 0.25);
      s.remplir(0);
      await attendre(0.55);
      p.pirates.forEach((_, i) => i !== v && s.humeur(i, i % 3 === 0 ? "rage" : i % 3 === 1 ? "choque" : "colere"));
      s.sac(v, true);
      await attendre(d - 0.55);
      s.fete(v, 0.8);
      s.humeur(v, "rire");
    } else if (r.issue === "bagarre") {
      r.libres.forEach((v, k) => (s.humeur(v, k % 2 ? "rage" : "crie"), s.trembler(v, 1.3)));
      sons.bagarre();
      s.secouer(1);
      annonce("Bagarre !", "Le coffre tombe à la mer", 2);
      s.pluie(0, 1.6, 0.3, 60);
      await attendre(1.05);
      s.coffreALaMer();
      sons.siffle();
      p.pirates.forEach((_, i) => !r.libres.includes(i) && s.humeur(i, i % 2 ? "choque" : "triste"));
      await attendre(1.35);
      sons.plouf();
      r.libres.forEach((v) => s.humeur(v, "triste"));
      const honnetes = choix.flatMap((c, i) => (c.quoi === "partager" ? [i] : []));
      if (r.ramasse) {
        // Quelques pièces ont roulé sur le pont : elles vont à ceux qui ne volaient pas.
        annonce("Des pièces !", `${r.ramasse} pour ceux qui partageaient`, 1.3);
        let d = 0;
        for (const i of honnetes) {
          s.humeur(i, "content");
          d = Math.max(d, s.envoyer(r.ramasse, "coffre", i, sons.piece));
        }
        await attendre(d);
      } else await attendre(0.5);
    } else if (r.issue === "partage") {
      const total = p.coffres[p.tour].or;
      const chacun = Math.round((total * (r.soude ? 1.5 : 1)) / r.parts.length);
      (r.soude ? sons.soude : sons.partage)();
      annonce(r.soude ? "Équipage soudé !" : "Partagé", r.soude ? `Moitié en plus : ${chacun} chacun` : `${chacun} chacun`, 1.5);
      if (r.soude) s.pluie(0, 2, 0.5, 90);
      let d = 1;
      for (const i of r.parts) {
        const part = r.gains[i] - r.pris.reduce((x, q) => x + (q.gardes.includes(i) ? q.amende / q.gardes.length : 0), 0);
        d = Math.max(d, s.envoyer(Math.max(1, part), "coffre", i, sons.piece, 0.15));
        s.humeur(i, r.soude ? "victoire" : i % 2 ? "content" : "sourire");
      }
      p.pirates.forEach((_, i) => !r.parts.includes(i) && !r.pris.some((q) => q.voleur === i) && s.humeur(i, "decu"));
      s.remplir(0);
      if (r.soude) s.marins().forEach((_, i) => s.fete(i, 1.2));
      await attendre(d);
    } else {
      sons.perdu();
      annonce("Personne ne prend rien", "Tout le monde surveillait", 1.7);
      s.ouvrir(0);
      p.pirates.forEach((_, i) => s.humeur(i, i % 2 ? "blase" : "decu"));
      await attendre(1.5);
    }
    // Le compte juste, puis ce que chacun a vraiment fait.
    p.pirates.forEach((q, i) => s.poserOr(i, Math.max(0, q.or + r.gains[i])));
    voleurs.forEach((v) => s.rentrer(v, 6, true));
    s.garder([]);
    s.projecteur(null);
    if (voleurs.length) await attendre(0.55);
    reste();
    r.gains.forEach((g, i) => g && puce(i, `gain ${g < 0 ? "moins" : ""}`, 0.06, g > 0 ? `+${g}` : `−${-g}`));
    voix.textContent = p.pirates.map((_, i) => `${qui(i)} : ${{ partager: "partage", voler: "vole", surveiller: "surveille" }[choix[i].quoi]}`).join(". ") + `. ${n}`;
  }

  // ── Le carnet ──
  const feuille = el("aside", { class: "carnet", role: "dialog", "aria-label": "Carnet", tabindex: "-1" });
  feuille.hidden = true;
  hote.append(feuille);
  function fermerCarnet() {
    feuille.hidden = true;
    boutonCarnet.setAttribute("aria-expanded", "false");
  }
  function ouvrirCarnet() {
    if (!feuille.hidden) return fermerCarnet();
    sons.toucher();
    const c = carnet.lire();
    boutonCarnet.classList.remove("neuf");
    const perces = PIRATES.filter((id) => (c[id]?.tics ?? 0) >= PERCE).length;
    feuille.replaceChildren(
      el("header", {}, el("h2", { class: "titre-jeu" }, "Carnet"), el("span", {}, `${perces} sur ${PIRATES.length}`), rond("fermer", "Fermer", fermerCarnet)),
      el(
        "ul",
        {},
        ...PIRATES.map((id) => {
          const x = c[id];
          const su = (x?.tics ?? 0) >= PERCE;
          return el(
            "li",
            { class: su ? "su" : "" },
            tete(id),
            el("b", {}, court(id)),
            el("span", {}, x?.tics ? CARACTERES[id].signe + (su ? "" : " ?") : "Pas encore percé"),
            x?.coffres ? el("i", { title: "Fois où il a volé", "aria-label": `A volé ${x.vols} fois sur ${x.coffres}` }, trait("voler"), `${Math.round((x.vols / x.coffres) * 100)} %`) : null,
          );
        }),
      ),
    );
    feuille.hidden = false;
    boutonCarnet.setAttribute("aria-expanded", "true");
    feuille.focus({ preventScroll: true });
  }
  /** Ce qu'on a compris de chacun ; un tic percé s'annonce une fois. Rend celui qu'on vient de voir trahi pour la première fois. */
  function noter(p: Partie, choix: readonly Acte[], dits: readonly (Parole | null)[], r: Resultat): number | null {
    const c: Carnet = structuredClone(carnet.lire());
    let premier: number | null = null;
    p.pirates.forEach((q, i) => {
      if (!i) return;
      const x = (c[q.figurine] ??= { tics: 0, coffres: 0, vols: 0 });
      x.coffres++;
      if (choix[i].quoi === "voler") x.vols++;
      if (!dits[i]?.tic || !r.menteurs.includes(i)) return;
      x.tics++;
      // La première fois qu'il est trahi, on le revoit ; un voleur d'abord.
      if (x.tics === 1 && (premier === null || (choix[premier].quoi !== "voler" && choix[i].quoi === "voler"))) {
        if (premier !== null) c[p.pirates[premier].figurine]!.tics = 0;
        premier = i;
      } else if (x.tics === 1) x.tics = 0;
      if (x.tics === PERCE) {
        sons.carnet();
        boutonCarnet.classList.add("neuf");
        const t = el("div", { class: "note" }, tete(q.figurine), el("span", {}, el("b", {}, court(q.figurine)), CARACTERES[q.figurine].signe));
        hote.querySelector(".note")?.remove();
        hote.append(t);
        void attendre(3.6).then(() => t.remove());
      }
    });
    carnet.ecrire(c);
    if (premier !== null) boutonCarnet.classList.add("neuf");
    return premier;
  }

  // ── La fin : la planche, puis le chapeau ──
  async function finir(p: Partie) {
    const ici = numero;
    const rang = classement(p);
    const premier = rang[0];
    const dernier = rang[rang.length - 1];
    normal(1);
    s.ouvrir(0);
    s.grandir(1);
    s.remplir(0, true);
    annonce("À la planche !", dernier ? debut(p.pirates[dernier].figurine) : "C'est toi", 1.6);
    s.humeur(dernier, "peur");
    s.filmer({ pirate: dernier }, 4);
    sons.perdu();
    await attendre(1.5);
    p.pirates.forEach((_, i) => i !== dernier && s.humeur(i, i % 2 ? "rire" : "malicieux"));
    s.filmer("planche", 2.6);
    // Les autres se pressent au bastingage, de chaque côté de la planche, pour rire dans le même plan.
    const badauds = rang.filter((i) => i !== dernier);
    badauds.forEach((i, k) => {
      const cote = k % 2 ? 1 : -1;
      const r = Math.floor(k / 2);
      // Au téléphone, ils se serrent pour tenir à quatre dans l'image.
      const [pres, pas] = hote.clientHeight > hote.clientWidth ? [1.22, 1.02] : [1.42, 1.35];
      s.allerA(i, [PLANCHE.x + cote * (pres + r * pas), ESTRADE.haut, PLANCHE.z + 0.62 + r * 0.18], 5.5, -cote * 0.7);
    });
    s.allerA(dernier, [PLANCHE.x, ESTRADE.haut, PLANCHE.z + 1.1], 4.2, Math.PI);
    await attendre(1.7);
    s.allerA(dernier, [PLANCHE.x, PLANCHE.y + 0.04, PLANCHE.z - 4.3], 1.9, Math.PI);
    for (let i = 0; i < 6; i++) {
      sons.planche();
      await attendre(0.46);
    }
    // Il se retourne, voit tout le monde rire…
    s.allerA(dernier, [PLANCHE.x, PLANCHE.y + 0.04, PLANCHE.z - 4.3], 1, 0.15);
    s.humeur(dernier, "peur");
    s.trembler(dernier, 1.2);
    await attendre(0.35);
    for (const i of badauds) {
      s.humeur(i, i % 2 ? "fourire" : "rire");
      s.fete(i, CALME ? 0 : 2.6);
    }
    await attendre(0.9);
    s.humeur(dernier, "crie");
    sons.siffle();
    s.basculer(dernier);
    await attendre(1.38);
    sons.plouf();
    await attendre(1.35);
    if (ici !== numero) return;

    s.filmer("capitaine", 3.2);
    s.allerA(premier, [0, 1.12, 0.62], 5, 0);
    p.pirates.forEach((_, i) => i !== premier && i !== dernier && s.rentrer(i));
    await attendre(1.35);
    s.humeur(premier, "fier");
    s.coiffer(premier);
    await attendre(0.7);
    sons.capitaine();
    s.pluie(0, 3.4, 0.8, 120);
    s.humeur(premier, "victoire");
    for (const i of p.pirates.keys()) {
      if (i === premier || i === dernier) continue;
      s.humeur(i, i % 2 ? "rire" : "content");
      s.fete(i, CALME ? 0 : 1.6);
    }
    const place = rang.indexOf(0);
    if (place === 0) victoires.ecrire(victoires.lire() + 1);
    annonce("Capitaine !", premier ? debut(p.pirates[premier].figurine) : "C'est toi", 1.5, "or basse");
    await attendre(1.9);
    if (ici !== numero) return;
    s.fete(premier, 2.5);
    tetes.hidden = true;
    const titre = place === 0 ? "Tu es capitaine !" : dernier === 0 ? "À l'eau !" : `${place + 1}e sur ${p.pirates.length}`;
    montrer(
      el(
        "div",
        { class: "fin" },
        el("h2", { class: "titre-jeu" }, titre),
        el("ol", {}, ...rang.map((i, k) => el("li", { class: `${i === 0 ? "moi" : ""} ${k === 0 ? "premier" : ""} ${i === dernier ? "dernier" : ""}` }, tete(p.pirates[i].figurine), el("b", {}, String(p.pirates[i].or))))),
        el("button", { class: "bouton", type: "button", click: () => void jouerPartie(true) }, "Rejouer"),
        el("button", { class: "bouton second", type: "button", click: () => accueil() }, "Changer d'équipage"),
      ),
    );
    voix.textContent = titre;
  }

  // ── Les gestes sur la scène ──
  hote.addEventListener("pointerdown", (e) => {
    if (e.target instanceof Element && e.target.closest("button,.carnet,.panneau,.accueil,.fin")) return;
    if (!feuille.hidden) return fermerCarnet();
    if (choisirSurScene) {
      const b = hote.getBoundingClientRect();
      const qui = s.toucher(e.clientX - b.left, e.clientY - b.top);
      if (qui) choisirSurScene(qui);
    } else if (partie) accelerer();
  });
  addEventListener("keydown", (e) => {
    if (e.key === "Escape") return fermerCarnet();
    if ((e.key === " " || e.key === "Enter") && partie && !choisirSurScene && !(e.target instanceof HTMLButtonElement)) accelerer();
  });

  accueil();
  return {
    pas,
    dessiner() {
      s.dessiner();
      suivre();
    },
    surTaille() {
      s.surTaille();
      caler();
    },
    etat: () => ({ ecran: hote.dataset.ecran, tour: partie?.tour ?? null, or: partie?.pirates.map((p) => p.or), attend: !!choisirSurScene, fin: !!bas.querySelector(".fin") }),
    partie: () => partie,
  };
}
export type Jeu = ReturnType<typeof creerJeu>;
