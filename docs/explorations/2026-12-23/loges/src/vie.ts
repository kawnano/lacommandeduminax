/**
 * La vie d'une loge : les figurines marchent, s'assoient, jouent, dorment ; le compagnon les suit et a ses propres habitudes.
 * Personne ne traverse un meuble : chacun suit le chemin calculé par monde.ts.
 */
import type { NomExpression } from "@/lib/expressions";
import type { Proportions } from "@/lib/figurines-animees";
import type { Decor } from "./decor";
import type { Gerbe } from "./etincelles";
import type { Geste, P3 } from "./format";
import { carteSol, chemin, libreIci, meubleDe, placeDans, poseDe, SALLE, type Loge, type Objet, type Pose3d, type Sol } from "./monde";
import type { ModeleFigurine, PoseFigurine } from "./moteur";
import { FICHES, mouvoir, RIGIDE, TAILLE, type Anim, type ModelePieces } from "./pieces";
import type { sons as Sons } from "./sons";

export type Lieu = { loge: Loge; sol: Sol; decor: Decor; gerbe: Gerbe; sons: typeof Sons; calme: boolean; amenage: boolean; /** D'où on regarde la pièce : on se tourne un peu vers nous. */ oeil: number };
export const lireLieu = (loge: Loge) => ({ loge, sol: carteSol(loge) });

const PI = Math.PI;
const versAngle = (a: number, b: number, k: number) => a + (((((b - a) % (2 * PI)) + 3 * PI) % (2 * PI)) - PI) * k;
const doux = (k: number) => k * k * (3 - 2 * k);
const parmi = <T,>(l: readonly T[]) => l[Math.floor(Math.random() * l.length)];

/** Combien de temps on reste, seul, sur chaque chose (secondes). */
const DUREES: Record<Geste, number> = { asseoir: 13, dormir: 16, jouer: 11, danser: 9, regarder: 8, frapper: 7, manger: 6, admirer: 5, sonner: 3.4, miroir: 6, arroser: 5, sauter: 6, fouiller: 4.6 };
/** Où l'on s'assoit, même si l'objet est surtout fait pour jouer. */
const ASSIS = 0.3;

type Mode = "repos" | "marche" | "monte" | "fait" | "descend";
type Corps = Record<"jA" | "jB" | "ecrase" | "tangage" | "roulis" | "regard" | "dx" | "dy" | "dz" | "dl", number>;
const droit = (): Corps => ({ dx: 0, dy: 0, dz: 0, dl: 0, jA: 0, jB: 0, ecrase: 0, tangage: 0, roulis: 0, regard: 0 });

