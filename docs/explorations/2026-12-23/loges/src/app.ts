/** La loge : l'écran, les gestes, et la boucle qui dessine. Quatre moments : vivre chez soi, aménager, le couloir, visiter. */
import { adresseVisage, lireModele, preparerVisage } from "@/components/figurines/visage-jeu";
import { logiciel } from "@/components/jeux/carte-graphique";
import { creerFinesse } from "@/components/jeux/finesse";
import { surnomDansPhrase, surnomDe } from "@/lib/bande";
import { PROPORTIONS, type IdAnimable } from "@/lib/figurines-animees";
import { lien, situer } from "./adresses";
import { AMBIANCES, VIDE } from "./ambiances";
import * as am from "./amenager";
import { CATALOGUE, parId } from "./catalogue";
import { creerCouloir } from "./couloir";
import { creerDecor, estAllume, type Vivant } from "./decor";
import { AFFICHES, PORTRAITS } from "./ecrans";
import { creerGerbe } from "./etincelles";
import type { Meuble, P3 } from "./format";
import { ICONES, type NomIcone } from "./icones";
import { avecDessus, carteSol, chemin, HUITIEME, libre, libreIci, MAX_OBJETS, meubleDe, PAS, SALLE, trouverPlace, valider, type Heure, type Loge, type Objet } from "./monde";
import { creerMoteur, type ModeleFigurine, type PoseFigurine, type Scene, type Vue } from "./moteur";
import { MURS, SOLS } from "./piece";
import { accorder, logeDe, metal, METAUX, paliers, profilDe, PROFILS, TROPHEES } from "./profils";
import { sons } from "./sons";
import { chargerPieces, FICHES } from "./pieces";
import { COMPAGNONS, creerCompagnon, creerPersonne, LIGNEES, NOMS_COMPAGNONS, type Compagnon, type Lieu, type Personne } from "./vie";
import VIGNETTES from "./vignettes.json";

declare const FICHIERS: string;
situer(FICHIERS);

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const icone = (n: NomIcone) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONES[n]}"/></svg>`;
const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
const demande = new URLSearchParams(location.search);
const large = matchMedia("(min-width: 900px) and (min-height: 540px)");
/** Un téléphone couché : le panneau se met sur le côté. */
const couche = matchMedia("(max-height: 539px) and (orientation: landscape)");
const racine = document.documentElement;

type Mode = "vivre" | "amenager" | "couloir" | "visite";
type Rayon = "ambiances" | "piece" | Meuble["rayon"] | "compagnon";
const RAYONS: [Rayon, string, NomIcone][] = [
  ["ambiances", "Ambiances", "baguette"], ["piece", "Murs et sol", "rouleau"], ["assises", "Assises", "canape"], ["tables", "Tables", "table"], ["lumieres", "Lumières", "lampe"], ["deco", "Déco", "plante"],
  ["murs", "Aux murs", "cadre"], ["jeux", "À jouer", "manette"], ["trophees", "Trophées", "trophee"], ["compagnon", "Compagnon", "patte"],
];

/* ── Garder ── */
const lire = (cle: string) => {
  try {
    return JSON.parse(localStorage.getItem(cle) ?? "null") as unknown;
  } catch {
    return null;
  }
};
const garder = (cle: string, v: unknown) => {
  try {
    localStorage.setItem(cle, JSON.stringify(v));
  } catch {
    /* navigation privée : la loge vaut pour cette visite */
  }
};

