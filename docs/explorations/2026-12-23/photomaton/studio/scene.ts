/** L'état d'une photo (de simples données, faciles à garder ou à partager), et ce qui en fait une image. */
import { EXPRESSIONS, etatDe, traits, type NomExpression } from "@/lib/expressions";
import { VISAGES } from "@/lib/visages";
import { ajouterFond, ajouterLampe, recu, type V3 } from "./lumiere";
import { aCacher, ACCESSOIRES, AJUSTEMENTS, COMPAGNONS, GESTES, pieces, teteNue, type Endroit, type Geste, type Tenue } from "./bazar";
import { C, K, lireBras, lireCompagnon, lireDecor, lireFigurine, lireObjet, NB_OS, OS, type Corps, type Squelette } from "./modeles";
import { axes, projection, type Camera, type Lampe, type Modele, type ModeleDecor, type Moteur, type Objet, type Tirage, type Vue } from "./moteur";
import { echelle, ID, mul, suite, tourY, translation } from "@/components/jeux/matrices";
import { poser, type Corpulence, type Os, type Pose } from "./corps";
import { OBJETS, POSES, type NomPose } from "./poses";
import donnees from "./squelette.json";

export type Acteur = {
  cle: number; id: string; x: number; y: number; z: number; /** En degrés. */ lacet: number; taille: number;
  pose: NomPose | "origine"; visage: NomExpression; /** Il regarde l'appareil. */ regarde: boolean; /** La tête, à la main : degrés. */ tourne?: number; penche?: number;
  objet?: string; gaucher?: boolean; /** Chapeau, lunettes… */ tenue?: Tenue;
  /** Pour un compagnon : ce qu'il fait, et à quel instant. */ geste?: Geste; moment?: number;
};
export type Format = "portrait" | "carre" | "paysage" | "histoire";
export const FORMATS: Record<Format, { nom: string; l: number; h: number }> = {
  portrait: { nom: "4:5", l: 4, h: 5 }, carre: { nom: "1:1", l: 1, h: 1 }, paysage: { nom: "16:9", l: 16, h: 9 }, histoire: { nom: "9:16", l: 9, h: 16 },
};
export type Cadre = { azimut: number; hauteur: number; distance: number; cible: [number, number, number]; /** mm, sur un capteur de 36 mm de haut en 3:4. */ focale: number; incline: number; /** 0 à 1. */ flou: number };
export type Scene = {
  decor: NomDecor; fond?: string; format: Format; cadre: Cadre; lumiere: NomLumiere; /** Où est la lampe : degrés autour, au-dessus. */ lampe?: [number, number]; force: number;
  tirage: NomTirage; bord: "aucun" | "blanc" | "legende"; legende: string; pancarte: string; acteurs: Acteur[];
};

export const DECORS = {
  studio: { nom: "Le studio", jeu: "" }, cabine: { nom: "Le photomaton", jeu: "" }, theatre: { nom: "Le théâtre", jeu: "The Jungles" }, stade: { nom: "Le stade", jeu: "La lucarne" }, ring: { nom: "Le ring", jeu: "Le poids lourd" },
  ascenseur: { nom: "L'ascenseur", jeu: "Dernier étage" }, mine: { nom: "La mine", jeu: "Le nain et les 5 questions" }, poste: { nom: "Le poste", jeu: "La balance" }, rue: { nom: "La vieille ville", jeu: "Les neuf vies" },
  bal: { nom: "Le bal", jeu: "Le bal masqué" }, manege: { nom: "Le manège", jeu: "La file" }, bureau: { nom: "Le bureau", jeu: "Le contrat" }, classe: { nom: "La classe", jeu: "Tierlist" },
} as const;
export type NomDecor = keyof typeof DECORS;
export const FONDS = ["#e9e5dc", "#e63b2e", "#f2b632", "#2f8f5b", "#2b6fd6", "#6a4bd8", "#f08fb0", "#23262e"];