export type Personne = ReturnType<typeof creerPersonne>;
export function creerPersonne(id: string, modele: ModeleFigurine, proportions: Proportions, ou: { x: number; z: number; lacet?: number }) {
  const prop: Proportions = { ...proportions, tete: 1, corps: 1 };
  /** La hauteur des hanches : assis, elles touchent le siège. */
  const hanches = (prop.hanche - prop.bas) * TAILLE;
  const p = { x: ou.x, y: 0, z: ou.z, lacet: ou.lacet ?? 0.4 };
  let mode: Mode = "repos";
  let depuis = 0;
  let route: [number, number][] = [];
  let but: { i: number; k: number; place: Pose3d; geste: Geste; assis: boolean; monte: boolean } | null = null;
  let depart: Pose3d = { ...p, ry: 0 };
  let arrivee: Pose3d = { ...p, ry: 0 };
  let phase = 0;
  let attente = 2.5;
  let humeur: NomExpression = "content";
  let force: { nom: NomExpression; fin: number } | null = null;
  let bond = 0;
  let coup = 0;
  let c = droit();
  let vise: number | null = null;
  let recents: number[] = [];
  let decide = true;
  let fin: (() => void) | null = null;
  /** Il était assis quand il est descendu ; le dernier siège occupé. */
  let etaitAssis = false;
  let assisAvant = false;

  const occuper = (l: Lieu, oui: boolean) => {
    const v = but && l.decor.vivant(but.i);
    if (!v) return;
    if (oui && !v.occupe) v.depuis = 0;
    v.occupe = oui;
  };
  function lacher(l: Lieu) {
    occuper(l, false);
    but = null;
    fin = null;
  }
  /** Part à pied vers ce point du sol. S'il est assis, il descend d'abord. */
  function partir(l: Lieu, x: number, z: number) {
    route = chemin(l.sol, p.x, p.z, x, z);
    if (mode === "fait" && p.y > 0.02) {
      const [a, b] = route[0] ?? [p.x, p.z + 0.6];
      depart = { ...p, ry: p.lacet };
      arrivee = { x: a, y: 0, z: b, ry: Math.atan2(a - p.x, b - p.z) };
      mode = "descend";
      etaitAssis = assisAvant;
      l.sons.saut();
    } else if (mode === "monte") {
      p.y = 0;
      mode = "marche";
    } else mode = "marche";
    depuis = 0;
  }
  function aller(l: Lieu, x: number, z: number, ensuite?: () => void) {
    lacher(l);
    partir(l, x, z);
    fin = ensuite ?? null;
    decide = false;
  }
  /** Va se servir de cet objet. Renvoie faux s'il n'y a rien à y faire, ou plus de place. */
  function utiliser(l: Lieu, o: Objet, prises: readonly Personne[] = [], voulu = true): boolean {
    const m = meubleDe(o);
    if (!m.geste) return false;
    const pose = poseDe(l.loge, o);
    const support = o.sur !== undefined ? l.loge.objets.find((q) => q.i === o.sur) : undefined;
    const devant = support && !support.mur ? meubleDe(support).p / 2 + 0.35 : 0.75;
    const places = m.places?.length ? m.places : [{ x: 0, y: 0, z: devant, ry: PI }];
    const pris = new Set(prises.flatMap((q) => (q.but()?.i === o.i ? [q.but()!.k] : [])));
    let mieux: { k: number; place: Pose3d; d: number } | null = null;
    places.forEach((q, k) => {
      if (pris.has(k)) return;
      let place = placeDans(o, pose, q);
      // Sur un meuble, on se met devant le meuble, pas devant l'objet tourné.
      if (support && !support.mur && place.y < ASSIS) {
        const s = poseDe(l.loge, support);
        place = placeDans(support, s, { x: 0, y: 0, z: devant, ry: PI });
      }
      const d = Math.hypot(place.x - p.x, place.z - p.z);
      if (!mieux || d < mieux.d) mieux = { k, place, d };
    });
    if (!mieux) return false;
    const { k, place } = mieux as { k: number; place: Pose3d };
    lacher(l);
    but = { i: o.i, k, place, geste: m.geste, assis: place.y >= ASSIS, monte: place.y > 0.1 };
    partir(l, place.x, place.z);
    recents = [o.i, ...recents].slice(0, 4);
    decide = !voulu;
    return true;
  }
  function ressentir(nom: NomExpression, t: number, duree = 1.6) {
    force = { nom, fin: t + duree };
  }
  function sauter(l: Lieu) {
    if (bond > 0) return;
    bond = 1;
    l.sons.saut();
  }

  /** Ce qu'il fait sur place, `u` secondes après avoir commencé. `pas` : vrai une fois tous les `n` secondes. */
  function agir(l: Lieu, geste: Geste, u: number, dt: number, q: Corps) {
    const tous = (n: number, d = 0) => Math.floor((u - d) / n) !== Math.floor((u - dt - d) / n) && u > d;
    const tete = p.y + modele.haut * TAILLE + 0.75;
    const devant = (d: number): [number, number] => [p.x + Math.sin(p.lacet) * d, p.z + Math.cos(p.lacet) * d];
    const v = but ? l.decor.vivant(but.i) : undefined;
    const id = v?.m.id;
    const k = l.calme ? 0 : 1;
    if (but?.assis && geste !== "dormir") {
      const balance = Math.sin(u * 2.6) * 0.14 * k * (u % 9 > 5 ? 1 : 0.15);
      q.jA = -1.45 + balance;
      q.jB = -1.45 - balance;
      q.ecrase = Math.sin(u * 2) * 0.012 * k;
    }
    switch (geste) {
      case "asseoir":
        humeur = u < 1.4 ? "content" : u % 12 < 5 ? "neutre" : u % 12 < 8 ? "pensif" : "sourire";
        if (id === "cheval-bois") {
          q.dy = 0.08 * Math.sin((v?.depuis ?? 0) * 2.6) * k;
          humeur = u % 5 < 3 ? "rire" : "waouh";
        } else if (id === "wagon" || id === "wagonnet") {
          humeur = u % 6 < 3 ? "waouh" : "rire";
          q.roulis = Math.sin(u * 3.2) * 0.05 * k;
        } else if (id === "cellule") humeur = u % 8 < 5 ? "boude" : "triste";
        else if (id === "trone-gobelin") humeur = "fier";
        else if (id === "pupitre") humeur = u % 9 < 6 ? "concentre" : "baille";
        break;
      case "dormir":
        q.ecrase = Math.sin(u * 1.5) * 0.02 * k;
        humeur = u < 1.2 ? "baille" : "dort";
        if (tous(1.5, 1.4)) l.gerbe.lancer("dodo", ...(l.decor.vivant(but!.i) ? teteCouchee() : [p.x, tete, p.z] as P3), 1, { monte: 0.42, force: 0.12, vie: 2.4, taille: 0.1 });
        break;
      case "jouer":
        humeur = u % 7 < 4.5 ? "concentre" : u % 7 < 5.6 ? "malicieux" : "rire";
        q.ecrase = Math.abs(Math.sin(u * 7)) * -0.03 * k;
        q.roulis = Math.sin(u * 3.5) * 0.05 * k;
        if (id === "piano") {
          if (tous(0.34)) l.sons.piano();
          if (tous(0.68)) l.gerbe.lancer("note", ...([p.x, tete - 0.1, p.z] as P3), 1, { taille: 0.11, force: 0.35, vie: 1.7 });
        } else {
          if (tous(0.23)) l.sons.borne();
          if (tous(1.6)) l.gerbe.lancer("etincelle", ...([...devant(0.35)].flatMap((a, i) => (i ? [tete - 0.35, a] : [a])) as P3), 2, { taille: 0.07, vie: 0.7 });
        }
        break;
      case "danser": {
        const b = Math.abs(Math.sin(u * 5));
        humeur = u % 6 < 4 ? "rire" : "victoire";
        q.dy = b * 0.14 * k;
        q.ecrase = (0.5 - b) * -0.09 * k;
        q.roulis = Math.sin(u * 5) * 0.16 * k;
        q.dl = (Math.sin(u * 2.5) * 0.7 + (u % 6 > 4.6 ? doux((u % 6 - 4.6) / 1.4) * 2 * PI : 0)) * k;
        q.jA = Math.sin(u * 5) * 0.55 * k;
        q.jB = -q.jA;
        if (tous(0.55)) l.gerbe.lancer("note", p.x, tete, p.z, 1, { taille: 0.12, force: 0.5, vie: 1.8 });
        if (tous(0.4)) l.sons.piano();
        break;
      }
      case "regarder":
        humeur = id === "tele" ? (u % 5 < 3 ? "rire" : "emerveille") : id === "camera" ? "concentre" : id === "squelette" ? (u < 2 ? "peur" : "sceptique") : id === "cheminee" ? "attendri" : "emerveille";
        q.ecrase = Math.sin(u * 2) * 0.014 * k + (id === "tele" ? -Math.abs(Math.sin(u * 9)) * 0.03 * k * (u % 5 < 3 ? 1 : 0) : 0);
        q.regard = Math.sin(u * 0.9) * 0.2 * k;
        break;
      case "frapper": {
        // Un pas en avant, un coup, à la cadence de l'objet.
        const n = id === "haltere" ? 2.6 : 1.3;
        const r = (u % n) / n;
        const pousse = id === "haltere" ? 0 : r < 0.12 ? r / 0.12 : Math.max(0, 1 - (r - 0.12) / 0.3);
        humeur = id === "haltere" ? (Math.sin(u * 2.4) > 0.2 ? "effort" : "fatigue") : pousse > 0.3 ? "rage" : "colere";
        [q.dx, q.dz] = devant(0).map((_, i) => (i ? Math.cos(p.lacet) : Math.sin(p.lacet)) * pousse * 0.24 * k);
        q.tangage = (pousse * 0.22 + (id === "haltere" ? Math.max(0, Math.sin(u * 2.4)) * -0.08 : 0)) * k;
        q.dl = Math.sin(Math.floor(u / n) * PI) * 0.1 + (Math.floor(u / n) % 2 ? 0.35 : -0.35) * pousse * k;
        if (id !== "haltere" && tous(n, 0.12)) {
          l.sons.frappe();
          const [x, z] = devant(0.75);
          l.gerbe.lancer("etincelle", x, p.y + 0.95, z, 5, { taille: 0.12, vie: 0.5, force: 1.4, monte: 0.3 });
        }
        break;
      }
      case "manger":
        humeur = u < 1 ? "emerveille" : u % 2.4 < 1.7 ? "content" : "langue";
        q.ecrase = u > 1 ? Math.sin(u * 13) * 0.02 * k : 0;
        if (tous(0.85, 1)) l.sons.croque();
        if (tous(1.7, 1)) l.gerbe.lancer("coeur", p.x, tete, p.z, 1, { taille: 0.09 });
        break;
      case "admirer":
        humeur = u % 5 < 3.4 ? "fier" : "victoire";
        q.ecrase = Math.sin(u * 2) * 0.014 * k + 0.02;
        if (tous(0.8) && v) l.gerbe.lancer("etincelle", v.x, v.y + (v.o.mur ? 0 : v.m.h * 0.7), v.z, 2, { taille: 0.09, force: 0.5, monte: 0.25, vie: 0.9 });
        break;
      case "sonner":
        humeur = u < 1.5 ? "malicieux" : "rire";
        if (tous(1.1, 0.1)) {
          l.sons.cloche();
          if (v) l.gerbe.lancer("note", v.x, v.y + (v.o.mur ? 0.3 : v.m.h + 0.05), v.z, 2, { taille: 0.09, vie: 1 });
        }
        q.tangage = Math.max(0, 1 - ((u + 1) % 1.1) * 5) * 0.12 * k;
        break;
      case "miroir":
        humeur = (["fier", "clin", "langue", "bisou", "amoureux"] as const)[Math.floor(u / 1.3) % 5];
        q.dl = Math.sin(u * 1.4) * 0.3 * k;
        if (tous(2.6, 1)) l.gerbe.lancer("coeur", p.x, tete, p.z, 2, { taille: 0.09 });
        break;
      case "arroser":
        humeur = "sourire";
        q.tangage = 0.1 * k;
        if (tous(0.16) && v) l.gerbe.lancer("bulle", v.x, v.y + v.m.h + 0.12, v.z, 1, { taille: 0.035, monte: -0.1, pese: 1.6, force: 0.7, vie: 0.7 });
        if (tous(0.32)) l.sons.eau();
        break;
      case "sauter": {
        const r = (u % 1.1) / 1.1;
        humeur = r < 0.6 ? "waouh" : "rire";
        q.dy = Math.max(0, Math.sin(r * PI * 1.3)) * 0.75 * k;
        q.jA = q.jB = r < 0.7 ? -0.5 * k : 0;
        q.ecrase = r > 0.77 ? -0.16 * (1 - (r - 0.77) / 0.23) * k : 0.05;
        if (tous(1.1)) l.sons.saut();
        break;
      }
      case "fouiller":
        humeur = u < 1.6 ? "concentre" : u < 2.8 ? "surpris" : "victoire";
        q.tangage = (u < 1.8 ? 0.22 + Math.sin(u * 14) * 0.03 : 0) * k;
        if (tous(99, 1.7)) {
          l.sons.magie();
          if (v) l.gerbe.lancer("etincelle", v.x, v.o.mur ? v.y : v.m.h * 0.8, v.z, 9, { force: 1, monte: 0.9, taille: 0.11, vie: 1.1 });
        }
        break;
    }
  }
  const teteCouchee = (): P3 => [p.x - Math.sin(p.lacet) * 1.25, p.y + 0.55, p.z - Math.cos(p.lacet) * 1.25];

  function vivre(l: Lieu, dt: number, t: number, autres: readonly Personne[], regard: P3 | null) {
    depuis += dt;
    const q = droit();
    if (mode === "marche") {
      const [x, z] = route[0] ?? [p.x, p.z];
      const d = Math.hypot(x - p.x, z - p.z);
      const v = 1.75;
      if (d < v * dt + 0.02) {
        [p.x, p.z] = [x, z];
        route.shift();
        if (!route.length) {
          if (but?.monte) {
            depart = { ...p, ry: p.lacet };
            arrivee = { x: but.place.x, y: but.place.y, z: but.place.z, ry: but.place.ry };
            if (but.geste === "dormir") {
              // Couché : la tête sur l'oreiller, les pieds vers le bout du lit.
              arrivee.x += Math.sin(but.place.ry) * 1.2;
              arrivee.z += Math.cos(but.place.ry) * 1.2;
              arrivee.y += 0.2;
            } else if (but.assis) arrivee.y -= hanches;
            mode = "monte";
            l.sons.saut();
          } else mode = but ? "fait" : "repos";
          depuis = 0;
          attente = 3 + Math.random() * 4;
          if (but && mode === "fait") {
            const o = l.decor.vivant(but.i);
            vise = Math.abs(Math.sin(but.place.ry - (o?.ry ?? 0))) < 0.1 && Math.cos(but.place.ry - (o?.ry ?? 0)) > 0 ? but.place.ry : o ? Math.atan2(o.x - p.x, o.z - p.z) : but.place.ry;
            occuper(l, true);
          }
          if (!but) {
            fin?.();
            fin = null;
          }
        }
      } else {
        p.x += ((x - p.x) / d) * v * dt;
        p.z += ((z - p.z) / d) * v * dt;
        p.lacet = versAngle(p.lacet, Math.atan2(x - p.x, z - p.z), 1 - Math.exp(-dt * 13));
      }
      const avant = phase;
      phase += dt * 9.5;
      if (Math.floor(avant / PI) !== Math.floor(phase / PI)) l.sons.pas();
      const s = Math.sin(phase);
      q.jA = s * 0.72;
      q.jB = -s * 0.72;
      if (!l.calme) {
        q.dy = Math.abs(Math.cos(phase)) * 0.055;
        q.roulis = s * 0.055;
        q.ecrase = Math.abs(s) * -0.025;
      }
      humeur = "sourire";
      if (mode === "marche") vise = null;
    } else if (mode === "monte" || mode === "descend") {
      const k = Math.min(1, depuis / (l.calme ? 0.01 : 0.42));
      const e = doux(k);
      const quitte = mode === "monte" ? but?.assis && but.geste !== "dormir" : etaitAssis;
      p.x = depart.x + (arrivee.x - depart.x) * e;
      p.z = depart.z + (arrivee.z - depart.z) * e;
      p.y = depart.y + (arrivee.y - depart.y) * k + Math.sin(k * PI) * 0.5;
      p.lacet = versAngle(depart.ry, arrivee.ry, e);
      const assis = !quitte ? 0 : mode === "monte" ? e : 1 - e;
      q.jA = q.jB = -1.45 * assis;
      q.ecrase = Math.sin(k * PI) * 0.09;
      if (but?.geste === "dormir") q.tangage = (-PI / 2) * e;
      if (k >= 1) {
        p.y = arrivee.y;
        depuis = 0;
        coup = 1;
        l.sons.assis();
        if (mode === "monte") {
          mode = "fait";
          vise = arrivee.ry;
          occuper(l, true);
        } else {
          route.shift();
          mode = "marche";
          if (!route.length) route = [[p.x, p.z]];
        }
      }
    } else if (mode === "fait" && but) {
      const o = l.decor.vivant(but.i);
      if (!o || o.part) {
        // On vient de lui retirer son siège.
        lacher(l);
        mode = "repos";
        p.y = 0;
        ressentir("surpris", t, 1.4);
        sauter(l);
      } else {
        assisAvant = but.assis && but.geste !== "dormir";
        agir(l, but.geste, depuis, dt, q);
        if (but.geste === "dormir") q.tangage = -PI / 2;
        if (vise !== null) {
          // Debout, il garde le visage vers nous autant qu'il peut.
          const ouvert = but.monte ? 0 : but.geste === "danser" ? PI : but.geste === "frapper" || but.geste === "jouer" ? 0.7 : 1.1 + (depuis % 5.5 > 3.7 ? 0.8 : 0);
          const e = versAngle(0, l.oeil - vise, 1);
          p.lacet = versAngle(p.lacet, vise + Math.max(-ouvert, Math.min(ouvert, e)), 1 - Math.exp(-dt * 10));
        }
        const duree = DUREES[but.geste] * (decide ? 1 : 1.6);
        if (depuis > duree && (!but.monte || decide || depuis > duree * 2)) {
          const enHaut = but.monte;
          const g = but.geste;
          lacher(l);
          decide = true;
          attente = 1 + Math.random() * 2;
          if (g === "dormir") ressentir("baille", t, 1.6);
          if (enHaut) {
            const place = { ...p };
            partir(l, place.x + Math.sin(p.lacet) * 1.1, place.z + Math.cos(p.lacet) * 1.1);
          } else mode = "repos";
          depuis = 0;
        }
      }
    } else {
      p.y = Math.max(0, p.y - dt * 4);
      q.ecrase = l.calme ? 0 : Math.sin(t * 2.1) * 0.013;
      humeur = depuis % 11 < 6 ? "content" : depuis % 11 < 8.5 ? "neutre" : "sourire";
      if (regard) {
        // Il suit l'objet des yeux sans nous tourner tout à fait le dos.
        const vers = Math.atan2(regard[0] - p.x, regard[2] - p.z);
        const e = versAngle(0, vers - l.oeil, 1);
        p.lacet = versAngle(p.lacet, l.oeil + Math.max(-0.85, Math.min(0.85, e)), 1 - Math.exp(-dt * 4));
      } else if (vise !== null) p.lacet = versAngle(p.lacet, vise, 1 - Math.exp(-dt * 7));
      if (l.amenage) {
        // Un meuble vient d'être posé sur lui : il s'écarte.
        if (!libreIci(l.sol, p.x, p.z)) {
          const r = chemin(l.sol, p.x, p.z, p.x, p.z);
          if (r.length) {
            depart = { ...p, ry: p.lacet };
            arrivee = { x: r[0][0], y: 0, z: r[0][1], ry: p.lacet };
            etaitAssis = false;
            route = [];
            mode = "descend";
            depuis = 0;
            ressentir("surpris", t, 0.9);
          }
        } else if (regard) {
          // Il se trouve entre nous et l'objet choisi : il fait un pas de côté.
          const [sx, cx] = [Math.sin(l.oeil), Math.cos(l.oeil)];
          const [ox, oz] = [p.x - regard[0], p.z - regard[2]];
          const devant = ox * sx + oz * cx;
          const cote = ox * cx - oz * sx;
          if (devant > 0.1 && devant < 2 && Math.abs(cote) < 0.75 && depuis > 0.5) {
            const s = cote < 0 ? -1 : 1;
            partir(l, regard[0] + (cx * s + sx * 0.25) * 1.35, regard[2] + (cx * 0.25 - sx * s) * 1.35);
          }
        }
      } else if (!regard && (attente -= dt) < 0) {
        attente = 3 + Math.random() * 5;
        // Parfois il se promène, souvent il trouve quelque chose à faire.
        const choix = l.loge.objets.filter((o) => meubleDe(o).geste && !recents.includes(o.i) && meubleDe(o).rayon !== "trophees");
        const o = Math.random() < 0.72 && choix.length ? parmi(choix) : null;
        if (!o || !utiliser(l, o, autres, false)) {
          lacher(l);
          partir(l, (Math.random() - 0.5) * (SALLE.l - 2), (Math.random() - 0.35) * (SALLE.p - 2.4));
          decide = true;
        }
      }
    }
    if (bond > 0) {
      bond = Math.max(0, bond - dt * 2.4);
      const k = 1 - bond;
      if (!l.calme) {
        q.dy += Math.sin(k * PI) * 0.42;
        q.ecrase = q.ecrase + (k < 0.8 ? Math.sin(k * PI) * 0.08 : -0.14 * (1 - (k - 0.8) / 0.2));
      }
    }
    coup = Math.max(0, coup - dt * 4);
    if (coup > 0 && !l.calme) q.ecrase = q.ecrase - Math.sin(coup * PI) * 0.12;
    // Rien ne saute d'une pose à l'autre.
    const k = l.calme ? 1 : 1 - Math.exp(-dt * 18);
    for (const n of Object.keys(q) as (keyof Corps)[]) c[n] = mode === "monte" || mode === "descend" ? q[n] : c[n] + (q[n] - c[n]) * k;
    if (force && t > force.fin) force = null;
  }

  return {
    id,
    vivre,
    aller,
    utiliser,
    ressentir,
    sauter,
    poser: (x: number, z: number, lacet = 0.3) => ((p.x = x), (p.z = z), (p.y = 0), (p.lacet = lacet), (mode = "repos"), (depuis = 0), (route = []), (but = null), (c = droit())),
    /** Se tourne vers un point et y reste. */
    regarder: (x: number, z: number) => void (vise = Math.atan2(x - p.x, z - p.z)),
    lever: (l: Lieu) => {
      if (mode === "fait" || mode === "monte") aller(l, p.x + Math.sin(p.lacet) * 1.1, p.z + Math.cos(p.lacet) * 1.1);
      else lacher(l);
    },
    patienter: (s: number) => void (attente = s),
    but: () => but,
    mode: () => mode,
    ou: () => p,
    haut: () => p.y + (modele.haut - modele.bas) * TAILLE,
    pose: (t: number, choisi = 0): PoseFigurine => ({
      modele, proportions: prop, taille: TAILLE, x: p.x + c.dx, y: p.y + c.dy, z: p.z + c.dz, lacet: p.lacet + c.dl, tangage: c.tangage, roulis: c.roulis, jA: c.jA, jB: c.jB, ecrase: c.ecrase, regard: c.regard, choisi,
      humeur: { nom: force?.nom ?? humeur, t: t * 1000, qui: id },
    }),
  };
}

