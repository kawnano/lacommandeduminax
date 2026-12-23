/**
 * Le plateau : la figurine et tout ce qu'on lui essaie, vivants. On lui dit ce qu'elle porte et ce qu'elle fait ; il charge, il anime et il
 * dessine. Rien ici ne connaît la page : `creerPlateau` peut servir au Bazar, au profil et aux loges.
 */
import type { NomExpression } from "@/lib/expressions";
import { echelle, mul, suite, tourX, tourY, tourZ, translation, type Mat } from "@/components/jeux/matrices";
import { AURAS, DECORS, elan, pente, POSES, rebond, repos, type Fait, type Geste, type Jet } from "./gestes";
import { place, tetePour } from "./morphologies";
import { poserPieces, type Fiche } from "./mouvement";
import { creerCabine, poserFigurine, type Dessin, type Modele, type Ombre } from "./scene";

export type Endroit = "yeux" | "crane" | "cou" | "dos" | "compagnon" | "socle" | "meuble";
export type Tenue = Partial<Record<Endroit, string>> & { decor?: string; aura?: string; pose?: string; mine?: NomExpression };
type Pose = { m: Modele; fiche: Fiche; ne: number };
type Grain = { m: Modele; jet: Jet; ne: number; vie: number; g: number[]; s: number };
type Ami = Pose & { anim: string; depuis: number; avant: string; fin: number; suite?: string };

const COU = 1.15, REPOS_LONG = 16000;
/** Ce qui jaillit de chaque compagnon quand on le touche. */
const MAGIE: Record<string, Omit<Jet, "a">> = {
  chevalier: { fx: "fx-etoile", n: 7, mode: "gerbe", taille: 0.8 }, cactus: { fx: "fx-note", n: 7, mode: "montee" }, dragon: { fx: "fx-nuage", n: 9, mode: "montee", taille: 0.7 },
  yeti: { fx: "fx-nuage", n: 10, mode: "anneau", taille: 0.7 }, momie: { fx: "fx-coeur", n: 6, mode: "montee" }, genie: { fx: "fx-etoile", n: 12, mode: "tourbillon", taille: 0.7 }, coupe: { fx: "fx-confetti", n: 16, mode: "gerbe" },
};
/** Des nombres au hasard toujours pareils, de 0 à 1. */
const sort = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const mixe = (a: number, b: number, v: number) => a + (b - a) * v;
const droit = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;