type Eclairage = { nom: string; /** Part de la lumière du décor gardée, et sa teinte. */ ambiance: V3; /** Lumière douce ajoutée sur les figurines. */ fond?: V3; lampes: { az: number; ht: number; c: V3; rayon?: number; bord?: number; taille?: number; mobile?: boolean }[]; expo?: number };
export const LUMIERES = {
  decor: { nom: "Celle du décor", ambiance: [1, 1, 1], lampes: [] },
  studio: { nom: "Grand studio", ambiance: [0.55, 0.55, 0.57], lampes: [{ az: -38, ht: 38, c: [0.95, 0.91, 0.84], taille: 0.22, mobile: true }, { az: 150, ht: 35, c: [0.6, 0.68, 0.85], taille: 0.1 }] },
  projecteur: { nom: "Sous le projecteur", ambiance: [0.13, 0.13, 0.17], lampes: [{ az: -14, ht: 58, c: [2.5, 2.25, 1.85], rayon: 2.1, bord: 0.35, taille: 0.04, mobile: true }, { az: 165, ht: 30, c: [0.35, 0.42, 0.7], taille: 0.08 }] },
  flash: { nom: "Coup de flash", ambiance: [0.42, 0.42, 0.46], lampes: [{ az: 4, ht: 9, c: [1.65, 1.65, 1.7], taille: 0.012, mobile: true }] },
  soir: { nom: "Soleil couchant", ambiance: [0.42, 0.33, 0.36], fond: [0.03, 0.02, 0.05], lampes: [{ az: -72, ht: 16, c: [2.5, 1.25, 0.5], taille: 0.05, mobile: true }, { az: 120, ht: 25, c: [0.28, 0.25, 0.55], taille: 0.2 }] },
  neon: { nom: "Néons", ambiance: [0.16, 0.15, 0.24], lampes: [{ az: -62, ht: 14, c: [1.75, 0.22, 0.95], taille: 0.16, mobile: true }, { az: 66, ht: 18, c: [0.12, 0.75, 1.75], taille: 0.16 }, { az: 180, ht: 40, c: [0.5, 0.25, 0.9], taille: 0.1 }] },
  lune: { nom: "Clair de lune", ambiance: [0.13, 0.18, 0.32], fond: [0.01, 0.014, 0.03], lampes: [{ az: 128, ht: 42, c: [0.85, 1.1, 1.65], taille: 0.05, mobile: true }, { az: -30, ht: 25, c: [0.16, 0.2, 0.34], taille: 0.3 }] },
  dessous: { nom: "Histoire qui fait peur", ambiance: [0.07, 0.08, 0.11], lampes: [{ az: 5, ht: -32, c: [1.9, 1.35, 0.75], taille: 0.05, mobile: true }, { az: 170, ht: 40, c: [0.14, 0.18, 0.3], taille: 0.1 }] },
} as const satisfies Record<string, Eclairage>;
export type NomLumiere = keyof typeof LUMIERES;

const T: Tirage = { expo: 1, contraste: 0.22, saturation: 1.06, chaleur: 0, halo: 0.5, vignette: 0.16, grain: 0, noir: 0, delave: 0 };
export const TIRAGES: Record<string, Tirage & { nom: string }> = {
  naturel: { nom: "Naturel", ...T },
  eclat: { nom: "Éclatant", ...T, saturation: 1.3, contraste: 0.42, expo: 1.05 },
  argentique: { nom: "Argentique", ...T, chaleur: 0.5, grain: 0.075, delave: 0.12, saturation: 0.95, vignette: 0.32, halo: 0.9 },
  noir: { nom: "Noir et blanc", ...T, noir: 1, contraste: 0.62, grain: 0.06, vignette: 0.32 },
  polaroid: { nom: "Instantané", ...T, chaleur: 0.25, delave: 0.2, saturation: 0.86, contraste: 0.3, vignette: 0.22, halo: 1 },
  froid: { nom: "Hiver", ...T, chaleur: -0.55, saturation: 0.92, contraste: 0.3 },
  reve: { nom: "Rêve", ...T, halo: 2.4, chaleur: 0.2, contraste: 0.08, delave: 0.08 },
};
export type NomTirage = keyof typeof TIRAGES;