/* ── Les compagnons ── */

type Allure = { vole: number; vite: number; taille: number; aime: readonly string[]; traverse?: boolean; trace?: "etincelle" | "bulle"; /** Un compagnon du Bazar : sa famille, et son étape (1 à 3). */ lignee?: string; stade?: number };
/** Chacun sa façon de bouger, et ce qu'il aime dans une loge. */
export const COMPAGNONS: Record<string, Allure & { nom: string }> = {
  fantome: { nom: "Fantôme", vole: 0.32, vite: 1.3, taille: 0.33, aime: ["paravent", "rideau-velours", "rideau-scene", "squelette", "fenetre"], traverse: true },
  pirate: { nom: "Pirate", vole: 0, vite: 1.7, taille: 0.33, aime: ["coffre", "tas-or", "tonneau", "coffre-fort"] },
  astronaute: { nom: "Astronaute", vole: 0, vite: 1.2, taille: 0.33, aime: ["lune", "fenetre", "globe", "lampe-lave", "neon-etoile"] },
  sorciere: { nom: "Sorcière", vole: 0.5, vite: 1.9, taille: 0.33, aime: ["cheminee", "chandelier", "bibliotheque", "lune", "lampe-lave"], trace: "etincelle" },
  cowboy: { nom: "Cow-boy", vole: 0, vite: 1.8, taille: 0.33, aime: ["cheval-bois", "cactus", "tonneau", "bar", "wagon"] },
  dragon: { nom: "Dragon", vole: 0.42, vite: 1.8, taille: 0.31, aime: ["cheminee", "tas-or", "chandelier", "lanterne-mine", "coffre"] },
  ninja: { nom: "Ninja", vole: 0, vite: 3.1, taille: 0.32, aime: ["paravent", "sac-frappe", "arbre-a-chat", "tabouret", "vestiaire"] },
  sirene: { nom: "Sirène", vole: 0.36, vite: 1.2, taille: 0.31, aime: ["aquarium", "monstera", "bouquet", "borne-incendie", "coiffeuse"], trace: "bulle" },
  fee: { nom: "L'IA", vole: 0.62, vite: 2, taille: 0.27, aime: ["tele", "borne", "lampe-table", "neon-etoile", "machine-a-ecrire"], trace: "etincelle" },
};
/** Ceux du Bazar : ils grandissent en trois étapes, ou viennent d'un secret. Leurs gestes sont dans leur fiche (pieces.ts). */
const RARES: Record<string, Partial<Allure>> = {
  cactus: { vite: 1.4, aime: ["cactus", "monstera", "fenetre", "bazar-juke-box", "tourne-disque"] },
  chevalier: { vite: 1.7, aime: ["trone-gobelin", "coffre", "table-basse", "bibliotheque", "cheminee"] },
  dragon: { vite: 1.8, aime: ["cheminee", "bazar-cheminee-noel", "tas-or", "chandelier"] },
  yeti: { vite: 1.4, aime: ["frigo", "bazar-aquarium", "fenetre", "canape"] },
  momie: { vite: 1.1, aime: ["lit", "paravent", "squelette", "bazar-citrouille"] },
  genie: { vole: 0.3, vite: 1.6, aime: ["lanterne-mine", "tas-or", "coffre", "boule-disco"], trace: "etincelle" },
  coupe: { vite: 1.7, aime: ["podium", "vitrine", "bazar-statue-minax", "miroir"] },
};
for (const f of FICHES.values()) {
  const lignee = f.id.replace(/-\d$/, "");
  if (!RARES[lignee]) continue;
  COMPAGNONS[f.id] = { nom: f.titre ?? f.nom, ...{ vole: 0, vite: 1.5, aime: [] }, ...RARES[lignee], ...(f.id === "dragon-1" ? { vite: 0.8 } : f.id === "dragon-3" ? { vole: 0.3 } : {}), taille: TAILLE * (f.taille ?? 0.6) * 0.86, lignee, stade: f.stade };
}
/** Les compagnons du Bazar, réunis par lignée. */
export const LIGNEES = [...new Set(Object.values(COMPAGNONS).flatMap((c) => c.lignee ?? []))].map((l) => ({ id: l, nom: [...FICHES.values()].find((f) => f.id.replace(/-\d$/, "") === l)!.nom, ids: Object.keys(COMPAGNONS).filter((k) => COMPAGNONS[k].lignee === l) }));
export const NOMS_COMPAGNONS = Object.keys(COMPAGNONS);
const PETIT: Proportions = { hr: 0.5, cou: -0.4, hanche: -1.12, larg: 0.4, tete: 1, corps: 1, bas: -1.44 };