function demarrer() {
  const toile = $<HTMLCanvasElement>("#toile");
  const moteur = creerMoteur(toile);
  if (!moteur) return void (racine.dataset.sans3d = "");
  const gl = moteur.gl;
  const sansCarte = logiciel(gl);
  const decor = creerDecor(moteur, calme);
  const gerbe = creerGerbe(calme);
  const couloir = creerCouloir(moteur, decor, sons, calme);
  const finesse = creerFinesse();
  const petit = Math.min(innerWidth, innerHeight) < 600;
  moteur.ombres(petit || sansCarte ? 1024 : 2048);
  toile.addEventListener("webglcontextlost", (e) => e.preventDefault());
  toile.addEventListener("webglcontextrestored", () => location.reload());

  let mode: Mode = "vivre";
  let moi = profilDe(demande.get("moi") ?? (lire("loges:moi") as string) ?? "nain").id;
  let hote = moi;
  const murs = MURS.map((m) => m.id);
  const sols = SOLS.map((m) => m.id);
  const chezMoi = (): Loge => {
    const neuve = logeDe(profilDe(moi));
    const gardee = lire(`loges:${moi}`);
    const a = AMBIANCES.find((q) => q.id === demande.get("ambiance"));
    if (a) return accorder({ ...structuredClone(a.loge), compagnon: neuve.compagnon }, profilDe(moi));
    return gardee ? accorder(valider(gardee, neuve, murs, sols), profilDe(moi)) : neuve;
  };
  let loge = chezMoi();
  const passe: string[] = [];
  const futur: string[] = [];
  let choisi: number | null = null;
  let rayon: Rayon = "ambiances";

  const lieu: Lieu = { loge, sol: carteSol(loge), decor, gerbe, sons, calme, amenage: false, oeil: 0.62 };
  let temps = 0;

  /* ── Les figurines ── */
  const modeles = new Map<string, Promise<ModeleFigurine>>();
  const charger = (id: string) => {
    let p = modeles.get(id);
    if (!p) {
      if (FICHES.has(id)) {
        p = chargerPieces(moteur, id);
        p.catch(() => modeles.delete(id));
        modeles.set(id, p);
        return p;
      }
      const ami = NOMS_COMPAGNONS.includes(id) && id !== "fee";
      const adresse = ami ? (FICHIERS ? `${FICHIERS}/compagnons/${id}.bin` : `/loges/compagnons/${id}.corps`) : lien(sansCarte && !demande.has("visages") ? `/bande/corps/${id}.corps` : adresseVisage(id));
      p = moteur.charger((s) => lireModele(adresse, s), ami || (sansCarte && !demande.has("visages")) ? undefined : preparerVisage(id));
      p.catch(() => modeles.delete(id));
      modeles.set(id, p);
    }
    return p;
  };
  const figurine = async (id: string, x: number, z: number) => creerPersonne(id, await charger(id), PROPORTIONS[id as IdAnimable], { x, z });
  let gens: Personne[] = [];
  let ami: Compagnon | null = null;
  let arrivee = 0;

  /** Remplit la pièce : ses objets, son habitant, son compagnon, et nous si on est en visite. */
  async function emmenager(l: Loge, habitant: string, visiteur: string | null) {
    const tour = ++arrivee;
    loge = l;
    hote = habitant;
    decor.vider();
    decor.changerHeure();
    gerbe.vider();
    gens = [];
    ami = null;
    choisi = null;
    neuf = null;
    coucou = false;
    $<HTMLButtonElement>("#coucou").disabled = false;
    taire();
    placer(true);
    peindre();
    const chez = visiteur !== null;
    const p = await figurine(habitant, chez ? 0.6 : 0.2, chez ? 0.4 : 3.0);
    if (tour !== arrivee) return;
    const ici = chemin(lieu.sol, 0.6, 0.6, 0.6, 0.6).at(-1) ?? [0.6, 0.6]; // la place libre la plus proche
    if (chez) p.poser(ici[0], ici[1], 0);
    else p.aller(lieu, 0.4, 1.2, () => (p.regarder(p.ou().x + 0.4, 9), p.ressentir("content", temps, 3)));
    p.patienter(5);
    gens = [p];
    void mettreCompagnon(l.compagnon);
    if (visiteur) {
      const v = await figurine(visiteur, -0.6, 3);
      if (tour !== arrivee) return;
      gens = [p, v];
      v.aller(lieu, -0.5, 1.5, () => (saluer(), montrerNeuf(tour)));
      p.patienter(12);
    } else if (mode === "vivre") accueillir(tour);
  }
  async function mettreCompagnon(id: string | null) {
    const tour = arrivee;
    if (!id) return void (ami = null);
    const m = await charger(id);
    if (tour !== arrivee || loge.compagnon !== id) return;
    const o = gens[0]?.ou() ?? { x: 0, z: 1 };
    ami = creerCompagnon(id, m, { x: o.x - 0.8, z: Math.min(2.8, o.z + 0.5) });
    ami.caresser(lieu);
  }
  /* ── D'une loge à l'autre ── */
  const vus = new Set((lire("loges:vus") as string[] | null) ?? []);
  const neufs = () => new Set(PROFILS.filter((p) => p.neuf && p.id !== moi && !vus.has(`${p.id}:${p.neuf.m}`)).map((p) => p.id));
  let neuf: number | null = null;
  /** Ce qui a changé ici depuis notre dernière visite brille, et on s'en approche un instant. */
  function montrerNeuf(tour: number) {
    const p = profilDe(hote);
    const o = p.neuf && neufs().has(hote) ? loge.objets.find((q) => q.m === p.neuf!.m) : undefined;
    if (!o) return;
    neuf = o.i;
    setTimeout(() => {
      const v = decor.vivant(o.i);
      if (tour !== arrivee || !v) return;
      vus.add(`${p.id}:${o.m}`);
      garder("loges:vus", [...vus]);
      const m = meubleDe(o);
      if (!coucou) cadrer([v.x, v.y + m.h * 0.5, v.z], H > L ? 0.36 : 0.42, 3.6);
      dire(`<b>${m.nom}</b>Nouveau chez ${surnomDe(hote).replace(/^L(?=e |a |')/, "l")}`, { html: true, ms: 3400 });
      sons.magie();
      v.secoue = 1;
      gerbe.lancer("etincelle", v.x, v.y + m.h * 0.7, v.z, 14, { taille: 0.09, force: 0.9, monte: 0.5 });
    }, 1900);
  }
  /** Chez soi, on apprend qui est passé. */
  const coucous = (lire("loges:coucous") as Record<string, string | null> | null) ?? {};
  function accueillir(tour: number) {
    const qui = coucous[moi] === undefined ? profilDe(moi).passe : coucous[moi];
    if (!qui) return;
    setTimeout(() => {
      if (tour !== arrivee || mode !== "vivre") return;
      coucous[moi] = null;
      garder("loges:coucous", coucous);
      dire(`<img src="${lien(`/bande/portraits/${qui}-128.webp`)}" alt="" width="44" height="44"><span><b>${surnomDe(qui)}</b>vous a fait coucou</span>`, { html: true, ms: 4200 });
      gens[0]?.ressentir("attendri", temps, 2.4);
      sons.coeur();
    }, 2600);
  }
  /** Le coucou : les deux se rejoignent, la vue s'approche, elles sautent de joie. */
  let coucou = false;
  function faireCoucou() {
    const [p, v] = gens;
    if (!p || !v || coucou) return;
    coucou = true;
    $<HTMLButtonElement>("#coucou").disabled = true;
    const tour = arrivee;
    const [cx, cz] = [Math.cos(vue.lacet) * 0.62, -Math.sin(vue.lacet) * 0.62];
    let mieux = { d: Infinity, x: 0, z: 1 };
    for (let x = -3; x <= 3; x += 0.25)
      for (let z = -2.2; z <= 2.6; z += 0.25) {
        // Rien entre eux et nous, et pas trop loin d'où ils sont.
        const cache = [0.6, 1.1, 1.6, 2.1].reduce((s, k) => {
          const [a, b] = [x + Math.sin(vue.lacet) * k, z + Math.cos(vue.lacet) * k];
          return s + [-0.8, 0, 0.8].filter((c) => Math.abs(a + cx * c) < SALLE.l / 2 && Math.abs(b + cz * c) < SALLE.p / 2 && !libreIci(lieu.sol, a + cx * c, b + cz * c)).length;
        }, 0);
        const d = Math.hypot(x - v.ou().x, z - v.ou().z) * 0.7 + Math.hypot(x - p.ou().x, z - p.ou().z) * 0.4 + cache * 0.9;
        if (d < mieux.d && [-1.2, 1.2].every((k) => libreIci(lieu.sol, x + cx * k, z + cz * k)) && libreIci(lieu.sol, x, z)) mieux = { d, x, z };
      }
    const { x, z } = mieux;
    // Chacun arrive de son côté.
    const cote = (v.ou().x - p.ou().x) * cx + (v.ou().z - p.ou().z) * cz >= 0 ? 1 : -1;
    v.ressentir("content", temps, 4);
    p.ressentir("surpris", temps, 1);
    cadrer([x, 0.85, z], H > L ? 0.36 : 0.44, 9);
    let la = 0;
    const pret = () => {
      if (++la < 2 || tour !== arrivee) return;
      const devant = [Math.sin(vue.lacet) * 1.5, Math.cos(vue.lacet) * 1.5];
      p.regarder(x + cx * cote * 0.4 + devant[0], z + cz * cote * 0.4 + devant[1]);
      v.regarder(x - cx * cote * 0.4 + devant[0], z - cz * cote * 0.4 + devant[1]);
      ami?.caresser(lieu);
      for (const [k, ms] of [0, 620, 1240].entries())
        setTimeout(() => {
          if (tour !== arrivee) return;
          for (const q of k === 0 ? [v] : k === 1 ? [p] : [p, v]) {
            q.sauter(lieu);
            q.ressentir(k === 2 ? "victoire" : "rire", temps, 2.4);
            gerbe.lancer("coeur", q.ou().x, q.haut() + 0.1, q.ou().z, k === 2 ? 7 : 4, { taille: 0.13, force: 0.7 });
          }
          if (k === 2) gerbe.lancer("etincelle", x, 1.7, z, 16, { taille: 0.09, force: 1.1, monte: 0.6 });
          sons.coeur();
        }, ms);
      setTimeout(() => {
        coucou = false;
        $<HTMLButtonElement>("#coucou").disabled = false;
        if (tour !== arrivee) return;
        reprendre();
        dire(`${surnomDe(hote)} le saura en rentrant`);
      }, 3300);
    };
    for (const [q, k] of [[p, -cote], [v, cote]] as const) (q.aller(lieu, x + cx * k, z + cz * k, pret), q.patienter(14));
    coucous[hote] = moi;
    garder("loges:coucous", coucous);
  }
  function saluer() {
    const [p, v] = gens;
    if (!p || !v) return;
    p.lever(lieu);
    p.regarder(v.ou().x, v.ou().z);
    v.regarder(p.ou().x, p.ou().z);
    for (const q of [p, v]) {
      q.sauter(lieu);
      q.patienter(6);
      q.ressentir(q === p ? "rire" : "content", temps, 2.6);
      gerbe.lancer("coeur", q.ou().x, q.ou().y + q.haut() + 0.1, q.ou().z, 4, { taille: 0.1, force: 0.6 });
    }
    sons.coeur();
  }

  /* ── La loge change ── */
  function placer(entree = false) {
    lieu.loge = loge;
    lieu.sol = carteSol(loge);
    decor.poser(loge, temps, entree);
  }
  function changer(l: Loge, { memoire = true } = {}) {
    if ($("#mot").querySelector("button")) taire();
    if (memoire) {
      passe.push(JSON.stringify(loge));
      if (passe.length > 80) passe.shift();
      futur.length = 0;
    }
    const compagnon = loge.compagnon !== l.compagnon;
    loge = l;
    placer();
    if (compagnon) void mettreCompagnon(l.compagnon);
    if (mode !== "visite") garder(`loges:${moi}`, loge);
    peindre();
  }
  function remonter(de: string[], vers: string[]) {
    const s = de.pop();
    if (!s) return;
    vers.push(JSON.stringify(loge));
    choisi = null;
    changer(JSON.parse(s) as Loge, { memoire: false });
    rapprocher();
    sons.clic();
  }
  const objet = (i: number | null) => loge.objets.find((o) => o.i === i);
  const numero = () => Math.max(0, ...loge.objets.map((o) => o.i)) + 1;

  function ajouter(m: Meuble, ou?: Partial<Objet>, c = 0): number | null {
    if (loge.objets.length >= MAX_OBJETS) return dire(`${MAX_OBJETS} objets au plus`), sons.non(), null;
    const place = ou ?? trouverPlace(loge, m);
    if (!place) return dire("Plus de place pour lui"), sons.non(), null;
    const o: Objet = { i: numero(), m: m.id, x: 0, z: 0, c, ...place };
    changer({ ...loge, objets: [...loge.objets, o] });
    choisir(o.i);
    sons.poser(Math.min(1, m.l * m.p));
    gens[0]?.ressentir("emerveille", temps, 1.4);
    return o.i;
  }
  function ranger(i: number) {
    const partis = new Set([i, ...avecDessus(loge, i).map((o) => o.i)]);
    choisi = null;
    changer({ ...loge, objets: loge.objets.filter((o) => !partis.has(o.i)) });
    rapprocher();
    sons.ranger();
  }
  function tourner(n = 1) {
    const o = objet(choisi);
    const q = o && am.tourner(loge, o, n);
    if (!q) {
      if (o) (sons.non(), secouer(o.i));
      return;
    }
    changer(am.remplacer(loge, q));
    sons.tourner();
  }
  const secouer = (i: number) => {
    const v = decor.vivant(i);
    if (v) v.secoue = 1;
  };
  function choisir(i: number | null) {
    choisi = i;
    peindre();
    if (!prise) rapprocher();
  }
  /** Au téléphone, la vue s'approche de l'objet choisi, puis reprend du recul. */
  function rapprocher() {
    if (mode !== "amenager" || large.matches) return;
    const v = choisi === null ? null : decor.vivant(choisi);
    if (v) cadrer([v.but.x * 0.9, Math.min(1.6, v.but.y * 0.8 + 0.5), v.but.z * 0.9], couche.matches ? 0.66 : 0.52, Infinity);
    else reprendre();
  }

  /* ── Les mots ── */
  let effacer = 0;
  function taire() {
    clearTimeout(effacer);
    delete $("#mot").dataset.ici;
  }
  function dire(texte: string, { html = false, ms = 2600 }: { html?: boolean; ms?: number } = {}) {
    const m = $("#mot");
    if (html) m.innerHTML = texte;
    else m.textContent = texte;
    m.dataset.ici = "";
    clearTimeout(effacer);
    effacer = window.setTimeout(() => delete m.dataset.ici, ms);
  }

  /* ── Le panneau ── */
  const pastille = (c: readonly string[]) => `background:linear-gradient(135deg,${c[0]} 0 50%,${c[1] ?? c[0]} 50%)`;
  const vignette = (cle: string) => {
    const [feuille, i, colonnes, lignes] = (VIGNETTES as unknown as Record<string, [string, number, number, number]>)[cle] ?? ["", 0, 1, 1];
    const x = colonnes > 1 ? ((i % colonnes) / (colonnes - 1)) * 100 : 0;
    const y = lignes > 1 ? (Math.floor(i / colonnes) / (lignes - 1)) * 100 : 0;
    return `<span class="image" style="background-image:url(${FICHIERS || "/loges/dist/fichiers"}/vignettes/${feuille}.webp);background-size:${colonnes * 100}% ${lignes * 100}%;background-position:${x}% ${y}%"></span>`;
  };
  const tuile = (attr: string, cle: string, nom: string, plus = "", ici = false) => `<button type="button" class="tuile" ${attr} aria-pressed="${ici}">${vignette(cle)}<span class="nom">${nom}</span>${plus}</button>`;
  const couleurs = (quoi: string, liste: readonly (readonly string[])[], n: number) =>
    `<div class="couleurs" role="group" aria-label="Couleurs">${liste.map((c, i) => `<button type="button" class="couleur" data-${quoi}="${i}" aria-pressed="${i === n}" aria-label="Couleur ${i + 1}" style="${pastille(c)}"></button>`).join("")}</div>`;

  let peint = "";
  function contenu(): string {
    const p = profilDe(moi);
    if (rayon === "ambiances") return `<div class="grille larges">${AMBIANCES.map((a) => tuile(`data-ambiance="${a.id}"`, `ambiance:${a.id}`, a.nom)).join("")}</div>`;
    if (rayon === "piece") {
      const mur = MURS.find((q) => q.id === loge.mur)!;
      const sol = SOLS.find((q) => q.id === loge.sol)!;
      return `<div class="moitie"><h3>Murs</h3>${couleurs("cm", mur.couleurs, loge.cm % mur.couleurs.length)}</div><div class="grille larges">${MURS.map((q) => tuile(`data-mur="${q.id}"`, `mur:${q.id}`, q.nom, "", q.id === loge.mur)).join("")}</div>
        <div class="moitie"><h3>Sol</h3>${couleurs("cs", sol.couleurs, loge.cs % sol.couleurs.length)}</div><div class="grille larges">${SOLS.map((q) => tuile(`data-sol="${q.id}"`, `sol:${q.id}`, q.nom, "", q.id === loge.sol)).join("")}</div>`;
    }
    if (rayon === "compagnon")
{
      const amis = (l: readonly string[], serre = "") => `<div class="grille${serre}">${l.map((c) => tuile(`data-compagnon="${c}"`, `compagnon:${c}`, COMPAGNONS[c].nom, "", loge.compagnon === c)).join("")}</div>`;
      const grandir = LIGNEES.filter((l) => l.ids.length > 1);
      return `${amis(NOMS_COMPAGNONS.filter((c) => !COMPAGNONS[c].lignee))}${amis(LIGNEES.filter((l) => l.ids.length === 1).flatMap((l) => l.ids))}<h3>Ils grandissent</h3>${grandir.map((l) => amis(l.ids, " trois")).join("")}`;
    }
    if (rayon === "trophees") {
      const poses = new Set(loge.objets.map((o) => o.m));
      const gagnes = TROPHEES.map((m) => ({ m, k: metal(p, m.id), s: p.scores[m.id] ?? 0 })).sort((a, b) => (b.k ?? -1) - (a.k ?? -1) || b.s / b.m.trophee!.but - a.s / a.m.trophee!.but);
      return `<div class="grille">${gagnes
        .map(({ m, k, s }) => {
          const suite = k === null ? paliers(m.id)[0] : k < 2 ? paliers(m.id)[k + 1] : 0;
          const jauge = suite ? `<span class="jauge" style="--k:${Math.min(1, s / suite)}"><i></i>${s.toLocaleString("fr")} / ${suite.toLocaleString("fr")}</span>` : `<span class="jauge pleine">${s.toLocaleString("fr")}${m.trophee!.unite.length < 3 ? ` ${m.trophee!.unite}` : ""}</span>`;
          return `<button type="button" class="tuile trophee" ${k === null ? `data-verrou="${m.id}"` : `data-objet="${m.id}"`} data-metal="${k === null ? "aucun" : METAUX[k]}" aria-pressed="${poses.has(m.id)}" title="${m.trophee!.quoi}">${vignette(`${m.id}:${k ?? 2}`)}<span class="nom">${m.nom}</span>${jauge}</button>`;
        })
        .join("")}</div><h3>Pour les montrer</h3><div class="grille">${CATALOGUE.filter((m) => m.rayon === "trophees" && !m.trophee).map((m) => tuile(`data-objet="${m.id}"`, m.id, m.nom)).join("")}</div>`;
    }
    return `<div class="grille">${CATALOGUE.filter((m) => m.rayon === rayon).map((m) => tuile(`data-objet="${m.id}"`, m.id, m.nom)).join("")}</div>`;
  }
  /** Les réglages de l'objet choisi : dans une bulle au-dessus de lui sur ordinateur, à la place du panneau au téléphone. */
  function reglages(): string {
    const o = objet(choisi);
    if (!o) return "";
    const m = meubleDe(o);
    const versions =
      m.id === "affiche-jeu" ? `<div class="couleurs affiches">${AFFICHES.map(([a, n], i) => `<button type="button" class="affiche" data-c="${i}" aria-pressed="${i === (o.c ?? 0) % AFFICHES.length}" aria-label="${n}" style="background-image:url(${lien(`/jeux/affiches/${a}.webp`)})"></button>`).join("")}</div>`
      : m.id === "cadre-photo" ? `<div class="couleurs affiches">${PORTRAITS.map((a, i) => `<button type="button" class="affiche portrait" data-c="${i}" aria-pressed="${i === (o.c ?? 0) % PORTRAITS.length}" aria-label="${surnomDe(a)}" style="background-image:url(${lien(`/bande/portraits/${a}-128.webp`)})"></button>`).join("")}</div>`
      : m.trophee ? `<p class="gagne" data-metal="${METAUX[(o.c ?? 0) as 0 | 1 | 2]}">${m.trophee.quoi}<b>${(profilDe(moi).scores[m.id] ?? 0).toLocaleString("fr")}</b></p>`
      : m.couleurs && m.couleurs.length > 1 ? couleurs("c", m.couleurs, (o.c ?? 0) % m.couleurs.length) : "";
    return `<strong class="nom">${m.nom}</strong>${versions}<div class="gestes">
      ${o.mur ? "" : `<button type="button" class="outil" data-geste="tourner">${icone("tourner")}<span>Tourner</span></button>`}
      ${m.lampe ? `<button type="button" class="outil" data-geste="allumer" aria-pressed="${estAllume(o)}">${icone("ampoule")}<span>${estAllume(o) ? "Éteindre" : "Allumer"}</span></button>` : ""}
      <button type="button" class="outil" data-geste="ranger">${icone("ranger")}<span>Ranger</span></button>
      <button type="button" class="outil fini" data-geste="fini">${icone("coche")}<span>C'est bon</span></button></div>`;
  }

  const retour = $("#retour");
  function peindre() {
    const n = neufs().size;
    $("#neufs").hidden = !n;
    $("#neufs").textContent = String(n);
    $("#neufs").setAttribute("aria-label", `${n} nouveautés`);
    racine.dataset.mode = mode;
    racine.dataset.theme = mode !== "couloir" && loge.heure === "nuit" ? "sombre" : "clair";
    racine.toggleAttribute("data-choisi", mode === "amenager" && choisi !== null);
    $("#titre").textContent = mode === "couloir" ? "Le couloir" : `La loge ${surnomDansPhrase(hote, { de: "de " })}`;
    const portrait = $<HTMLImageElement>("#portrait");
    const src = lien(`/bande/portraits/${mode === "couloir" ? moi : hote}-128.webp`);
    if (!portrait.src.endsWith(src)) portrait.src = src;
    $("#qui").toggleAttribute("data-fixe", mode !== "vivre");
    retour.hidden = mode !== "couloir" && mode !== "visite";
    retour.setAttribute("aria-label", mode === "visite" ? "Retourner dans le couloir" : "Rentrer dans ma loge");
    for (const b of document.querySelectorAll<HTMLButtonElement>("#heures button")) b.setAttribute("aria-pressed", String(b.dataset.heure === loge.heure));
    $<HTMLButtonElement>("#defaire").disabled = !passe.length;
    $<HTMLButtonElement>("#refaire").disabled = !futur.length;
    if (mode !== "amenager") return void (peint = "");
    const cle = JSON.stringify([rayon, rayon === "piece" ? [loge.mur, loge.sol, loge.cm, loge.cs] : 0, rayon === "compagnon" ? loge.compagnon : 0, rayon === "trophees" ? loge.objets.map((o) => o.m) : 0, moi]);
    if (cle !== peint) {
      const memeRayon = peint.startsWith(`["${rayon}"`);
      peint = cle;
      const c = $("#contenu");
      const haut = c.scrollTop;
      const gauches = [...c.querySelectorAll(".grille")].map((g) => g.scrollLeft);
      c.innerHTML = contenu();
      c.scrollTop = memeRayon ? haut : 0;
      if (memeRayon) c.querySelectorAll(".grille").forEach((g, i) => (g.scrollLeft = gauches[i] ?? 0));
      for (const b of document.querySelectorAll<HTMLButtonElement>("#onglets button")) {
        const ici = b.dataset.rayon === rayon;
        b.setAttribute("aria-selected", String(ici));
        b.tabIndex = ici ? 0 : -1;
        if (ici && !memeRayon) {
          // Seule la rangée d'onglets défile, jamais l'écran entier.
          const r = $("#onglets");
          r.scrollTo({ left: b.offsetLeft - r.offsetLeft - (r.clientWidth - b.offsetWidth) / 2, top: b.offsetTop - r.offsetTop - (r.clientHeight - b.offsetHeight) / 2, behavior: calme ? "auto" : "smooth" });
        }
      }
    }
    const r = reglages();
    const bulle = $("#bulle");
    if (bulle.dataset.quoi !== r) {
      bulle.dataset.quoi = r;
      const g = bulle.querySelector(".couleurs")?.scrollLeft ?? 0;
      if (r) bulle.innerHTML = r;
      const n = bulle.querySelector(".couleurs");
      if (n) n.scrollLeft = g;
    }
    bulle.inert = !r;
  }

  /* ── Passer d'un moment à l'autre ── */
  const voile = $("#voile");
  async function fondu(f: () => void, attente = 0) {
    await new Promise((r) => setTimeout(r, attente));
    voile.dataset.ici = "";
    await new Promise((r) => setTimeout(r, calme ? 60 : 260));
    f();
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    delete voile.dataset.ici;
  }
  function amenager(oui: boolean) {
    mode = oui ? "amenager" : "vivre";
    lieu.amenage = oui;
    choisi = null;
    if (oui) {
      but.pente = 0.72;
      but.suit = vise = false;
      but.zoom = large.matches ? 1 : 0.92;
    } else recadrer();
    gens[0]?.lever(lieu);
    gens[0]?.patienter(4);
    if (!oui) (sons.magie(), gens[0]?.ressentir("victoire", temps, 2), gens[0]?.sauter(lieu));
    else sons.clic();
    peindre();
  }
  function allerCouloir() {
    sons.porte();
    const depuis = mode === "visite" ? hote : moi;
    void fondu(() => {
      void charger(moi).then((modele) => {
        couloir.ouvrir(PROFILS.findIndex((p) => p.id === depuis), { modele, proportions: PROPORTIONS[moi as IdAnimable] }, charger, neufs());
        mode = "couloir";
        arrivee++;
        peindre();
      });
    });
  }
  function rentrer() {
    void fondu(() => {
      mode = "vivre";
      passe.length = futur.length = 0;
      recadrer(true);
      void emmenager(chezMoi(), moi, null);
    });
  }
  function entrer(i: number) {
    if (!couloir.entrer(i)) return;
    const p = PROFILS[i];
    void fondu(() => {
      if (p.id === moi) {
        mode = "vivre";
        recadrer(true);
        return void emmenager(chezMoi(), moi, null);
      }
      mode = "visite";
      recadrer(true);
      void emmenager(logeDe(p), p.id, moi);
    }, calme ? 0 : 1050);
  }

  /* ── Le regard ── */
  const fov = 0.5;
  const but = { lacet: 0.62, pente: 0.46, zoom: 1, cible: [0, 1.15, 0.1] as P3, suit: false };
  const vue: Vue = { cible: [...but.cible], lacet: but.lacet, pente: but.pente, dist: 17, fov, marges: [0, 0, 0, 0] };
  let L = 1;
  let H = 1;
  const pres = () => (L < 600 ? 0.58 : 0.72);
  function recadrer(net = false) {
    but.lacet = 0.62;
    but.pente = 0.46;
    // Au téléphone debout, on s'approche et on suit la figurine : la pièce entière y serait minuscule.
    vise = false;
    jusqua = Infinity;
    but.suit = H > L * 1.1;
    but.zoom = but.suit ? pres() : 0.9;
    if (!but.suit) but.cible = [0, 1.15, 0.1];
    if (net) (Object.assign(vue, { lacet: but.lacet, pente: but.pente }), (vue.cible = [...but.cible]), (marges = marges.map((_, i) => margesVoulues()[i]) as typeof marges), (vue.dist = distance()));
  }
  let marges: [number, number, number, number] = [0, 0, 0, 0];
  function margesVoulues(): [number, number, number, number] {
    if (mode === "couloir") return large.matches ? [70, 0, 150, 0] : couche.matches ? [8, 0, 0, 0] : [76, 0, 110, 0];
    if (mode === "amenager") return large.matches ? [84, 416, 24, 24] : couche.matches ? [46, Math.min(L * 0.46, 380), 0, 0] : [64, 0, $("#panneau").offsetHeight || H * 0.4, 0];
    return large.matches ? [72, 30, 104, 30] : couche.matches ? [34, 70, 4, 40] : [70, 0, 90, 0];
  }
  /** La distance pour voir toute la pièce dans la place libre. */
  function distance() {
    const [mh, md, mb, mg] = marges;
    const ty = Math.tan(fov / 2) * Math.max(0.2, (H - mh - mb) / H);
    const tx = Math.tan(fov / 2) * (L / H) * Math.max(0.2, (L - mg - md) / L);
    const [sl, cl, sp, cp] = [Math.sin(but.lacet), Math.cos(but.lacet), Math.sin(but.pente), Math.cos(but.pente)];
    let d = 6;
    for (const [x, y, z] of [[-4.2, -0.5, 3.45], [4.2, -0.5, 3.45], [-4.2, 3.7, -3.45], [4.2, 3.7, -3.45], [but.lacet > 0 ? -4.2 : 4.2, 3.7, 3.4], [-4.2, -0.5, -3.45], [4.2, -0.5, -3.45]]) {
      const [a, b, c] = [x, y - 1.15, z - 0.1];
      const droite = a * cl - c * sl;
      const vers = (a * sl + c * cl) * cp + b * sp;
      const haut = b * cp - (a * sl + c * cl) * sp;
      d = Math.max(d, vers + Math.abs(droite) / tx, vers + Math.abs(haut) / ty);
    }
    return d * 1.02 * but.zoom;
  }
  function regarderAutour(dt: number) {
    const k = calme ? 1 : 1 - Math.exp(-dt * 9);
    const lent = calme ? 1 : 1 - Math.exp(-dt * 5);
    marges = margesVoulues().map((v, i) => marges[i] + (v - marges[i]) * lent) as typeof marges;
    vue.marges = marges;
    const p = mode === "visite" ? gens[1] : gens[0];
    if (but.suit && p && mode !== "amenager") {
      const o = p.ou();
      but.cible = [o.x * 0.62, 1.0, o.z * 0.5];
    } else if (!but.suit && !vise) but.cible = [0, mode === "amenager" ? 0.8 : 1.15, 0.1];
    vue.lacet += (but.lacet - vue.lacet) * k;
    vue.pente += (but.pente - vue.pente) * k;
    vue.cible = vue.cible.map((v, i) => v + (but.cible[i] - v) * lent * 0.6) as P3;
    vue.dist += (distance() - vue.dist) * lent;
  }
  /** Un trophée que l'on regarde de près. */
  let vise = false;
  let jusqua = Infinity;
  /** Regarde ce point de près, un moment ou jusqu'à nouvel ordre. */
  function cadrer(c: P3, zoom: number, duree: number) {
    vise = true;
    but.suit = false;
    but.cible = c;
    but.zoom = zoom;
    jusqua = temps + duree;
  }
  function reprendre() {
    vise = false;
    jusqua = Infinity;
    but.suit = mode !== "amenager" && H > L * 1.1;
    but.zoom = mode === "amenager" ? (large.matches ? 1 : 0.92) : but.suit ? pres() : 0.9;
  }
  const approcher = (v: Vivant) => cadrer([v.x, v.y + (v.o.mur ? 0 : v.m.h * 0.5), v.z], H > L ? 0.26 : 0.3, Infinity);

  /* ── Les gestes ── */
  const doigts = new Map<number, { x: number; y: number }>();
  let prise: { x: number; y: number; quand: number; bouge: boolean; quoi: "vue" | "objet"; v: Vivant | null; avant: Loge; bon: Loge; h: number; dx: number; dz: number; vx: number; tactile: boolean } | null = null;
  let ecart = 0;
  let survol: Vivant | null = null;
  let curseur: P3 | null = null;
  const point = (e: PointerEvent) => {
    const r = toile.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  /** La personne ou le compagnon sous le doigt. */
  function quiEstLa(x: number, y: number): Personne | Compagnon | null {
    let mieux: { q: Personne | Compagnon; d: number } | null = null;
    for (const q of [...gens, ...(ami ? [ami] : [])]) {
      const o = q.ou();
      const h = "haut" in q ? 1.35 : 0.62;
      const bas = moteur!.projeter([o.x, o.y + 0.05, o.z]);
      const haut = moteur!.projeter([o.x, o.y + h, o.z]);
      const r = Math.max(20, Math.abs(bas.y - haut.y) * 0.42);
      const cy = (bas.y + haut.y) / 2;
      if (Math.abs(x - bas.x) > r || Math.abs(y - cy) > Math.abs(bas.y - haut.y) / 2 + 10) continue;
      const d = Math.abs(x - bas.x);
      if (!mieux || d < mieux.d) mieux = { q, d };
    }
    return mieux?.q ?? null;
  }
  toile.addEventListener("pointerdown", (e) => {
    if (e.button > 0) return;
    sons.ouvrir();
    const p = point(e);
    doigts.set(e.pointerId, p);
    toile.setPointerCapture(e.pointerId);
    if (doigts.size === 2) {
      if (prise?.quoi === "objet" && prise.bouge) lacher(true);
      const [a, b] = [...doigts.values()];
      ecart = Math.hypot(a.x - b.x, a.y - b.y);
      prise = null;
      return;
    }
    const r = moteur.rayon(p.x, p.y);
    const touche = mode === "amenager" ? decor.viser(r.o, r.d) : null;
    prise = { ...p, quand: performance.now(), bouge: false, quoi: touche ? "objet" : "vue", v: touche?.v ?? null, avant: loge, bon: loge, h: 0, dx: 0, dz: 0, vx: 0, tactile: e.pointerType !== "mouse" };
    if (touche) {
      const { v } = touche;
      const h = v.m.pose === "mur" || v.m.pose === "plafond" || v.m.pose === "tapis" ? 0 : Math.max(0, r.o[1] + r.d[1] * Math.max(0, touche.t));
      prise.h = v.o.sur !== undefined ? 0 : h;
      if (v.o.mur) {
        const t = touche.t;
        const q: P3 = [r.o[0] + r.d[0] * t, r.o[1] + r.d[1] * t, r.o[2] + r.d[2] * t];
        prise.dx = v.o.x - (v.o.mur === "fond" ? q[0] : v.o.mur === "gauche" ? -q[2] : q[2]);
        prise.dz = (v.o.y ?? 0) - q[1];
      } else if (v.o.sur === undefined && r.d[1] < 0) {
        const t = ((v.m.pose === "plafond" ? SALLE.h - v.m.h * 0.6 : prise.h) - r.o[1]) / r.d[1];
        prise.dx = v.o.x - (r.o[0] + r.d[0] * t);
        prise.dz = v.o.z - (r.o[2] + r.d[2] * t);
      }
    }
  });
  function lacher(retour = false) {
    if (!prise?.v) return;
    const v = prise.v;
    v.tenu = false;
    v.alerte = 0;
    const { avant, bon } = prise;
    const o = loge.objets.find((q) => q.i === v.o.i);
    const tient = o && libre(loge, o);
    if (retour || !tient) sons.non();
    else {
      sons.poser(Math.min(1, v.m.l * v.m.p));
      if (!v.o.mur && v.o.sur === undefined && !calme) for (const s of [-1, 1]) gerbe.lancer("halo", v.but.x + s * v.m.l * 0.45, 0.08, v.but.z + v.m.p * 0.35, 2, { taille: 0.16, vie: 0.5, monte: 0.08, force: 0.4 });
    }
    // On range le déplacement en un seul pas : annuler revient d'où il venait.
    const fin = retour ? avant : tient ? loge : bon;
    loge = avant;
    if (JSON.stringify(fin) !== JSON.stringify(avant)) changer(fin);
    else (placer(), peindre());
  }
  toile.addEventListener("pointermove", (e) => {
    const p = point(e);
    if (!doigts.has(e.pointerId)) {
      // La souris passe : ce qui répond s'éclaire.
      if (e.pointerType !== "mouse") return;
      const r = moteur.rayon(p.x, p.y);
      curseur = r.o;
      if (mode === "couloir") {
        const i = couloir.porte(r.o, r.d);
        couloir.survoler(i);
        toile.style.cursor = i >= 0 ? "pointer" : "grab";
        return;
      }
      const touche = decor.viser(r.o, r.d);
      const sert = touche && (mode === "amenager" || touche.v.m.geste || touche.v.m.lampe || touche.v.m.trophee) ? touche.v : null;
      survol = sert;
      toile.style.cursor = sert || (mode !== "amenager" && quiEstLa(p.x, p.y)) ? (mode === "amenager" ? "grab" : "pointer") : "default";
      return;
    }
    const avant = doigts.get(e.pointerId)!;
    doigts.set(e.pointerId, p);
    if (doigts.size === 2) {
      const [a, b] = [...doigts.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (mode !== "couloir" && ecart > 0) {
        but.zoom = Math.max(0.3, Math.min(1.15, (but.zoom * ecart) / Math.max(20, d)));
        glisserVue(-(p.x - avant.x) / 2, -(p.y - avant.y) / 2);
      }
      ecart = d;
      return;
    }
    if (!prise) return;
    if (!prise.bouge && Math.hypot(p.x - prise.x, p.y - prise.y) < (prise.tactile ? 8 : 4)) return;
    if (!prise.bouge) {
      prise.bouge = true;
      if (prise.quoi === "objet" && prise.v) {
        // Un grand tapis se tire seulement s'il est déjà choisi : sinon on tournerait la vue sans le vouloir.
        if (prise.v.m.pose === "tapis" && choisi !== prise.v.o.i) prise.quoi = "vue";
        else {
          prise.v.tenu = true;
          choisir(prise.v.o.i);
          sons.prendre();
        }
      }
    }
    const [dx, dy] = [p.x - avant.x, p.y - avant.y];
    if (mode === "couloir") {
      const k = (vue2.dist * Math.tan(0.25) * 2) / H;
      couloir.glisser(dx * k);
      prise.vx = prise.vx * 0.6 + ((dx * k) / Math.max(0.008, (performance.now() - prise.quand) / 1000)) * 0.4;
      prise.quand = performance.now();
      return;
    }
    if (prise.quoi === "vue") {
      const k = petit ? 0.0062 : 0.0042;
      but.lacet = Math.max(-1.2, Math.min(1.2, but.lacet - dx * k));
      but.pente = Math.max(0.1, Math.min(1.25, but.pente + dy * k * 0.8));
      return;
    }
    deplacer(p);
  });
  /** L'objet tenu suit le doigt. */
  function deplacer(p: { x: number; y: number }) {
    if (!prise?.v) return;
    const v = prise.v;
    const o = loge.objets.find((q) => q.i === v.o.i);
    if (!o) return;
    // Un petit objet se montre au-dessus du doigt, pour ne pas être caché dessous.
    const r = moteur!.rayon(p.x, p.y - (prise.tactile && v.m.pose === "objet" ? 34 : 0));
    const q = am.viser(loge, decor, o, r, prise);
    if (!q || JSON.stringify(q) === JSON.stringify(o)) return;
    loge = am.remplacer(loge, q);
    const bon = libre(loge, q);
    if (bon) prise.bon = loge;
    v.alerte = bon ? 0 : 1;
    decor.poser(loge, temps);
    if ((q.sur ?? -1) !== (o.sur ?? -1) || q.mur !== o.mur) sons.clic();
  }
  /** Au téléphone, tenu contre un bord, il entraîne la vue avec lui. */
  function entrainer(dt: number) {
    const p = prise?.tactile && prise.quoi === "objet" && prise.bouge ? [...doigts.values()][0] : null;
    if (!p || large.matches || but.zoom > 0.8) return; // toute la pièce se voit déjà
    const bord = (v: number, a: number, b: number) => (v < a + 54 ? (v - a - 54) / 54 : v > b - 54 ? (v - b + 54) / 54 : 0);
    const [dx, dy] = [bord(p.x, marges[3], L - marges[1]), bord(p.y, marges[0], H - marges[2])].map((v) => Math.max(-1, Math.min(1, v)));
    if (!dx && !dy) return;
    glisserVue(dx * dt * 230, dy * dt * 230);
    deplacer(p);
  }
  const finir = (e: PointerEvent) => {
    if (!doigts.delete(e.pointerId)) return;
    ecart = 0;
    const g = prise;
    prise = null;
    if (!g) return;
    if (g.bouge) {
      if (g.quoi === "objet") {
        prise = g;
        lacher(e.type === "pointercancel");
        prise = null;
        rapprocher();
      } else if (mode === "couloir") couloir.lancer(performance.now() - g.quand < 90 ? -g.vx : 0);
      return;
    }
    if (e.type === "pointercancel") return;
    toucher(g.x, g.y, g.v);
  };
  toile.addEventListener("pointerup", finir);
  toile.addEventListener("pointercancel", finir);
  toile.addEventListener("pointerleave", () => ((survol = null), (curseur = null), couloir.survoler(-1)));
  toile.addEventListener("wheel", (e) => {
    e.preventDefault();
    if (mode === "couloir") {
      couloir.glisser(-(Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * 0.006);
      return;
    }
    but.zoom = Math.max(0.3, Math.min(1.15, but.zoom * Math.exp(e.deltaY * 0.0012)));
  }, { passive: false });
  /** Glisse à deux doigts : la vue se déplace dans la pièce. */
  function glisserVue(dx: number, dy: number) {
    but.suit = false;
    vise = true;
    jusqua = Infinity;
    const k = (vue.dist * Math.tan(fov / 2) * 2) / H;
    const [s, c] = [Math.sin(vue.lacet), Math.cos(vue.lacet)];
    const [a, b] = [dx * k, (dy * k) / Math.max(0.35, Math.sin(vue.pente))];
    but.cible = [Math.max(-4, Math.min(4, but.cible[0] + a * c + b * s)), but.cible[1], Math.max(-3, Math.min(3, but.cible[2] - a * s + b * c))];
  }

  /** Un toucher simple. */
  function toucher(x: number, y: number, tenu: Vivant | null) {
    const r = moteur!.rayon(x, y);
    if (mode === "couloir") {
      const i = couloir.porte(r.o, r.d);
      if (i >= 0) entrer(i);
      return;
    }
    if (mode === "amenager") {
      if (tenu) (sons.clic(), choisir(tenu.o.i), secouer(tenu.o.i));
      else if (choisi !== null) choisir(null);
      return;
    }
    if (vise && !coucou) reprendre();
    const pers = quiEstLa(x, y);
    if (pers) {
      if ("caresser" in pers) return pers.caresser(lieu);
      const q = pers;
      q.sauter(lieu);
      q.ressentir((["rire", "clin", "langue", "amoureux", "waouh", "malicieux"] as const)[Math.floor(Math.random() * 6)], temps, 1.8);
      gerbe.lancer("coeur", q.ou().x, q.ou().y + 1.5, q.ou().z, 3, { taille: 0.1 });
      return sons.coeur();
    }
    const moiIci = mode === "visite" ? gens[1] : gens[0];
    const touche = decor.viser(r.o, r.d, (v) => v.m.pose !== "tapis");
    if (touche) {
      const { v } = touche;
      const o = v.o;
      if (v.m.trophee) {
        approcher(v);
        const s = profilDe(hote).scores[v.m.id] ?? 0;
        dire(`<b>${v.m.nom}</b>${v.m.trophee.quoi} : ${s.toLocaleString("fr")}`, { html: true });
        sons.magie();
        gerbe.lancer("etincelle", v.x, v.y + 0.4, v.z, 6, { taille: 0.06, force: 0.35, monte: 0.3 });
        moiIci?.utiliser(lieu, o, gens);
        return;
      }
      const deja = moiIci?.but()?.i === o.i;
      if (v.m.geste && !deja && moiIci?.utiliser(lieu, o, gens)) return secouer(o.i), sons.clic();
      if (v.m.lampe) {
        const q: Objet = estAllume(o) === (v.m.allume ?? true) ? { ...o, e: 1 } : { ...o, e: undefined };
        loge = am.remplacer(loge, q);
        placer();
        sons.lampe(estAllume(q));
        if (mode === "vivre") garder(`loges:${moi}`, loge);
        return;
      }
      secouer(o.i);
      sons.poser(0.2);
      return;
    }
    const t = -r.o[1] / r.d[1];
    const [a, b] = [r.o[0] + r.d[0] * t, r.o[2] + r.d[2] * t];
    if (t > 0 && Math.abs(a) < SALLE.l / 2 && Math.abs(b) < SALLE.p / 2 && moiIci) {
      gerbe.lancer("halo", a, 0.05, b, 2, { taille: 0.2, vie: 0.5, monte: 0.02, force: 0.1 });
      moiIci.aller(lieu, a, b);
      moiIci.patienter(7);
    }
  }

  /* ── Les boutons ── */
  $("#onglets").innerHTML = RAYONS.map(([id, nom, ic]) => `<button type="button" role="tab" data-rayon="${id}" aria-selected="false">${icone(ic)}<span>${nom}</span></button>`).join("");
  $("#onglets").addEventListener("click", (e) => {
    const b = (e.target as Element).closest<HTMLElement>("[data-rayon]");
    if (!b) return;
    rayon = b.dataset.rayon as Rayon;
    sons.ouvrir();
    sons.clic();
    peindre();
  });
  $("#onglets").addEventListener("keydown", (e) => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    e.stopPropagation();
    rayon = RAYONS[(RAYONS.findIndex((r) => r[0] === rayon) + d + RAYONS.length) % RAYONS.length][0];
    peindre();
    $(`[data-rayon="${rayon}"]`).focus({ preventScroll: true });
  });
  let glisse = false;
  $("#contenu").addEventListener("click", (e) => {
    const b = (e.target as Element).closest<HTMLElement>("button");
    if (!b || glisse) return void (glisse = false);
    sons.ouvrir();
    const d = b.dataset;
    const p = profilDe(moi);
    if (d.objet) {
      const m = parId.get(d.objet)!;
      const pose = m.trophee && loge.objets.find((o) => o.m === m.id);
      if (pose) return choisir(pose.i), secouer(pose.i), sons.clic();
      ajouter(m, undefined, m.trophee ? metal(p, m.id)! : 0);
    } else if (d.verrou) {
      const m = parId.get(d.verrou)!;
      sons.non();
      dire(`${m.trophee!.quoi} : ${(p.scores[m.id] ?? 0).toLocaleString("fr")} / ${paliers(m.id)[0].toLocaleString("fr")}`);
    } else if (d.ambiance) {
      const a = AMBIANCES.find((q) => q.id === d.ambiance)!;
      const l = accorder({ ...structuredClone(a.loge), compagnon: loge.compagnon }, p);
      // De nouveaux numéros : tout arrive, plutôt que de se transformer.
      const n = numero();
      choisi = null;
      rapprocher();
      changer({ ...l, objets: l.objets.map((o) => ({ ...o, i: o.i + n, ...(o.sur !== undefined ? { sur: o.sur + n } : {}) })) });
      sons.magie();
      dire(`<button type="button">${$("#defaire").innerHTML}Remettre ma pièce</button>`, { html: true, ms: 8000 });
      gens[0]?.ressentir("waouh", temps, 2);
    } else if (d.mur) (changer({ ...loge, mur: d.mur, cm: d.mur === loge.mur ? loge.cm : 0 }), sons.poser(0.3));
    else if (d.sol) (changer({ ...loge, sol: d.sol, cs: d.sol === loge.sol ? loge.cs : 0 }), sons.poser(0.3));
    else if (d.cm) (changer({ ...loge, cm: +d.cm }), sons.clic());
    else if (d.cs) (changer({ ...loge, cs: +d.cs }), sons.clic());
    else if (d.compagnon) (changer({ ...loge, compagnon: loge.compagnon === d.compagnon ? null : d.compagnon }), sons.clic());
  });
  // À la souris, on tire une vignette directement dans la pièce.
  $("#contenu").addEventListener("pointerdown", (e) => {
    const b = (e.target as Element).closest<HTMLElement>("[data-objet]");
    if (!b || e.pointerType !== "mouse" || e.button) return;
    const m = parId.get(b.dataset.objet!)!;
    if (m.trophee && loge.objets.some((o) => o.m === m.id)) return;
    const [x0, y0] = [e.clientX, e.clientY];
    let i: number | null = null;
    glisse = false;
    const suivre = (f: PointerEvent) => {
      if (i === null) {
        if (Math.hypot(f.clientX - x0, f.clientY - y0) < 8) return;
        const bord = $("#panneau").getBoundingClientRect().left;
        if (f.clientX > bord) return;
        glisse = true;
        const avant = loge;
        i = ajouter(m, trouverPlace(loge, m) ?? undefined, m.trophee ? metal(profilDe(moi), m.id)! : 0);
        const v = i === null ? undefined : decor.vivant(i);
        if (!v) return fini();
        v.tenu = true;
        prise = { x: 0, y: 0, quand: 0, bouge: true, quoi: "objet", v, avant: loge, bon: loge, h: 0, dx: 0, dz: 0, vx: 0, tactile: false };
        void avant;
      }
      const o = objet(i);
      const p = point(f);
      if (!o || !prise?.v) return;
      const q = am.viser(loge, decor, o, moteur.rayon(p.x, p.y), prise);
      if (!q) return;
      loge = am.remplacer(loge, q);
      const bon = libre(loge, q);
      if (bon) prise.bon = loge;
      prise.v.alerte = bon ? 0 : 1;
      decor.poser(loge, temps);
    };
    const fini = () => {
      removeEventListener("pointermove", suivre);
      removeEventListener("pointerup", fini);
      if (i !== null && prise) {
        const { bon, avant } = prise;
        const v = prise.v!;
        const o = objet(i);
        const tient = o && libre(loge, o);
        v.tenu = false;
        v.alerte = 0;
        prise = null;
        // L'ajout et le déplacement ne font qu'un pas.
        changer(tient ? loge : bon ?? avant, { memoire: false });
        sons.poser(Math.min(1, m.l * m.p));
      }
      setTimeout(() => (glisse = false));
    };
    addEventListener("pointermove", suivre);
    addEventListener("pointerup", fini);
    e.preventDefault();
  });
  $("#bulle").addEventListener("click", (e) => {
    const b = (e.target as Element).closest<HTMLElement>("button");
    const o = objet(choisi);
    if (!b || !o) return;
    const { c, geste } = b.dataset;
    if (c) {
      changer(am.remplacer(loge, { ...o, c: +c }));
      secouer(o.i);
      sons.clic();
    } else if (geste === "tourner") tourner();
    else if (geste === "ranger") ranger(o.i);
    else if (geste === "allumer") {
      const q: Objet = { ...o, e: o.e ? undefined : 1 };
      changer(am.remplacer(loge, q));
      sons.lampe(estAllume(q));
    } else (sons.clic(), choisir(null));
  });
  $("#amenager").addEventListener("click", () => (sons.ouvrir(), amenager(true)));
  $("#fini").addEventListener("click", () => amenager(false));
  $("#visiter").addEventListener("click", () => (sons.ouvrir(), allerCouloir()));
  $("#coucou").addEventListener("click", () => (sons.ouvrir(), faireCoucou()));
  $("#mot").addEventListener("click", (e) => (e.target as Element).closest("button") && (taire(), remonter(passe, futur)));
  $("#maison").addEventListener("click", rentrer);
  retour.addEventListener("click", () => (mode === "visite" ? allerCouloir() : rentrer()));
  $("#defaire").addEventListener("click", () => remonter(passe, futur));
  $("#refaire").addEventListener("click", () => remonter(futur, passe));
  $("#avant").addEventListener("click", () => couloir.vers(couloir.but() - 1));
  $("#apres").addEventListener("click", () => couloir.vers(couloir.but() + 1));
  $("#entrer").addEventListener("click", () => (sons.ouvrir(), entrer(couloir.but())));
  $("#heures").addEventListener("click", (e) => {
    const h = (e.target as Element).closest<HTMLElement>("[data-heure]")?.dataset.heure as Heure | undefined;
    if (!h) return;
    sons.ouvrir();
    sons.lampe(h !== "jour");
    loge = { ...loge, heure: h };
    placer();
    if (mode !== "visite") garder(`loges:${moi}`, loge);
    peindre();
  });
  let muet = lire("loges:muet") === true;
  const son = $("#son");
  const peindreSon = () => (sons.couper(muet), son.setAttribute("aria-pressed", String(!muet)), (son.innerHTML = icone(muet ? "muet" : "son")));
  peindreSon();
  son.addEventListener("click", () => ((muet = !muet), garder("loges:muet", muet), peindreSon(), sons.ouvrir(), sons.clic()));
  // Choisir sa figurine : dans la maquette seulement, pour essayer chaque loge.
  const boite = $<HTMLDialogElement>("#choix");
  $("#figurines").innerHTML = PROFILS.map((p) => `<button type="button" data-moi="${p.id}"><img src="${lien(`/bande/portraits/${p.id}-128.webp`)}" alt="" width="72" height="72"><span>${surnomDe(p.id)}</span></button>`).join("");
  $("#qui").addEventListener("click", () => {
    if (mode !== "vivre") return;
    for (const b of boite.querySelectorAll<HTMLElement>("[data-moi]")) b.setAttribute("aria-pressed", String(b.dataset.moi === moi));
    boite.showModal();
  });
  boite.addEventListener("click", (e) => {
    const id = (e.target as Element).closest<HTMLElement>("[data-moi]")?.dataset.moi;
    if (id || e.target === boite) boite.close();
    if (!id || id === moi) return;
    void fondu(() => {
      moi = id;
      garder("loges:moi", moi);
      passe.length = futur.length = 0;
      void emmenager(chezMoi(), moi, null);
    });
  });

  addEventListener("keydown", (e) => {
    if (boite.open || e.altKey) return;
    const cmd = e.ctrlKey || e.metaKey;
    if (mode === "couloir") {
      if (e.key === "ArrowLeft") couloir.vers(couloir.but() - 1);
      else if (e.key === "ArrowRight") couloir.vers(couloir.but() + 1);
      else if (e.key === "Enter" && (e.target === toile || e.target === document.body)) entrer(couloir.but());
      else if (e.key === "Escape") rentrer();
      return;
    }
    if (mode === "vivre" && !cmd && e.key.toLowerCase() === "e") return amenager(true);
    if (mode !== "amenager") return;
    if (cmd && e.key.toLowerCase() === "z") {
      e.preventDefault();
      return e.shiftKey ? remonter(futur, passe) : remonter(passe, futur);
    }
    if (cmd && e.key.toLowerCase() === "y") return e.preventDefault(), remonter(futur, passe);
    if (cmd) return;
    const o = objet(choisi);
    if (e.key === "Escape") return o ? choisir(null) : amenager(false);
    if (!o) return;
    const f = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (f && !(e.target as Element).closest?.("#onglets")) {
      e.preventDefault();
      // « À droite » se comprend depuis l'écran, quelle que soit la vue.
      const quart = o.mur ? 0 : Math.round(vue.lacet / (Math.PI / 2)) * (Math.PI / 2);
      const [dx, dz] = [f[0] * Math.cos(quart) + f[1] * Math.sin(quart), f[1] * Math.cos(quart) - f[0] * Math.sin(quart)];
      const q = am.pousser(loge, o, dx * PAS * (o.mur === "droite" ? 1 : 1), dz * PAS);
      if (q) changer(am.remplacer(loge, q));
      else sons.non();
    } else if (e.key.toLowerCase() === "r") tourner(e.shiftKey ? -1 : 1);
    else if (e.key === "Delete" || e.key === "Backspace") (e.preventDefault(), ranger(o.i));
  });

  /* ── La boucle ── */
  function tailler() {
    L = toile.clientWidth;
    H = toile.clientHeight;
    moteur!.taille(L, H, sansCarte ? 1 : finesse.valeur());
  }
  new ResizeObserver(() => {
    const debout = H > L * 1.1;
    tailler();
    if (H > L * 1.1 !== debout && mode !== "amenager") recadrer();
  }).observe(toile);
  tailler();
  recadrer();
  marges = margesVoulues();
  vue.dist = distance() * (calme ? 1 : 1.25);

  let vue2: Vue = vue;
  let dernier = 0;
  let sautes = 0;
  const mesures = { image: 0 };
  function image(quand: number) {
    requestAnimationFrame(image);
    const ms = quand - dernier;
    dernier = quand;
    if (demande.has("fige") && !(window as unknown as { avancer?: number }).avancer) return;
    // Un appareil lent : une image sur deux suffit quand rien ne presse.
    if (!sansCarte && finesse.traine(40) && !prise && ++sautes % 2) return;
    if (!sansCarte && finesse.mesurer(ms)) tailler();
    avancer(Math.min(0.05, ms / 1000 || 0.016));
  }
  function avancer(dt: number) {
    temps += dt;
    const debut = performance.now();
    if (mode === "couloir") {
      couloir.vivre(dt, temps, !!prise?.bouge);
      marges = margesVoulues();
      const s = couloir.scene(L, H, temps, marges);
      vue2 = s.vue;
      moteur!.rendre({ ...s, halos: [...s.halos, ...gerbe.vivre(dt)] });
      return;
    }
    if (temps > jusqua) reprendre();
    entrainer(dt);
    // De près, le mur passe derrière le titre : il s'efface.
    racine.toggleAttribute("data-pres", vise && mode !== "amenager");
    regarderAutour(dt);
    lieu.oeil = vue.lacet;
    decor.vivre(dt, temps, vue.lacet);
    const tenu = prise?.quoi === "objet" && prise.bouge ? prise.v : null;
    const choix = choisi === null ? null : decor.vivant(choisi);
    for (const v of decor.vivants()) v.choisi = v === choix ? (tenu ? 0.25 : 0.55 + 0.2 * Math.sin(temps * 4)) : v === survol && mode !== "amenager" ? 0.4 : v === survol ? 0.25 : 0;
    const regard: P3 | null = mode === "amenager" ? (tenu ? [tenu.x, 0, tenu.z] : choix ? [choix.x, 0, choix.z] : null) : null;
    void curseur;
    for (const p of gens) p.vivre(lieu, dt, temps, gens, regard);
    if (ami && gens[0]) ami.vivre(lieu, dt, temps, gens[0]);
    const brille = neuf === null ? undefined : decor.vivant(neuf);
    if (brille && !calme && Math.random() < dt * 2.6) gerbe.lancer("etincelle", brille.x + (Math.random() - 0.5) * brille.m.l, brille.y + (0.3 + Math.random() * 0.8) * brille.m.h, brille.z + brille.m.p * 0.4, 1, { taille: 0.09, force: 0.12, monte: 0.12 });
    if (brille) brille.choisi = Math.max(brille.choisi, 0.22 + 0.16 * Math.sin(temps * 3));
    const s = decor.scene(temps);
    const figurines: PoseFigurine[] = [...s.figurines, ...gens.map((p) => p.pose(temps)), ...(ami ? [ami.pose(0, temps, calme)] : [])];
    const o = objet(choisi);
    // Un projecteur doux suit la figurine : la nuit, on la voit toujours.
    const ici = (mode === "visite" ? gens[1] : gens[0])?.ou();
    const nuit = Math.max(0, 1 - s.clair[1]);
    if (ici && nuit > 0.05) s.lampes = [...s.lampes.slice(0, 5), { x: ici.x + Math.sin(vue.lacet) * 1.1, y: ici.y + 2.1, z: ici.z + Math.cos(vue.lacet) * 1.1, portee: 3, c: [1.25 * nuit, 1.05 * nuit, 0.85 * nuit] }];
    const scene: Scene = {
      ...s,
      vue,
      salle: SALLE,
      figurines,
      halos: [...s.halos, ...gerbe.vivre(dt)],
      grille: tenu ? 1 : mode === "amenager" ? 0.2 : 0,
      empreinte: o && mode === "amenager" ? am.empreinte(loge, o, tenu ? tenu.alerte < 0.5 : true) : null,
      pose: { c: racine.dataset.theme === "sombre" ? [0, 0, 0] : [0.05, 0.07, 0.09], a: racine.dataset.theme === "sombre" ? 0.55 : 0.32, y: -0.5 },
    };
    moteur!.rendre(scene);
    mesures.image += (performance.now() - debut - mesures.image) * 0.05;
    // La bulle suit l'objet choisi, sur ordinateur.
    const bulle = $("#bulle");
    if (large.matches && o && choix) {
      const h = o.mur ? choix.m.h / 2 : choix.m.pose === "plafond" ? 0 : choix.m.h;
      const p = moteur!.projeter([choix.x, choix.y + h + 0.12, choix.z]);
      const [bl, bh] = [bulle.offsetWidth, bulle.offsetHeight];
      const x = Math.max(16 + bl / 2, Math.min(L - marges[1] - bl / 2, p.x));
      const dessous = p.y - bh - 14 < 80;
      const y = dessous ? Math.min(H - bh - 16, moteur!.projeter([choix.x, o.mur ? choix.y - h : 0, choix.z + choix.m.p / 2]).y + 14) : p.y - bh - 14;
      bulle.style.translate = `${Math.round(x - bl / 2)}px ${Math.round(y)}px`;
      bulle.toggleAttribute("data-tenu", !!tenu);
    } else bulle.style.translate = "";
  }
  void emmenager(loge, moi, null);
  void document.fonts?.load("30px Bungee");
  racine.dataset.pret = "";
  if (demande.get("mode") === "amenager") amenager(true);
  if (demande.get("mode") === "couloir") allerCouloir();
  requestAnimationFrame(image);
  void VIDE;
  void HUITIEME;
  // Pour les essais automatiques et les captures.
  Object.assign(window, {
    loges: { avancer, decor, moteur, mesures, etat: () => ({ mode, loge, choisi, moi, hote, passe: passe.length }), gens: () => gens, ami: () => ami, lieu, vue, but, couloir, ajouter, changer, choisir, viserLa: (x: number, y: number, z: number, zoom: number) => ((vise = true), (but.suit = false), (but.cible = [x, y, z]), (but.zoom = zoom)), projeter: moteur.projeter, triangles: decor.triangles, entrer },
  });
}
demarrer();