const rad = Math.PI / 180;
export const direction = (az: number, ht: number): V3 => [Math.sin(az * rad) * Math.cos(ht * rad), Math.sin(ht * rad), Math.cos(az * rad) * Math.cos(ht * rad)];
const lineaire = (h: string): V3 => [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }) as unknown as V3;

export const SQUELETTE = donnees as unknown as Squelette;
export const FIGURINES = Object.keys(SQUELETTE);

export function cameraDe(s: Scene, rapport: number): Camera {
  const c = s.cadre, d = direction(c.azimut, c.hauteur);
  const oeil = [0, 1, 2].map((i) => c.cible[i] + d[i] * c.distance) as unknown as V3;
  // la focale est donnée pour un cadre en 3:4 : dans un cadre plus étroit, on recule d'autant ; plus large, on garde la hauteur
  const f = (c.focale / 18) * Math.min(1, Math.max(0.62, rapport / 0.75));
  return { oeil, cible: c.cible, focale: f, incline: c.incline * rad, ouverture: c.flou * 0.24, nette: c.distance };
}

/** Du fichier à la sculpture, et retour. */
const FICHIER = suite(translation(0, C, 0), echelle(K, K, K)), SCULPTURE = suite(echelle(1 / K, 1 / K, 1 / K), translation(0, -C, 0));
/** Au second rang, on monte sur une caisse. */
const HAUT_CAISSE = 0.55, surCaisse = (s: Scene, a: Acteur) => a.y > 0.2 && s.decor !== "theatre";
/** Un compagnon dans la scène : ses pièces là où son geste les met. */
function compagnon(a: Acteur, sol: number): Os {
  const c = COMPAGNONS[a.id], k = (a.taille * c.taille) / K, g = a.geste ?? "repos", quand = GESTES[g].quand, os = new Float32Array(16 * NB_OS);
  const base = suite(translation(a.x, a.y + sol, a.z), tourY(a.lacet * rad), echelle(k, k, k));
  pieces(c, g, quand[(a.moment ?? 0) % quand.length], NB_OS).forEach((M, i) => os.set(mul(mul(base, M), FICHIER), i * 16));
  return { os, bras: [ID, ID], mains: [ID, ID], objet: ID, base, tete: base, epaules: [[a.x, a.y, a.z], [a.x, a.y, a.z]] };
}

type Place = { a: Acteur; /** La pose en cours de route, de l'ancienne à la nouvelle. */ de?: Os; depuis: number };
export type Studio = ReturnType<typeof creerStudio>;