export type Compagnon = ReturnType<typeof creerCompagnon>;
export function creerCompagnon(id: string, modele: ModeleFigurine, ou: { x: number; z: number }) {
  const a = COMPAGNONS[id];
  const p = { x: ou.x, y: a.vole, z: ou.z, lacet: 0.4 };
  type Envie = "suivre" | "aime" | "dodo" | "tourne";
  let envie: Envie = "suivre";
  let cible: Objet | null = null;
  let quand = 3;
  let route: [number, number][] = [];
  let refaire = 0;
  let bond = 0;
  let phase = Math.random() * 6;
  let salto = 0;
  let quoi: Anim = "repos";
  /** Une place à garder un moment, pour laisser la vedette. */
  let place: { x: number; z: number; s: number } | null = null;
  const c = { dy: 0, ecrase: 0, roulis: 0, tangage: 0, dl: 0 };

  function vivre(l: Lieu, dt: number, t: number, maitre: Personne) {
    const m = maitre.ou();
    if ((quand -= dt) < 0) {
      const favoris = l.loge.objets.filter((o) => a.aime.includes(o.m));
      const panier = l.loge.objets.find((o) => o.m === "panier");
      const de = Math.random();
      cible = null;
      if (l.amenage) envie = "suivre";
      else if (favoris.length && de < 0.45) [envie, cible] = ["aime", parmi(favoris)];
      else if (panier && de < 0.65) [envie, cible] = ["dodo", panier];
      else envie = de < 0.82 ? "suivre" : "tourne";
      quand = envie === "dodo" ? 11 : envie === "tourne" ? 4.5 : 5 + Math.random() * 5;
      refaire = 0;
    }
    // Où aller
    // À côté de sa figurine, vu d'ici : devant elle, il lui cacherait les pieds.
    const face = l.oeil;
    const [ga, dr] = [face - 1.35, face + 1.35].map((q) => [m.x + Math.sin(q) * 0.85, m.z + Math.cos(q) * 0.85]);
    let [x, z] = Math.hypot(ga[0] - p.x, ga[1] - p.z) < Math.hypot(dr[0] - p.x, dr[1] - p.z) ? ga : dr;
    let vole = a.vole;
    if (place) {
      [x, z, envie, cible, quand] = [place.x, place.z, "suivre", null, 3];
      if ((place.s -= dt) < 0) place = null;
    }
    const pres = 0.12;
    const v = cible ? l.decor.vivant(cible.i) : undefined;
    if (cible && !v) quand = 0;
    if (envie === "tourne") [x, z] = [m.x + Math.sin(t * 2.4) * 1.05, m.z + Math.cos(t * 2.4) * 1.05];
    else if (v && cible) {
      const devant = v.o.mur ? 0.7 : v.m.p / 2 + 0.35;
      if (envie === "dodo") [x, z, vole] = [v.x, v.z, 0.12];
      else [x, z] = [v.x + Math.sin(v.ry) * devant, v.z + Math.cos(v.ry) * devant];
    }
    const d = Math.hypot(x - p.x, z - p.z);
    // En l'air on va tout droit, à pied on suit le chemin. Le panier se rejoint d'un bond.
    let [bx, bz] = [x, z];
    if (!a.vole && d > 0.9) {
      if ((refaire -= dt) < 0) {
        route = chemin(l.sol, p.x, p.z, x, z);
        refaire = 0.6;
      }
      while (route.length > 1 && Math.hypot(route[0][0] - p.x, route[0][1] - p.z) < 0.15) route.shift();
      if (route.length) [bx, bz] = route[0];
    }
    const e = Math.hypot(bx - p.x, bz - p.z);
    const marche = d > pres + (envie === "suivre" ? 0.35 : 0);
    if (marche && e > 0.01) {
      const vite = Math.min(a.vite * (d > 2.4 ? 1.35 : 1), d * 3.2 + 0.2);
      const pas = Math.min(e, vite * dt);
      p.x += ((bx - p.x) / e) * pas;
      p.z += ((bz - p.z) / e) * pas;
      p.lacet = versAngle(p.lacet, Math.atan2(bx - p.x, bz - p.z), 1 - Math.exp(-dt * 9));
      if (a.trace && Math.random() < dt * 7) l.gerbe.lancer(a.trace, p.x, p.y + 0.3, p.z, 1, { taille: a.trace === "bulle" ? 0.045 : 0.05, vie: 0.8, monte: a.trace === "bulle" ? 0.35 : -0.05, force: 0.15 });
    } else {
      const regard = envie === "dodo" ? 0.5 : v ? Math.atan2(v.x - p.x, v.z - p.z) : Math.atan2(m.x - p.x, m.z - p.z);
      p.lacet = versAngle(p.lacet, regard, 1 - Math.exp(-dt * 5));
      if (envie === "dodo" && Math.random() < dt * 0.8) l.gerbe.lancer("dodo", p.x, p.y + 0.7, p.z, 1, { taille: 0.07, vie: 2, monte: 0.35, force: 0.1 });
      if (envie === "aime" && Math.random() < dt * 0.9) l.gerbe.lancer("coeur", p.x, p.y + 0.85, p.z, 1, { taille: 0.07 });
      if (envie === "aime" && id === "dragon" && Math.random() < dt * 1.4) l.gerbe.lancer("halo", p.x + Math.sin(p.lacet) * 0.4, p.y + 0.45, p.z + Math.cos(p.lacet) * 0.4, 4, { taille: 0.13, vie: 0.5, monte: 0.15, force: 0.5, teintes: [[1, 0.5, 0.15], [1, 0.75, 0.3]] });
      if (id === "ninja" && envie !== "dodo" && Math.random() < dt * 0.35) salto = 1;
    }
    p.y += (vole - p.y) * (1 - Math.exp(-dt * 5));
    const q = { dy: 0, ecrase: 0, roulis: 0, tangage: 0, dl: 0 };
    if (!l.calme) {
      phase += dt * (marche ? 11 : 2.4);
      if (a.vole && envie !== "dodo") {
        q.dy = Math.sin(t * (id === "dragon" ? 7 : 2.3)) * (id === "dragon" ? 0.035 : 0.06);
        q.tangage = marche ? 0.2 : 0;
        q.roulis = Math.sin(t * 1.7) * 0.06;
      } else if (envie === "dodo" && !marche) q.ecrase = Math.sin(t * 1.6) * 0.03 - 0.1;
      else if (marche) {
        // À petits bonds ; l'astronaute, comme sur la Lune.
        const lune = id === "astronaute" ? 0.42 : 1;
        const s = Math.abs(Math.sin(phase * 0.5 * lune));
        q.dy = s * (id === "astronaute" ? 0.34 : 0.11);
        q.ecrase = s < 0.25 ? -0.1 * (1 - s * 4) : 0.03;
        q.roulis = Math.sin(phase * 0.5 * lune) * 0.08;
      } else q.ecrase = Math.sin(phase) * 0.018;
      if (bond > 0) q.dy += Math.sin((1 - bond) * PI) * 0.45;
      if (salto > 0) {
        q.dy += Math.sin((1 - salto) * PI) * 0.6;
        q.dl = (1 - salto) * 2 * PI;
      }
    }
    // Ce que joue un compagnon du Bazar : la joie dure plus longtemps, et son tour à lui revient de temps en temps.
    quoi = marche ? "marche" : envie === "dodo" ? "dodo" : envie === "aime" || t % 14 < 3.4 ? "special" : "repos";
    bond = Math.max(0, bond - dt * ("groupes" in modele ? 0.6 : 2.3));
    salto = Math.max(0, salto - dt * 1.8);
    const k = l.calme ? 1 : 1 - Math.exp(-dt * 20);
    for (const n of ["dy", "ecrase", "roulis", "tangage"] as const) c[n] += (q[n] - c[n]) * k;
    c.dl = q.dl;
  }
  /** Un compagnon du Bazar bouge ses bras, sa tête et ses yeux : sa fiche dit comment. */
  function enPieces(choisi: number, t: number, calme: boolean): PoseFigurine {
    const m = modele as ModelePieces;
    const anim = bond > 0 ? "joie" : quoi;
    return { modele: m, proportions: RIGIDE, taille: a.taille, x: p.x, y: Math.max(0, p.y), z: p.z, lacet: p.lacet, choisi, pieces: mouvoir(m, anim, t, calme) };
  }
  return {
    id,
    vivre,
    ou: () => p,
    attendre: (x: number, z: number, s: number) => void (place = { x, z, s }),
    caresser(l: Lieu) {
      bond = 1;
      l.sons.coeur();
      l.gerbe.lancer("coeur", p.x, p.y + 0.9, p.z, 4, { taille: 0.09, force: 0.6 });
    },
    pose: (choisi = 0, t = 0, calme = false): PoseFigurine => ("groupes" in modele ? enPieces(choisi, t, calme) : { modele, proportions: PETIT, taille: a.taille, x: p.x, y: Math.max(0, p.y + c.dy), z: p.z, lacet: p.lacet + c.dl, ecrase: c.ecrase, roulis: c.roulis, tangage: c.tangage, choisi, fantome: id === "fantome" ? 0.28 : 0 }),
  };
}