export function creerPlateau(toile: HTMLCanvasElement, { fiches, modele, figurine, calme, socle }: {
  fiches: Map<string, Fiche>;
  /** Où sont les fichiers. */
  modele: (id: string) => string;
  figurine: (id: string) => string;
  calme: boolean;
  /** Appelé quand le rond du sol change de place dans l'image : centre, largeur, hauteur (0 à 1). */
  socle?: (x: number, y: number, l: number, h: number) => void;
}) {
  const cabine = creerCabine(toile);
  if (!cabine) return null;
  const modeles = new Map<string, Promise<Modele>>(), figurines = new Map<string, Promise<Modele>>(), bruts = new Map<string, Promise<ArrayBuffer>>();
  const lire = (adresse: string) => {
    if (!bruts.has(adresse)) bruts.set(adresse, fetch(adresse).then((r) => { if (!r.ok) throw new Error(adresse); return r.arrayBuffer(); }).catch((e) => { bruts.delete(adresse); throw e; }));
    return bruts.get(adresse)!;
  };
  const charger = (id: string) => {
    if (!modeles.has(id)) modeles.set(id, lire(modele(id)).then((b) => { bruts.delete(modele(id)); return cabine.objet(b); }).catch((e) => { modeles.delete(id); throw e; }));
    return modeles.get(id)!;
  };

  let qui = "", tenue: Tenue = {}, perso: Modele | null = null, demande = 0, maintenant = performance.now();
  const porte: Partial<Record<"yeux" | "crane" | "cou" | "dos", Pose>> = {};
  let socl: Pose | null = null, meuble: (Pose & { fete: number }) | null = null, ami: Ami | null = null;
  let evolution: { de: Ami; vers: Pose; t0: number } | null = null;
  let action: { fait: Fait; t0: number; jets: number } | null = null, geste: Geste = repos(), passe: { g: Geste; t0: number } | null = null;
  let grains: Grain[] = [], decor: Modele | null = null, aura: Modele[] = [];
  let tour = -0.12, elanTour = 0, dosA: { t0: number; de: number } | null = null, touche = performance.now(), tenu = false;
  const cam = { cadre: 2.7, vise: 1.15, cx: 0, y0: 0, ax: 1.14 };

  /** La figurine sans ce qu'elle ôte pour porter un chapeau ou des lunettes. Les trois dernières restent en mémoire. */
  function habiller(id: string, t: Tenue) {
    const sans = { crane: !!t.crane, yeux: !!t.yeux }, fichier = tetePour(id, t.crane ? fiches.get(t.crane) : undefined), cle = `${fichier}${sans.crane ? "-c" : ""}${sans.yeux ? "-y" : ""}`;
    if (!figurines.has(cle)) {
      figurines.set(cle, lire(figurine(fichier)).then((b) => cabine!.figurine(id, b, sans)).catch((e) => { figurines.delete(cle); throw e; }));
      if (figurines.size > 4) figurines.delete(figurines.keys().next().value!);
    }
    return figurines.get(cle)!;
  }

  /** Change la figurine ou ce qu'elle porte. Tout arrive ensemble, une fois chargé. */
  async function mettre(id: string, voulu: Tenue, entree?: Fait) {
    const n = ++demande, avant = tenue, autre = id !== qui;
    const lu = (e?: string) => (e ? charger(e) : null);
    const dec = DECORS.find((d) => d.id === voulu.decor), au = AURAS.find((a) => a.id === voulu.aura);
    const fait = entree ?? null;
    const [p, yeux, crane, cou, dos, sc, me, am, de, ...fxs] = await Promise.all([
      habiller(id, voulu), lu(voulu.yeux), lu(voulu.crane), lu(voulu.cou), lu(voulu.dos), lu(voulu.socle), lu(voulu.meuble), lu(voulu.compagnon), lu(dec?.fx),
      ...(au?.fx ?? []).map(charger), ...(fait?.jets ?? []).map((j) => charger(j.fx)),
    ]);
    if (n !== demande) return false;
    qui = id; tenue = { ...voulu }; perso = p;
    const t = performance.now();
    for (const [e, m] of [["yeux", yeux], ["crane", crane], ["cou", cou], ["dos", dos]] as const) {
      if (!m) delete porte[e];
      else if (porte[e]?.m !== m) porte[e] = { m, fiche: fiches.get(voulu[e]!)!, ne: autre ? 0 : t };
    }
    socl = !sc ? null : socl?.m === sc ? socl : { m: sc, fiche: fiches.get(voulu.socle!)!, ne: t };
    meuble = !me ? null : meuble?.m === me ? meuble : { m: me, fiche: fiches.get(voulu.meuble!)!, ne: t, fete: 0 };
    if (!am) { ami = null; evolution = null; }
    else if (avant.compagnon !== voulu.compagnon) {
      const fiche = fiches.get(voulu.compagnon!)!;
      if (ami && fiche.lignee === ami.fiche.lignee && (fiche.stade ?? 1) > (ami.fiche.stade ?? 1) && !calme) evolution = { de: ami, vers: { m: am, fiche, ne: t }, t0: t };
      else { evolution = null; ami = { m: am, fiche, ne: t, anim: "marche", depuis: t, avant: "marche", fin: t + 1000, suite: "joie" }; }
    }
    decor = de; aura = fxs.slice(0, au?.fx.length ?? 0);
    if (fait) jouer(fait);
    return true;
  }

  function jouer(fait: Fait | null) {
    passe = { g: { ...geste, rx: droit(geste.rx), ry: droit(geste.ry), rz: droit(geste.rz) }, t0: performance.now() };
    action = fait && { fait, t0: performance.now(), jets: 0 };
    if (!fait) return;
    fait.jets?.forEach((j) => void charger(j.fx));
    if (fait.id.startsWith("ent-")) passe = null;
  }
  const semer = (jet: Jet, t: number) =>
    void charger(jet.fx).then((m) => {
      for (let i = 0; i < jet.n; i++) {
        const long = { gerbe: 1100, pluie: 1500, anneau: 700, tourbillon: 1700, chute: 900, montee: 1900 }[jet.mode] * (0.8 + 0.4 * sort(i, 5));
        grains.push({ m, jet, ne: t + (jet.mode === "pluie" || jet.mode === "tourbillon" ? sort(i, 9) * 900 : jet.mode === "montee" || jet.mode === "chute" ? sort(i, 9) * 600 : 0), vie: long, g: [sort(i, 1), sort(i, 2), sort(i, 3), sort(i, 4)], s: (jet.taille ?? 1) * (jet.fx === "fx-nuage" ? 0.42 : 0.2) * (0.75 + 0.5 * sort(i, 6)) });
      }
    });

  /** Un petit volume lancé : où il est, comme il tourne, à `u` de sa vie. */
  function voler({ jet, g: [a, b, c, d], s }: Grain, u: number, y0: number): Mat {
    const an = a * Math.PI * 2, t = u * 1.3, fin = 1 - pente(0.72, 1, u), nait = Math.min(1, u * 9);
    let x = 0, y = 0, z = 0, k = s * fin * nait;
    if (jet.mode === "gerbe") { const v = 1.1 + 1.3 * b; x = Math.cos(an) * v * t * (1 - 0.3 * t); z = Math.sin(an) * v * t * 0.7; y = y0 + 1.15 + (1.3 + 1.7 * c) * t - 2.9 * t * t; }
    else if (jet.mode === "pluie") { const r = 0.25 + 1.15 * Math.sqrt(b); x = Math.cos(an) * r; z = Math.sin(an) * r; const h = 3.5 * (1 - (u / 0.62) ** 2); y = u < 0.62 ? h + 0.08 : 0.08 + 0.28 * Math.sin(((u - 0.62) / 0.2) * Math.PI) * (u < 0.82 ? 1 : 0); }
    else if (jet.mode === "anneau") { const r = 0.45 + 1.1 * (1 - (1 - u) ** 3); const e = an + b * 0.3; x = Math.cos(e) * r; z = Math.sin(e) * r; y = y0 + 0.14 + 0.3 * u * c; k *= 0.7 + 0.6 * u; }
    else if (jet.mode === "tourbillon") { const e = an + u * 9; const r = 0.55 + 0.6 * b + 0.25 * u; x = Math.cos(e) * r; z = Math.sin(e) * r; y = y0 + 0.1 + u * 2.1 * (0.5 + 0.5 * c); }
    else if (jet.mode === "chute") { const r = 0.7 * Math.sqrt(b); x = Math.cos(an) * r; z = Math.sin(an) * r + 0.2; y = Math.max(y0 + 0.1, 3.8 - 7 * u * (0.6 + u)); }
    else { x = Math.cos(an) * (0.45 + 0.4 * b) + 0.12 * Math.sin(u * 9 + a * 6); z = Math.sin(an) * 0.5 + 0.25; y = y0 + 0.5 + u * 1.9 * (0.6 + 0.4 * c); }
    const file = jet.fx === "fx-nuage" || jet.fx === "fx-coeur" || jet.fx === "fx-note";
    return suite(translation(x, y, z), tourY(file ? -tour + 0.5 * Math.sin(u * 8 + d * 6) : d * 6 + u * 9), tourZ(file ? 0.25 * Math.sin(u * 7 + a * 6) : 0), tourX(jet.fx === "fx-confetti" || jet.fx === "fx-piece" ? d * 6 + u * 7 : 0), echelle(k, k, k), translation(0, -COU, 0));
  }

  const clin = (t: number, i: number) => { const f = ((t / 1000 + i * 1.7) % 3.7) / 0.16; return f < 1 ? Math.sin(Math.PI * f) : 0; };

  /** Le décor : des volumes loin derrière, qui ne tournent pas avec le plateau. */
  function fond(t: number, liste: Dessin[], l: number, h: number) {
    const d = decor && DECORS.find((x) => x.id === tenue.decor);
    if (!d) return;
    const H = cam.cadre * 1.5, W = (H * l) / h, z = -3.4, bas = cam.vise - H / 2;
    for (let i = 0; i < d.n; i++) {
      // En quinconce, pour bien remplir le fond sans tas ni trou.
      const a = (i * 0.618034 + 0.13) % 1, b = (i + 0.5) / d.n, c = sort(i, 3), s = d.taille * (0.6 + 0.8 * c);
      let x = (a - 0.5) * W * 1.15, y = bas + b * H, r = 0, k = s;
      if (d.mode === "derive") x = ((((a + (t / 1000) * 0.012 * (0.5 + c)) % 1) + 1) % 1 - 0.5) * (W + 2);
      else if (d.mode === "scintille") { r = t / 1000 * (0.3 + 0.5 * c); k = s * (0.8 + 0.25 * Math.sin(t / 600 + i * 2.4)); }
      else { const sens = d.mode === "tombe" ? -1 : 1, v = (((b + sens * (t / 1000) * 0.05 * (0.6 + c)) % 1) + 1) % 1; y = bas - 0.4 + v * (H + 0.8); r = d.mode === "tombe" ? t / 900 + i : 0.4 * Math.sin(t / 900 + i); x += 0.12 * Math.sin(t / 1100 + i * 2); }
      liste.push({ m: decor!, fond: true, monde: suite(translation(x, y, z - c), tourY(r), tourZ(d.mode === "monte" ? 0.2 * Math.sin(t / 1300 + i) : 0), tourX(d.fx === "fx-confetti" ? t / 700 + i : 0), echelle(k, k, k), translation(0, -COU, 0)) });
    }
  }

  function dessiner(ms: number, dt: number) {
    if (cabine!.perdue() || !perso) return;
    maintenant = ms;
    const t = calme ? 0.4 : ms / 1000, liste: Dessin[] = [], ombres: Ombre[] = [];
    // Le cadre : la figurine seule de près, un peu plus loin avec un ami, un meuble ou un socle.
    const l = toile.width, h = toile.height, dessus = socl?.fiche.dessus ?? 0, gros = ami ? Math.max(0, ((evolution?.vers.fiche.taille ?? ami.fiche.taille) ?? 0.62) - 0.58) : 0;
    const large = meuble ? (ami ? 4.5 : 3.9) : ami ? (socl ? 3.7 : 3.1) + gros * 3 : socl ? 2.3 : 1.95, haut = (meuble ? 3.05 : 2.85) + dessus * 0.85 + (porte.crane && qui !== "nain" ? 0.34 : 0);
    const but = { cadre: Math.max(haut, (large * h) / l), cx: meuble ? (ami ? -0.2 : -0.6) : ami ? (socl ? 0.42 : 0.33) + gros * 1.3 : 0, y0: dessus };
    const v = dt > 200 || calme ? 1 : 1 - Math.exp(-dt / 130);
    cam.cadre = mixe(cam.cadre, but.cadre, v); cam.cx = mixe(cam.cx, but.cx, v); cam.y0 = mixe(cam.y0, but.y0, v);
    cam.vise = cam.cadre / 2 - 0.46 - Math.max(0, cam.cadre - haut) * 0.3;

    // La figurine : sa pose, ou ce qu'elle est en train de jouer.
    const g = repos(), pose = POSES.find((p) => p.id === tenue.pose) ?? POSES[0];
    pose.faire(g, 0, t);
    const humeurPose = g.humeur;
    let humeur: NomExpression = tenue.mine ?? humeurPose ?? "neutre";
    if (action) {
      const u = (ms - action.t0) / 1000 / action.fait.duree;
      if (u >= 1) { passe = { g: { ...geste, rx: droit(geste.rx), ry: droit(geste.ry), rz: droit(geste.rz) }, t0: ms }; action = null; }
      else {
        Object.assign(g, repos());
        if (calme) { action.fait.faire(g, 0.7, 0.3); Object.assign(g, { ...repos(), humeur: g.humeur }); }
        else action.fait.faire(g, Math.max(0, u), t);
        if (g.humeur) humeur = g.humeur;
        const jets = action.fait.jets ?? [];
        while (!calme && action.jets < jets.length && u >= jets[action.jets].a) semer(jets[action.jets++], ms);
      }
    }
    if (passe) {
      const k = pente(0, 260, ms - passe.t0);
      if (k >= 1) passe = null;
      else for (const c of Object.keys(g) as (keyof Geste)[]) if (c !== "humeur" && c !== "pivot") g[c] = mixe(passe.g[c] as number, g[c] as number, k) as never;
    }
    geste = g;
    const p = poserFigurine(qui, g, cam.y0), etat = { flash: g.flash, fondu: g.fondu };
    if (g.s > 0.01 && g.fondu < 0.999) {
      liste.push({ m: perso, monde: p.monde, os: p.os, lacet: (g.ry * Math.PI) / 180, humeur: { nom: humeur, t: ms, qui: "moi" }, ...etat });
      for (const o of Object.values(porte)) {
        const surTete = o.fiche.repere === "crane" || o.fiche.repere === "yeux", a = calme ? 1 : Math.min(1, (ms - o.ne) / 420), arrive = 1 - rebond(a);
        const pl = mul(translation(0, o.fiche.repere === "crane" ? arrive * 0.9 : 0, o.fiche.repere === "crane" ? 0 : arrive * (o.fiche.repere === "dos" ? -0.7 : 0.7)), place(qui, o.fiche.repere));
        liste.push({ m: o.m, monde: mul(p.monde, surTete ? mul(p.tete, pl) : pl), os: poserPieces(o.fiche, action && !calme ? "joie" : "repos", t), lacet: (g.ry * Math.PI) / 180, ...etat });
      }
      const hauteur = Math.max(0, g.y), r = 0.62 * (qui === "nain" ? 0.8 : 1) * g.s;
      ombres.push({ x: g.x, y: cam.y0, z: g.z, r: r * (1 + hauteur * 0.2), force: 0.62 / (1 + hauteur * 1.6) });
    }
    if (tenue.aura) {
      const a = AURAS.find((x) => x.id === tenue.aura)!;
      if (aura.length) for (let i = 0; i < a.n; i++) {
        const e = (i / a.n) * Math.PI * 2 + t * a.vitesse, k = (a.fx[i % a.fx.length] === "fx-nuage" ? 0.42 : a.fx[i % a.fx.length] === "fx-eclair" ? 0.24 : 0.2) * (0.92 + 0.08 * Math.sin(t * 3 + i));
        const bas = a.fx[i % a.fx.length] === "fx-eclair" ? -0.26 - 0.05 * Math.sin(t * 9 + i) : 0;
        liste.push({ m: aura[i % aura.length], monde: suite(translation(Math.cos(e) * a.r, cam.y0 + a.haut * (qui === "nain" ? 0.8 : 1) + bas + 0.07 * Math.sin(t * 2 + i * 1.9), Math.sin(e) * a.r), tourY(-e + Math.PI / 2 + 0.3 * Math.sin(t + i)), echelle(k, k, k), translation(0, -COU, 0)) });
      }
    }

    // Le socle, le meuble.
    if (socl) {
      const a = calme ? 1 : Math.min(1, (ms - socl.ne) / 460), k = 0.6 + 0.4 * elan(a);
      liste.push({ m: socl.m, monde: suite(translation(0, 0, 0), echelle(k, k * (socl.fiche.id === "socle-nuage" ? 1 + 0.03 * Math.sin(t * 2) : 1), k)), os: poserPieces(socl.fiche, "repos", t) });
      ombres.push({ x: 0, y: 0, z: 0, r: 1.3, force: 0.5 });
    }
    if (meuble) {
      const a = calme ? 1 : Math.min(1, (ms - meuble.ne) / 700), y = 2.6 * (1 - rebond(a)), f = ms < meuble.fete && !calme, rond = f ? Math.sin(t * 13) * 0.035 : 0;
      const [x, z] = socl ? [-1.95, -0.7] : [-1.6, -0.75], [la = 1.6, pr = 1.4] = meuble.fiche.sol ?? [], k = Math.min(1, 1.8 / la);
      liste.push({ m: meuble.m, monde: suite(translation(x, y, z), tourY(0.42), echelle(k * (1 - rond / 2), k * (1 + rond), k * (1 - rond / 2))), lacet: 0.42, os: poserPieces(meuble.fiche, f ? "joie" : "repos", t) });
      ombres.push({ x, y: 0, z, r: (la / 2) * k * 1.35, prof: (pr / 2) * k * 1.5, force: 0.55 / (1 + y) });
    }

    // Le compagnon : il arrive en marchant, il vit sa vie, il s'endort quand on l'oublie.
    const ax = (cam.ax = mixe(cam.ax, (socl ? 1.42 : 1.14) + gros * 0.9, v)), az = 0.42;
    if (evolution && ms - evolution.t0 > 1250) {
      const { vers } = evolution;
      evolution = null;
      ami = { ...vers, ne: ms, anim: "special", depuis: ms, avant: "repos", fin: ms + 2600 };
      semer({ fx: "fx-etoile", n: 16, mode: "gerbe", a: 0, taille: 1, ami: true }, ms);
      eclat = ms;
    }
    if (ami) {
      if (ms > ami.fin) {
        const oubli = ms - touche > REPOS_LONG && !tenu, suivant = ami.suite ?? (oubli ? "dodo" : "repos");
        if (suivant !== ami.anim) { ami.avant = ami.anim; ami.anim = suivant; ami.depuis = ms; }
        ami.fin = ami.suite ? ms + 1100 : ms + 200; ami.suite = undefined;
      }
      const k0 = ami.fiche.taille ?? 0.62, venu = calme ? 1 : pente(0, 1000, ms - ami.ne), marche = ami.anim === "marche" ? 1 - venu : 0;
      const mue = evolution ? Math.min(1, (ms - evolution.t0) / 1250) : 0, sortie = ms - eclat;
      const x = ax + 2.2 * marche, k = k0 * (1 + 0.22 * mue * Math.abs(Math.sin(mue * mue * 26))) * (sortie < 500 ? 0.5 + 0.5 * elan(sortie / 500) : 1), ry = mixe(-0.42, -1.45, Math.min(1, marche * 3)) + mue * mue * 22;
      const p1 = calme ? 1 : Math.min(1, (ms - ami.depuis) / 220);
      liste.push({ m: ami.m, monde: suite(translation(x, 0.1 * Math.sin(mue * Math.PI), az), tourY(ry), echelle(k, k, k)), lacet: ry, os: poserPieces(ami.fiche, ami.anim, calme ? 0 : ms / 1000 - ami.ne / 1000, ami.avant, p1, ami.anim === "dodo" || calme ? 0 : clin(ms, 1)), flash: Math.max(mue ** 2 * 0.95, sortie < 600 ? 1 - sortie / 600 : 0) });
      ombres.push({ x, y: 0, z: az, r: 0.62 * k0 * 1.1, force: 0.55 });
    }

    grains = grains.filter((gr) => ms - gr.ne < gr.vie);
    for (const gr of grains) if (ms >= gr.ne) {
      const pres = gr.jet.ami, m = voler(gr, (ms - gr.ne) / gr.vie, pres ? -0.55 : cam.y0);
      liste.push({ m: gr.m, monde: pres ? mul(suite(translation(ax, 0, az), echelle(0.8, 0.8, 0.8)), m) : m });
    }
    fond(t * 1000, liste, l, h);

    // Le plateau tourne sous le doigt, puis sur sa lancée.
    if (dosA) {
      const u = (ms - dosA.t0) / 3600, k = u < 0.3 ? pente(0, 0.3, u) * 0.5 : u < 0.7 ? 0.5 : 0.5 + pente(0.7, 1, u) * 0.5;
      tour = dosA.de + k * (Math.PI * 2 + 0.3) - (u >= 1 ? 0.3 : 0.3 * pente(0.7, 1, u));
      if (u >= 1) dosA = null;
    }
    if (!tenu) { tour += elanTour * dt; elanTour *= Math.exp(-dt / 320); }
    const secoue = calme ? 0 : g.choc * 0.022;
    cabine!.viser(l, h, cam.cadre, cam.vise + secoue * Math.sin(ms * 0.09), 0.17, -cam.cx / ((cam.cadre * l) / h / 2));
    cabine!.dessiner(liste, ombres, tour);
    if (socle) {
      const c = cabine!.projeter(0, 0, 0, 0), d = cabine!.projeter(1, 0, 0, 0), av = cabine!.projeter(0, 0, 1, 0), ar = cabine!.projeter(0, 0, -1, 0);
      const r = socl ? 1.35 : ami ? 1.5 : 1.02;
      socle(c[0], (av[1] + ar[1]) / 2, 2 * r * (d[0] - c[0]), r * (av[1] - ar[1]));
    }
  }
  let eclat = -1e9;

  /**
   * Photographie la figurine dans une pose, avec ce qu'elle porte, sur une petite toile : pour les cartes des poses et des victoires.
   * À appeler juste avant `dessiner`, qui recouvre la toile.
   */
  function photographier(vers: HTMLCanvasElement, faire: ((g: Geste) => void) | null, mine: NomExpression | null, cle: string, gros = false) {
    if (!perso || !cabine) return false;
    const l = Math.min(vers.width, toile.width), h = Math.min(vers.height, toile.height), g = repos();
    faire?.(g);
    g.fondu = Math.min(g.fondu, 0.5); g.s = Math.max(g.s, 0.75); g.x *= 0.4; g.flash = Math.min(g.flash, 0.25);
    const loin = g.y > 1.2 ? 1.2 : g.y;
    g.y = loin;
    const p = poserFigurine(qui, g, 0), petit = qui === "nain" || qui === "fee", nom = mine ?? g.humeur ?? "neutre";
    perso.visage?.vivre({ nom, t: maintenant, qui: cle });
    const liste: Dessin[] = [{ m: perso, monde: p.monde, os: p.os, humeur: { nom, t: maintenant + 900, qui: cle }, fondu: g.fondu, flash: g.flash }];
    for (const o of Object.values(porte)) { const pl = place(qui, o.fiche.repere); liste.push({ m: o.m, monde: mul(p.monde, o.fiche.repere === "crane" || o.fiche.repere === "yeux" ? mul(p.tete, pl) : pl), os: poserPieces(o.fiche, "repos", 0), fondu: g.fondu, flash: g.flash }); }
    if (gros) cabine.viser(l, h, petit ? 1.15 : 1.35, qui === "nain" ? 1.0 : qui === "fee" ? 1.15 : 1.42, 0.06);
    else cabine.viser(l, h, (porte.crane ? 2.85 : 2.55) * Math.max(1, g.s) + loin * 0.5, (porte.crane ? 1.27 : 1.14) * Math.max(1, g.s) + loin * 0.72, 0.1);
    cabine.dessiner(liste, [], gros ? -0.15 : -0.25);
    const c = vers.getContext("2d")!;
    c.clearRect(0, 0, vers.width, vers.height);
    c.drawImage(toile, 0, toile.height - h, l, h, 0, 0, vers.width, vers.height);
    return true;
  }

  /** Ce que l'on touche dans l'image (0 à 1) : le compagnon, le meuble, la figurine. */
  function toucher(x: number, y: number): "compagnon" | "meuble" | "figurine" | null {
    touche = maintenant;
    const vise = (px: number, py: number, pz: number, r: number, haut: number) => {
      const c = cabine!.projeter(px, py + haut / 2, pz, tour), b = cabine!.projeter(px, py, pz, tour), d = cabine!.projeter(px + r * Math.cos(tour), py, pz + r * Math.sin(tour), tour);
      return Math.abs(x - c[0]) < Math.abs(d[0] - b[0]) && Math.abs(y - c[1]) < Math.abs(b[1] - c[1]) * 1.15;
    };
    if (ami && vise(cam.ax, 0, 0.42, 0.42, 1.2)) return "compagnon";
    if (vise(0, cam.y0, 0, 0.6, 2)) return "figurine";
    if (meuble && vise(socl ? -1.95 : -1.6, 0, -0.75, 0.9, 2.1)) return "meuble";
    return null;
  }
  const amuser = (anim: "joie" | "special") => { if (ami && !evolution) {
    const jet = MAGIE[ami.fiche.lignee ?? ""];
    if (anim === "special" && jet && !calme) semer({ ...jet, a: 0, ami: true }, maintenant + 250);
    ami.avant = ami.anim; ami.anim = anim; ami.depuis = maintenant; ami.fin = maintenant + (anim === "special" ? 2600 : 1200); ami.suite = undefined; } };

  return {
    mettre, jouer, dessiner, photographier, toucher, amuser,
    feter: () => { if (meuble) meuble.fete = maintenant + 2600; },
    tailler: cabine.tailler,
    /** Tourne le plateau d'un angle (radians). `lance` : la vitesse gardée au lâcher (radians par ms). */
    tourner(da: number) { dosA = null; tour += da; tenu = true; touche = maintenant; },
    lacher(lance: number) { tenu = false; elanTour = calme ? 0 : Math.max(-0.02, Math.min(0.02, lance)); },
    /** Montre le dos un instant, puis revient : pour ce qui se porte derrière. */
    montrerDos() { elanTour = 0; if (calme) tour = Math.PI + 0.3; else dosA = { t0: performance.now(), de: Math.round(tour / (2 * Math.PI)) * 2 * Math.PI - 0.12 }; },
    face() { dosA = null; tour = Math.round(tour / (2 * Math.PI)) * 2 * Math.PI - 0.12; elanTour = 0; },
    reveiller() { touche = performance.now(); },
    pluie: (fx: string, n = 26) => { if (!calme) semer({ fx, n, mode: "pluie", a: 0 }, maintenant); },
    get occupe() { return !!action; },
    get qui() { return qui; },
  };
}
export type Plateau = NonNullable<ReturnType<typeof creerPlateau>>;