/** Les modèles, chargés une seule fois, et de quoi passer d'une scène à une image. */
export function creerStudio(m: Moteur, racine: string) {
  const decors = new Map<string, Promise<ModeleDecor>>(), objets = new Map<string, Promise<Modele>>(), objetsPrets = new Map<string, Modele>();
  const acteurs = new Map<number, { id: string; sorte: string; mod: Modele; /** Absent pour un compagnon. */ q?: Corpulence; haut: number; visage: string }>();
  const prets = new Map<string, ModeleDecor>();
  let ecrit: WebGLTexture | null = null, texteEcrit = "";

  const objet = (nom: string, dossier = "modeles") => { let p = objets.get(nom); if (!p) objets.set(nom, (p = lireObjet(`${racine}${dossier}/${nom}.corps`).then((c) => { const x = m.envoyer(c); objetsPrets.set(nom, x); return x; }))); return p; };
  /** Le bras d'une figurine, à gauche ou à droite : un seul modèle, sauf si un côté porte quelque chose. */
  const DISSEMBLABLES = ["coureur"], nomBras = (id: string, droit: boolean) => `bras-${id}${!droit && DISSEMBLABLES.includes(id) ? "-g" : ""}`;
  const membre = (nom: string, id: string) => { let p = objets.get(nom); if (!p) objets.set(nom, (p = lireBras(`${racine}modeles/${nom}.corps`, SQUELETTE[id]).then((c) => { const x = m.envoyer(c); objetsPrets.set(nom, x); return x; }))); return p; };
  async function acteur(a: Acteur) {
    const deja = acteurs.get(a.cle), ami = COMPAGNONS[a.id];
    if (ami) {
      if (deja?.id === a.id) return;
      const c = await lireCompagnon(`${racine}bazar/${a.id}.corps`, !!ami.pieces);
      if (deja) m.oublier(deja.mod);
      acteurs.set(a.cle, { id: a.id, sorte: "", mod: m.envoyer(c), haut: c.haut * ami.taille, visage: "" });
      return;
    }
    const origine = a.pose === "origine", nue = teteNue(a.id, a.tenue), cacher = aCacher(a.id, a.tenue), sorte = [origine, nue, !!cacher].join();
    if (deja && deja.id === a.id && deja.sorte === sorte) return;
    const b = SQUELETTE[a.id];
    // deux fois la même figurine : chacune a son visage
    const c = await lireFigurine(`${racine}${origine ? "origine" : "modeles"}/${a.id}${nue ? "-nu" : ""}.corps`, a.id, cacher);
    if (deja) m.oublier(deja.mod);
    const v = VISAGES[a.id], place = v.place ?? [1, 0, 0, 0];
    acteurs.set(a.cle, { id: a.id, sorte, mod: m.envoyer(c), q: { bras: b, corps: c, tete: place, bouche: [v.bouche[0], v.bouche[1], v.oeil[2]] }, haut: c.haut, visage: "" });
  }

  function chargerDecor(nom: string) {
    let d = decors.get(nom);
    if (!d) decors.set(nom, (d = lireDecor(`${racine}decors/${nom}.decor`).then((x) => { if (nom === "studio") x.t.limites.distance[1] = 9.8; /* plus loin, on verrait le bord du papier */ const g = m.envoyerDecor(x); prets.set(nom, g); return g; })));
    return d;
  }
  /** Charge tout ce que demande une scène. */
  async function preparer(s: Scene, suivre?: () => void, encore = () => true) {
    const taches: Promise<unknown>[] = [chargerDecor(s.decor)];
    for (const nom of ["main-ouverte", "main-detendue", "main-poing", "main-pouce", "main-victoire", "main-index"]) taches.push(objet(nom));
    for (const a of s.acteurs) { if (SQUELETTE[a.id] && a.pose !== "origine") for (const d of [false, true]) taches.push(membre(nomBras(a.id, d), a.id)); if (a.objet) taches.push(objet(OBJETS[a.objet].modele)); for (const x of Object.values(a.tenue ?? {})) if (x) taches.push(objet(x, "bazar")); if (surCaisse(s, a)) taches.push(objet("caisse")); }
    await Promise.all(taches);
    for (const a of s.acteurs) { if (!encore()) return; if (!s.acteurs.includes(a)) continue; await acteur(a); suivre?.(); } // un visage à la fois : la page garde la main
    for (const [cle, x] of acteurs) if (!s.acteurs.some((a) => a.cle === cle)) { m.oublier(x.mod); acteurs.delete(cle); }
  }

  function ecrire(texte: string) {
    if (texte === texteEcrit && ecrit) return ecrit;
    texteEcrit = texte;
    const t = document.createElement("canvas"); t.width = 1024; t.height = 490;
    const x = t.getContext("2d")!;
    x.fillStyle = "#1b1c20"; x.textAlign = "center"; x.textBaseline = "middle";
    const mots = texte.trim().toUpperCase().split(/\s+/);
    let lignes = [texte], taille = 230;
    for (; taille > 40; taille -= 6) {
      x.font = `400 ${taille}px "Bowlby One", system-ui, sans-serif`;
      lignes = [];
      let l = "";
      for (const mot of mots) { const e = l ? `${l} ${mot}` : mot; if (l && x.measureText(e).width > 930) { lignes.push(l); l = mot; } else l = e; }
      if (l) lignes.push(l);
      if (lignes.length * taille * 1.02 < 440 && lignes.every((q) => x.measureText(q).width < 940)) break;
    }
    lignes.forEach((l, i) => x.fillText(l, 512, 250 + (i - (lignes.length - 1) / 2) * taille * 1.02));
    return (ecrit = m.ecriture(t, ecrit));
  }

  /** Les poses en route : la durée du passage d'une pose à l'autre. */
  const places = new Map<number, Place & { cleDe: string; dernier: Os }>();
  const DUREE = 420;
  const cleDe = (a: Acteur) => [a.id, a.pose, a.objet, a.gaucher, a.regarde, a.tourne, a.penche, Math.round(a.lacet), a.taille, a.geste, a.moment].join();
  const ressort = (x: number) => (x >= 1 ? 1 : 1 - (1 - x) ** 3 * Math.cos(x * 5));

  /** Tout ce qu'il faut pour dessiner. `essai` : une vignette, qui ne dérange pas les gestes en cours. `t` : l'heure, pour les gestes en cours (Infinity : tout est arrivé). `bouge` dit s'il reste du mouvement. */
  function vue(s: Scene, rapport: number, t = Infinity, essai = false): { v: Vue; bouge: boolean; os: Map<number, Os> } | null {
    const decor = prets.get(s.decor);
    if (!decor) return null;
    const sol = decor.d.t.zone.y;
    const cam = cameraDe(s, rapport), liste: Objet[] = [], os = new Map<number, Os>();
    let bouge = false;
    // les épaules des voisins, pour les bras autour du cou : à la pose tranquille
    const presents = s.acteurs.filter((a) => acteurs.has(a.cle));
    const reglage = (a: Acteur) => ({ x: a.x, y: a.y + sol, z: a.z, lacet: a.lacet * rad, taille: a.taille });
    const epaules = new Map(presents.filter((a) => acteurs.get(a.cle)!.q).map((a) => { const q = acteurs.get(a.cle)!.q!; return [a.cle, poser(q, reglage(a), POSES.hanches).epaules] as const; }));
    for (const a of presents) {
      const x = acteurs.get(a.cle)!, q = x.q;
      if (surCaisse(s, a)) { const mod = objetsPrets.get("caisse"); if (mod) liste.push({ mod, os: suite(translation(a.x, sol, a.z), tourY(a.lacet * rad), echelle(1 / K, a.y / HAUT_CAISSE, 1 / K), FICHIER) }); }
      if (q && x.visage !== `${a.visage}/${a.regarde}`) { x.visage = `${a.visage}/${a.regarde}`; m.visage(x.mod, q.corps, traits(VISAGES[a.id], etatDe(EXPRESSIONS[a.visage].r), 0.35)); }
      const p: Pose = a.pose === "origine" ? { nom: "", g: { main: "poing" }, d: { main: "poing" } } : POSES[a.pose];
      let voisins: [V3 | undefined, V3 | undefined] = [undefined, undefined];
      if (p.g.vers === "voisin" || p.d.vers === "voisin") {
        const cote = [Math.cos(a.lacet * rad), 0, -Math.sin(a.lacet * rad)];
        voisins = [1, -1].map((sens) => {
          let mieux: V3 | undefined, loin = 2.4;
          for (const b of presents) {
            if (b === a || !epaules.has(b.cle)) continue;
            const d = ((b.x - a.x) * cote[0] + (b.z - a.z) * cote[2]) * sens, h = Math.hypot(b.x - a.x, b.z - a.z);
            if (d > 0.35 && h < loin) { loin = h; const e = epaules.get(b.cle)!; mieux = [...e].sort((i, j) => Math.hypot(i[0] - a.x, i[2] - a.z) - Math.hypot(j[0] - a.x, j[2] - a.z))[0]; }
          }
          return mieux;
        }) as [V3 | undefined, V3 | undefined];
      }
      const o = !q ? compagnon(a, sol) : poser(q, reglage(a), p, { regard: a.regarde ? cam.oeil : undefined, voisins, tenue: a.objet && a.pose !== "origine" ? OBJETS[a.objet].tenue : undefined, gaucher: a.gaucher, tete: { tourne: (a.tourne ?? 0) * rad, penche: (a.penche ?? 0) * rad, hoche: 0 } });
      // d'une pose à l'autre : les os glissent, avec un petit rebond
      let place = essai ? { a, depuis: -1e9, cleDe: cleDe(a), dernier: o } as Place & { cleDe: string; dernier: Os } : places.get(a.cle);
      const cle = cleDe(a);
      if (!place) places.set(a.cle, (place = { a, depuis: -1e9, cleDe: cle, dernier: o }));
      if (place.cleDe !== cle) { place.de = place.dernier; place.depuis = t; place.cleDe = cle; }
      const k = t === Infinity ? 1 : Math.min(1, (t - place.depuis) / DUREE);
      let vu = o;
      if (k < 1 && place.de && place.de.os.length === o.os.length) {
        const w = ressort(k), mele = (A: Float32Array, B: Float32Array) => A.map((q0, i) => q0 + (B[i] - q0) * w), dy = Math.sin(Math.PI * Math.min(1, k)) * 0.1;
        vu = { ...o, os: mele(place.de.os, o.os), bras: [mele(place.de.bras[0], o.bras[0]), mele(place.de.bras[1], o.bras[1])], mains: [mele(place.de.mains[0], o.mains[0]), mele(place.de.mains[1], o.mains[1])], objet: mele(place.de.objet, o.objet) };
        for (const M of [vu.os, vu.bras[0], vu.bras[1], vu.mains[0], vu.mains[1], vu.objet]) for (let i = 13; i < M.length; i += 16) M[i] += dy;
        bouge = true;
      }
      place.dernier = vu;
      os.set(a.cle, o);
      liste.push({ mod: x.mod, os: vu.os });
      if (!q) continue;
      for (const [ou, nom] of Object.entries(a.tenue ?? {}) as [Endroit, string | undefined][]) {
        const mod = nom && objetsPrets.get(nom), os0 = (ou === "crane" || ou === "yeux" ? OS.tete : OS.tronc) * 16;
        if (mod) liste.push({ mod, os: suite(vu.os.slice(os0, os0 + 16), SCULPTURE, Float32Array.from(AJUSTEMENTS[a.id][ou]), FICHIER) });
      }
      if (a.pose === "origine") continue;
      const tenue = a.objet ? OBJETS[a.objet].tenue : undefined, cote = a.gaucher ? 0 : 1;
      for (const i of [0, 1] as const) {
        const bras = objetsPrets.get(nomBras(a.id, i === 1));
        if (bras) liste.push({ mod: bras, os: vu.bras[i] });
        const b = tenue ? (i === cote ? tenue.bras : tenue.deux ?? (i ? p.d : p.g)) : i ? p.d : p.g, mod = objetsPrets.get(`main-${b.main}`);
        if (mod) liste.push({ mod, os: vu.mains[i], teinte: q.bras.peau });
      }
      const mod = a.objet && objetsPrets.get(OBJETS[a.objet].modele);
      if (mod) liste.push({ mod, os: vu.objet, ecrit: a.objet === "pancarte" ? ecrire(s.pancarte) : null });
    }
    if (!essai) for (const cle of places.keys()) if (!s.acteurs.some((a) => a.cle === cle)) places.delete(cle);

    // --- La lumière
    const t0 = decor.d.t, E: Eclairage = LUMIERES[s.lumiere], L = new Float32Array(27), lampes: Lampe[] = [];
    const fond: V3 = s.decor === "studio" && s.fond ? (lineaire(s.fond).map((x) => x / 0.78) as unknown as V3) : [1, 1, 1];
    const dehors = Float32Array.from(t0.sh), cle = t0.cle, plein = recu(dehors, cle.vers), part = Math.min(0.75, cle.part) * 0.8;
    // la lampe du décor sort des harmoniques : elle fait de vraies ombres
    const c0 = plein.map((x) => Math.max(0, x) * part) as unknown as V3;
    ajouterLampe(dehors, cle.vers, c0.map((x) => -x) as unknown as V3);
    for (let j = 0; j < 9; j++) for (let k = 0; k < 3; k++) L[j * 3 + k] = dehors[j * 3 + k] * E.ambiance[k];
    if (s.decor === "studio" && s.fond) for (let k = 0; k < 3; k++) for (let j = 0; j < 9; j++) L[j * 3 + k] *= 0.72 + 0.28 * Math.min(1.4, fond[k]);
    lampes.push({ vers: cle.vers, c: c0.map((x, k) => x * E.ambiance[k]) as unknown as V3, rayon: 0, bord: 0, taille: 0.09 });
    ajouterFond(L, E.fond ?? [0, 0, 0]);
    for (const l of E.lampes) {
      const [az, ht] = l.mobile && s.lampe ? s.lampe : [l.az, l.ht], vers = direction(az, ht), c = l.c.map((x) => x * s.force) as unknown as V3;
      lampes.push({ vers, c, rayon: l.rayon ?? 0, bord: l.bord ?? 0.3, taille: l.taille ?? 0.08 });
      // ce qui rebondit sur le sol et les murs
      ajouterFond(L, c.map((x, k) => x * 0.075 * (0.5 + 0.5 * Math.min(1.3, fond[k]))) as unknown as V3, ht > 0 ? -0.35 : 0.2);
    }
    const expoDecor = s.lumiere === "decor" ? s.force : 1;
    return {
      bouge, os,
      v: {
        camera: cam, decor, objets: liste, L, lampes, ambiance: E.ambiance, teinteFond: fond, tirage: { ...TIRAGES[s.tirage], expo: TIRAGES[s.tirage].expo * (E.expo ?? 1) * expoDecor * EXPO[s.decor] },
        pieds: presents.map((a) => [a.x, a.z, (acteurs.get(a.cle)!.q ? 0.62 : 0.34) * a.taille, a.y + sol] as [number, number, number, number]),
      },
    };
  }

  /** Quelle figurine est sous ce point de l'image (-1 à 1) ? */
  function sous(s: Scene, rapport: number, u: number, w: number): Acteur | undefined {
    const P = projection(cameraDe(s, rapport), rapport), vers = (p: readonly number[]) => { const q = [0, 1, 3].map((i) => P[i] * p[0] + P[4 + i] * p[1] + P[8 + i] * p[2] + P[12 + i]); return [q[0] / q[2], q[1] / q[2], q[2]]; };
    const sol = prets.get(s.decor)?.d.t.zone.y ?? 0;
    let mieux: Acteur | undefined, z = 1e9;
    for (const a of s.acteurs) {
      const h = (acteurs.get(a.cle)?.haut ?? 1.9) * a.taille * 1.125, bas = vers([a.x, a.y + sol, a.z]), haut = vers([a.x, a.y + sol + h, a.z]), r = ((COMPAGNONS[a.id] ? 0.36 : 0.62) * a.taille * P[5]) / rapport / bas[2];
      if (Math.abs(u - (bas[0] + haut[0]) / 2) < r && w > bas[1] - 0.03 && w < haut[1] + 0.03 && bas[2] < z) { mieux = a; z = bas[2]; }
    }
    return mieux;
  }
  /** Le point du sol (à la hauteur `y`) sous ce point de l'image. */
  function auSol(s: Scene, rapport: number, u: number, w: number, y: number): [number, number] | undefined {
    const c = cameraDe(s, rapport), a = axes(c), d = [0, 1, 2].map((i) => (a.x[i] * u * rapport + a.y[i] * w) / c.focale - a.z[i]);
    if (d[1] > -0.02) return;
    const k = (y - c.oeil[1]) / d[1];
    return [c.oeil[0] + d[0] * k, c.oeil[2] + d[2] * k];
  }
  return { preparer, vue, sous, auSol, chargerDecor, decor: (nom: string) => prets.get(nom)?.d.t, charge: (cle: number) => acteurs.has(cle), haut: (cle: number) => acteurs.get(cle)?.haut ?? 1.9 };
}
/** Le temps de pose de chaque décor. */
const EXPO: Record<NomDecor, number> = { studio: 1, cabine: 1, theatre: 1, stade: 1, ring: 1, ascenseur: 1, mine: 1, poste: 1, rue: 1.15, bal: 1.05, manege: 1, bureau: 1.1, classe: 1.15 };
