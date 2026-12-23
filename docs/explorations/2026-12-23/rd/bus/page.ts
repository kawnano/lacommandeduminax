/** Le dernier bus : la page. Monte le rendu, la ville et le voyage, écoute les doigts, pose les bulles. */
import { $, borne, boucle, calme, doux, lisse, PAS_A_PAS, reglages } from "../commun/kit";
import { boutonSon } from "../commun/son";
import { echelle, suite, tourY, tourZ, translation, type Matrice } from "@/components/jeux/plein-jour/matrices";
import type { P3 } from "@/components/jeux/ville3d/briques";
import type { IdAnimable } from "@/lib/figurines-animees";
import { creerTexteAPoints, peindreAffiches } from "./affiches";
import { creerBuee, DOIGT } from "./buee";
import * as V from "./modeles";
import { suivreQualite } from "./qualite";
import { creerRendu, VITRE, type Halo, type Objet, type Panneau, type Rendu, type Trait, type Vitre } from "./rendu";
import { regler as reglerSon, sons } from "./sons";
import { creerSouvenirs } from "./souvenirs";
import { creerVille, PAS } from "./ville";
import { creerVoyage, type Passager } from "./voyage";

declare global {
  interface Window {
    __pret?: boolean;
    __bus?: unknown;
  }
}
window.__pret = false;

const MOI = (reglages.get("moi") ?? "nain") as IdAnimable;
const toile = $<HTMLCanvasElement>("#toile");
const rendu = creerRendu(toile);
if (rendu) demarrer(rendu);
else {
  $(".sans").hidden = false;
  $(".bas").hidden = true;
  window.__pret = true;
}

const tourX = (a: number): Matrice => new Float32Array([1, 0, 0, 0, 0, Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1]);

function demarrer(r: Rendu) {
  boutonSon();
  const buee = creerBuee();
  const souvenirs = creerSouvenirs();
  const voyage = creerVoyage({ rendu: r, buee, souvenirs, moi: MOI });
  const ville = creerVille(r);
  const tissu = r.image(512, 512, { boucle: true });
  V.peindreTissu(tissu);
  const affiches = peindreAffiches(r);
  const points = creerTexteAPoints(r);
  void document.fonts.load('600 14px "Geologica"').then(points.oublier, () => {});
  const M = {
    caisse: r.mailler(V.caisse()), tube: r.mailler(V.tube()), siege: r.mailler(V.assise()), poignee: r.mailler(V.poignee()), battants: ([1, -1] as const).map((s) => r.mailler(V.battant(s))), boitier: r.mailler(V.boitier()),
    champignon: r.mailler(V.champignon()), afficheur: r.mailler(V.boiteAfficheur()), cadre: r.mailler(V.cadreAffiche()), canette: r.mailler(V.canette()), parapluie: r.mailler(V.parapluie()),
  };
  r.charger(MOI, ...voyage.tous.map((p) => p.qui));

  /** Pour les captures : le temps passe sans rien dessiner. */
  let muet = false;

  // --- La vue : la rangée entière sur un écran large, un peu moins de trois places au téléphone -----------------
  const qualite = suivreQualite(r.qualite);
  let L = 1, H = 1;
  /** Les dessins de la nuit sont à remettre en page. */
  let aRanger = true;
  let vue = { demiL: 2.25, demiH: 3.3, haut: 8.8, y: 4.05, libre: true, min: 0, max: 0, milieu: 1.02 };
  function tailler() {
    L = toile.clientWidth;
    H = toile.clientHeight;
    const q = L / H;
    const demiL = q < 1 ? Math.max(2.25, 4.15 * q) : Math.min(8.05, Math.max(4.4, 4.95 * q));
    const px = Math.min(L / (2 * demiL), H / 6.6);
    const [hv, lv] = [H / 2 / px, L / 2 / px];
    const y = hv > 4.4 ? 4.05 : hv > 3.7 ? 3.95 : 3.75;
    vue = { demiL, demiH: 3.3, y, haut: y + hv, libre: lv < 7.4, min: -7.2 + lv, max: 9.1 - lv, milieu: 1.02 };
    r.taille(L, H, qualite.nettete());
    aRanger = true;
  }
  new ResizeObserver(tailler).observe(toile);
  tailler();
  const camera = { x: V.siege(4), but: V.siege(4), elan: 0, cote: 0, coteBut: 0, suivre: true };
  const cadrer = (x: number) => (vue.libre ? borne(x, vue.min, vue.max) : vue.milieu);

  // --- Ce qui pend et ce qui roule -------------------------------------------------------------------------------
  const X_POIGNEES = [-5.67, -4.4, -2.1, -1.1, 1.05, 2.15, 4.4, 5.6];
  const poignees = X_POIGNEES.map((x, i) => ({ x, a: 0, v: 0, k: 15 + (i % 3) * 2.2 }));
  const canette = { x: -1.2, v: 0 };
  const places = Array.from({ length: V.PLACES }, () => ({ e: 0, v: 0, plein: 0 }));
  const assis = new Float32Array(V.PLACES);

  // --- La main ---------------------------------------------------------------------------------------------------
  type Geste = { genre: "dessin" | "tape" | "pousse"; x: number; y: number; dx: number; qui?: Passager; place?: number; dernier?: { x: number; y: number }; fait: number };
  const gestes = new Map<number, Geste>();
  let frotte = 0;
  let dessine = false;
  /** Où en est le visage à finir : 0 caché, 1 montré, 2 fini. */
  let visage = 0;
  let visageDans = 0;
  function sous(x: number, y: number): { bouton?: boolean; qui?: Passager; place?: number; vitre?: { x: number; y: number } } {
    const u = r.echelle();
    for (const bx of V.BARRES) {
      const p = r.projeter([bx, V.Y_BOUTON, V.Z_BARRE + 0.2]);
      if (Math.hypot(p.x - x, p.y - y) < Math.max(28, u * 0.36)) return { bouton: true };
    }
    let mieux: { q: Passager; d: number } | null = null;
    for (const q of voyage.presents()) {
      const t = r.projeter(voyage.tete(q));
      const d = Math.min(Math.hypot(t.x - x, t.y - y) / (0.68 * u), Math.hypot(t.x - x, t.y + 0.85 * u - y) / (0.62 * u));
      if (d < 1 && (!mieux || d < mieux.d)) mieux = { q, d };
    }
    if (mieux) return { qui: mieux.q };
    const v = r.viser(x, y, VITRE.z);
    if (buee.dans(v.x, v.y)) return { vitre: v };
    const s = r.viser(x, y, 0);
    const i = Math.round(s.x / V.ECART + (V.PLACES - 1) / 2);
    if (i >= 0 && i < V.PLACES && Math.abs(s.x - V.siege(i)) < 0.8 && s.y > 0.2 && s.y < 2.75) return { place: i };
    return {};
  }
  function frotter(g: Geste, x: number, y: number) {
    const v = r.viser(x, y, VITRE.z);
    const a = g.dernier ?? v;
    const d = Math.hypot(v.x - a.x, v.y - a.y);
    if (g.dernier && d < 0.012) return;
    buee.tracer(a.x, a.y, v.x, v.y);
    souvenirs.doigt(v.x, v.y, !g.dernier);
    g.dernier = v;
    g.fait += d;
    frotte = Math.min(1, frotte + d * 1.6);
    if (d > 0.09 && Math.random() < 0.09) sons.couic(borne(d * 4));
    // Les voisins éveillés suivent le doigt des yeux.
    for (const p of voyage.presents())
      if (p.ou === "assis" && !p.dort && !p.occupe && Math.abs(p.p[0] - v.x) < 3.4) {
        p.vise = [v.x, v.y + 0.4, 0.6];
        p.viseFin = temps + 0.9;
      }
  }
  toile.addEventListener("pointerdown", (e) => {
    toile.setPointerCapture(e.pointerId);
    voyage.bouger();
    fermerHeure();
    if (!voyage.demarre()) {
      const v = r.viser(e.clientX, e.clientY, VITRE.z);
      // Avant même de monter, la vitre répond déjà.
      if (!buee.dans(v.x, v.y)) return;
    }
    const s = sous(e.clientX, e.clientY);
    const g: Geste = { genre: "pousse", x: e.clientX, y: e.clientY, dx: 0, fait: 0 };
    if (s.bouton && voyage.demarre()) return voyage.arret();
    if (s.vitre) {
      g.genre = "dessin";
      frotter(g, e.clientX, e.clientY);
      dessine = true;
    } else if (voyage.demarre() && (s.qui || s.place !== undefined)) Object.assign(g, { genre: "tape", qui: s.qui, place: s.place });
    gestes.set(e.pointerId, g);
    camera.elan = 0;
  });
  toile.addEventListener("pointermove", (e) => {
    const g = gestes.get(e.pointerId);
    if (!g) {
      if (e.pointerType !== "mouse") return;
      camera.coteBut = calme ? 0 : (e.clientX / L - 0.5) * 1.1;
      const s = sous(e.clientX, e.clientY);
      toile.classList.toggle("vitre", !!s.vitre);
      toile.classList.toggle("agir", voyage.demarre() && (!!s.bouton || !!s.qui || (s.place !== undefined && voyage.libre(s.place))));
      return;
    }
    if (g.genre === "dessin") {
      const suite = e.getCoalescedEvents?.() ?? [];
      for (const q of suite.length ? suite : [e]) frotter(g, q.clientX, q.clientY);
      return;
    }
    const dx = e.clientX - g.x;
    g.fait = Math.max(g.fait, Math.abs(e.clientX - g.x));
    if (g.fait < 9) return;
    g.genre = "pousse";
    if (!vue.libre) return;
    toile.classList.add("pousse");
    const d = (dx - g.dx) / r.echelle();
    g.dx = dx;
    camera.suivre = false;
    camera.but = cadrer(camera.but - d);
    camera.x = cadrer(camera.x - d);
    camera.elan = -d * 14;
  });
  const lever = (e: PointerEvent) => {
    const g = gestes.get(e.pointerId);
    gestes.delete(e.pointerId);
    toile.classList.remove("pousse");
    if (!g) return;
    if (g.genre === "dessin") {
      if (g.dernier) voyage.noter(g.dernier.x);
      souvenirs.laisser();
      if (g.dernier && g.fait > 0.2) buee.lever(g.dernier.x, g.dernier.y);
      if (visage < 2 && g.fait > 0.3) finirVisage();
      else if (visage === 1) dessine = false;
    } else if (g.genre === "tape" && g.fait < 9 && e.type === "pointerup") {
      if (g.qui) voyage.toucher(g.qui);
      else if (g.place !== undefined && voyage.libre(g.place)) {
        places[g.place].v -= 2.4;
        if (voyage.asseoir(g.place)) camera.suivre = true;
      }
    }
  };
  toile.addEventListener("pointerup", lever);
  toile.addEventListener("pointercancel", lever);
  toile.addEventListener("contextmenu", (e) => e.preventDefault());

  function finirVisage() {
    visage = 2;
    voyage.bravo();
    voyage.mien.humeur = "sourire";
    voyage.mien.humeurFin = temps + 3.5;
    for (const p of voyage.presents())
      if (p !== voyage.mien && p.ou === "assis" && !p.dort && !p.occupe && Math.abs(p.p[0] - voyage.mien.p[0]) < 4) {
        p.humeur = "sourire";
        p.humeurFin = temps + 2.6;
      }
  }

  // --- Les boutons de la page -------------------------------------------------------------------------------------
  const bas = $(".bas");
  let touche = -9;
  for (const e of ["pointerdown", "pointermove", "keydown"] as const) addEventListener(e, () => (touche = temps), { passive: true });
  const monter = $<HTMLButtonElement>(".monter");
  const refaire = $<HTMLButtonElement>(".refaire");
  const heure = $<HTMLButtonElement>(".heure");
  const glisse = $<HTMLInputElement>(".glisse");
  const chiffres = $(".chiffres");
  let ouverte = 0;
  const partir = () => {
    monter.hidden = true;
    refaire.hidden = true;
    camera.suivre = true;
    dessine = false;
    void voyage.embarquer();
  };
  monter.addEventListener("click", partir);
  refaire.addEventListener("click", () => {
    voyage.preparer();
    visage = 0;
    dessine = false;
    // Elle n'attend pas : on remonte aussitôt.
    partir();
  });
  /** Une seule fois, quand on est bien assis : l'heure se touche. */
  let montree = false;
  let assisDepuis = 0;
  function montrerHeure(dt: number) {
    if (montree || voyage.mien.ou !== "assis" || dessine || !glisse.hidden) return;
    if ((assisDepuis += dt) < 7) return;
    montree = true;
    heure.classList.add("montre");
    setTimeout(() => heure.classList.remove("montre"), calme ? 6000 : 5200);
  }
  function fermerHeure() {
    if (glisse.hidden) return;
    glisse.hidden = true;
    bas.classList.remove("ouvert");
    heure.setAttribute("aria-expanded", "false");
  }
  heure.addEventListener("click", () => {
    montree = true;
    heure.classList.remove("montre");
    if (!voyage.demarre() || !glisse.hidden) return fermerHeure();
    glisse.hidden = false;
    refaire.hidden = true;
    glisse.value = String(voyage.heure());
    bas.classList.add("ouvert");
    heure.setAttribute("aria-expanded", "true");
    ouverte = temps + 7;
  });
  glisse.addEventListener("input", () => {
    ouverte = temps + 7;
    if (visage === 1) visage = 2;
    refaire.hidden = true;
    voyage.regler(Number(glisse.value));
  });
  voyage.quandFini(() => {
    fermerHeure();
    refaire.hidden = false;
  });
  const bouger = (d: number) => () => {
    for (let i = voyage.mien.place + d; i >= 0 && i < V.PLACES; i += d) if (voyage.libre(i)) {
      camera.suivre = true;
      return void voyage.asseoir(i);
    }
  };
  $("#k-gauche").addEventListener("click", bouger(-1));
  $("#k-droite").addEventListener("click", bouger(1));
  $("#k-arret").addEventListener("click", () => voyage.demarre() && voyage.arret());

  // --- Les bulles --------------------------------------------------------------------------------------------------
  const couche = $(".bulles");
  const dits = new Map<string, HTMLElement>();
  function poserBulles() {
    const la = new Set<string>();
    const prises: { x: number; y: number; l: number; h: number }[] = [];
    for (const b of voyage.bulles()) {
      const cle = `${b.qui}:${b.texte}`;
      const p = voyage.tous.find((q) => q.qui === b.qui)!;
      const [x, y, z] = voyage.tete(p);
      // Celui qui est debout parle devant la vitre : sa bulle descend, pour ne rien cacher de ce qu'on y voit.
      const dos = p.ou === "debout";
      const e = r.projeter([x, dos ? y - 0.85 : y + 0.78, z]);
      if (e.x < -40 || e.x > L + 40) continue;
      la.add(cle);
      let el = dits.get(cle);
      if (!el) {
        el = document.createElement("div");
        el.className = b.qui === MOI ? "dit moi" : "dit";
        el.textContent = b.texte;
        couche.append(el);
        dits.set(cle, el);
      }
      const l = el.offsetWidth, h = el.offsetHeight;
      const X = borne(e.x - l / 2, 8, L - l - 8);
      let Y = dos ? e.y + 8 : Math.max(8, e.y - h - 10);
      el.classList.toggle("dos", dos);
      for (const q of prises) if (Math.abs(q.x - X) < (q.l + l) / 2 + 8 && Math.abs(q.y - Y) < h + 10) Y = q.y - h - 12;
      prises.push({ x: X, y: Y, l, h });
      el.style.setProperty("--pointe", `${borne(e.x - X - l / 2, -l / 2 + 18, l / 2 - 18)}px`);
      el.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)`;
    }
    for (const [cle, el] of dits) if (!la.has(cle)) {
      el.remove();
      dits.delete(cle);
    }
  }

  // --- Le temps qui passe --------------------------------------------------------------------------------------------
  let temps = 0;
  let tube = 1;
  let defile = 0;
  let affiche = "";
  let bercement = 0;
  /** Depuis combien de temps le jour est levé. */
  let matin = 0;
  /** Depuis quand une goutte montre où mettre la bouche. */
  let appel = 0;
  let memoire: Trait[] | null = null;
  /** La vue de la fin : sur un écran large, on s'approche de la vitre ; au téléphone, elle est déjà là. */
  const rapproche = () => (vue.libre ? 0 : lisse((matin - 1.2) / 4.5));
  const FIN_L = 7.6;
  function cadreFinal() {
    const px = Math.min(L / (2 * (vue.libre ? vue.demiL : Math.min(vue.demiL, FIN_L))), H / 6.6);
    const l = L / 2 / px - 0.12, x = vue.libre ? cadrer(V.siege(4)) : 0.1;
    const place = voyage.mien.place < 0 ? 4 : voyage.mien.place;
    return {
      x0: Math.max(VITRE.x0 + 0.25, x - l), x1: Math.min(VITRE.x1 - 0.25, x + l), y0: VITRE.y0 + 0.28, y1: VITRE.y1 - 0.12,
      evite: [
        { x0: V.siege(place) - 0.95, x1: V.siege(place) + 0.95, y0: 0, y1: 3.62 },
        ...V.BARRES.map((b) => ({ x0: b - 0.1, x1: b + 0.1, y0: 0, y1: 9 })),
        ...V.BARRES.map((b) => ({ x0: b - 0.32, x1: b + 0.32, y0: V.Y_BOUTON - 0.42, y1: V.Y_BOUTON + 0.42 })),
        ...X_POIGNEES.map((p) => ({ x0: p - 0.3, x1: p + 0.3, y0: 5.62, y1: 9 })),
      ],
    };
  }
  const lire = (h: number) => {
    const m = Math.floor(h * 60 + 0.001);
    return `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  };
  let traites: ReturnType<typeof buee.avancer> = { traits: [], buee: 0, perles: [] };

  function pas(dt: number) {
    temps += dt;
    voyage.pas(dt);
    const { bus, mien } = voyage;
    const f = calme ? 0.35 : 1;
    const coup = voyage.elanRail();
    for (const p of poignees) {
      p.v += (-p.k * p.a - 0.9 * p.v - bus.a * 1.1 * f + Math.sin(temps * 2.1 + p.x) * 0.16 * (bus.v / 7) * f) * dt;
      p.v += coup * 0.5 * f;
      p.a = borne(p.a + p.v * dt, -0.7, 0.7);
    }
    canette.v += (-bus.a * 1.5 * f - Math.sign(canette.v) * Math.min(Math.abs(canette.v) / dt, 0.42)) * dt;
    canette.x += canette.v * dt;
    if (canette.x < -6.3 || canette.x > 9) {
      canette.x = borne(canette.x, -6.3, 9);
      if (Math.abs(canette.v) > 0.4) sons.canette();
      canette.v *= -0.35;
    }
    const ici = new Set(voyage.presents().filter((p) => p.ou === "assis" || p.ou === "debout").map((p) => p.place));
    places.forEach((s, i) => {
      const avant = s.plein;
      s.plein = doux(s.plein, ici.has(i) ? 1 : 0, dt, 9);
      if (ici.has(i) && avant < 0.05) s.v -= 1.6;
      s.v += (-s.e * 230 - s.v * 13) * dt;
      s.e = borne(s.e + s.v * dt, -0.2, 0.2);
      assis[i] = s.plein;
    });

    // La vue suit celui qui bouge, sinon elle reste où on l'a poussée.
    if (mien.ou === "marche" || (camera.suivre && mien.ou !== "absent")) camera.but = mien.p[0];
    else if (camera.elan) {
      camera.but += camera.elan * dt;
      camera.elan = Math.abs(camera.elan) < 0.05 ? 0 : camera.elan * Math.exp(-dt * 4.5);
    }
    // Au terminus, un détour par le visage dessiné : le soleil se lève dedans.
    matin = voyage.fini() ? matin + dt : 0;
    if (matin > 2.6 && matin < 9 && camera.suivre) camera.but = V.siege(4);
    camera.but = cadrer(camera.but);
    camera.x = doux(camera.x, camera.but, dt, matin ? 1.6 : 3.4);
    camera.cote = doux(camera.cote, camera.coteBut, dt, 2.5);
    bercement = (Math.sin(temps * 0.9) * 0.0022 * (bus.v / 7) + bus.a * 0.0014) * f;

    // Le visage à finir, au-dessus de ma place : retracé tant que personne n'y a mis la bouche.
    if (visage === 0 && mien.ou === "assis" && !dessine && !voyage.fini() && voyage.heure() < 24.5) {
      visage = 1;
      visageDans = 5;
      appel = -0.6;
    }
    if (visage === 1 && (voyage.fini() || voyage.heure() > 24.8)) visage = 2;
    if (visage === 1) {
      appel += dt;
      if ((visageDans -= dt) < 0 && !dessine) {
        visageDans = 6;
        voyage.retracer();
      }
    }
    // Juste avant le jour, les dessins de la nuit se rangent dans ce que l'écran montrera.
    montrerHeure(dt);
    if (voyage.heure() < 28.15) aRanger = true;
    else if (aRanger && L > 1) {
      aRanger = false;
      memoire = souvenirs.composer(cadreFinal(), voyage.centre, DOIGT);
    }
    const neufs = buee.avancer(dt, temps, bus.a + voyage.secousse() * 1.5, voyage.croise());
    traites = { traits: [...(neufs.buee < 0 ? [] : traites.traits), ...neufs.traits], buee: neufs.buee < 0 || traites.buee < 0 ? -1 : traites.buee + neufs.buee, perles: neufs.perles };
    frotte = doux(frotte, 0, dt, 9);
    const aube = lisse((voyage.heure() - 28.2) / 0.8);
    const but = voyage.noir() ? 0.02 : (1 - 0.3 * lisse((voyage.heure() - 24.5) / 2.5)) * (1 - 0.72 * aube);
    tube = doux(tube, but, dt, voyage.noir() ? 60 : 14);
    reglerSon(temps, { vitesse: borne(bus.v / 7), pluie: pluie(), mer: voyage.fini() ? 1 : 0, doigt: frotte, marche: voyage.fini() ? 0 : 1 });

    // L'image de la fin se regarde seule : l'heure et le son s'effacent, un geste les ramène.
    bas.classList.toggle("efface", matin > 9 && temps - touche > 5);
    if (ouverte && temps > ouverte && !glisse.hidden) fermerHeure();
    const h = lire(voyage.heure());
    if (chiffres.textContent !== h) chiffres.textContent = h;
    if (!glisse.hidden && document.activeElement !== glisse) glisse.value = String(voyage.heure());

    // L'afficheur : le titre avant de monter, une annonce, sinon l'heure et l'arrêt qui vient.
    const a = voyage.annonce();
    const texte = !voyage.demarre() ? "LE DERNIER BUS" : temps < a.fin + 0.1 && a.texte ? a.texte : temps % 9 < 5 ? h : bus.nom.toUpperCase();
    if (texte !== affiche) {
      if (texte.length !== affiche.length) defile = 0;
      affiche = texte;
      // Une annonce trop longue défile en entier avant de laisser la place.
      const trop = points.ecrire(texte) - V.AFFICHEUR.points[0];
      if (texte === a.texte && trop > 0) a.fin = Math.max(a.fin, temps + 1.7 + trop / 56);
    }
    defile += dt;
  }
  const pluie = () => 1 - lisse((voyage.heure() - 27.7) / 0.8);

  function dessinerScene() {
    if (r.perdue() || muet) return;
    if (!PAS_A_PAS && qualite.mesurer(performance.now())) tailler();
    const { bus } = voyage;
    const h = voyage.heure();
    const pres = rapproche();
    const milieu = vue.milieu + (0.1 - vue.milieu) * pres;
    const demiL = vue.demiL + (Math.min(vue.demiL, FIN_L) - vue.demiL) * pres;
    const hv = H / 2 / Math.min(L / (2 * demiL), H / 6.6);
    const yVue = vue.y + (hv > 4.4 ? 0.3 : 0) * pres;
    const haut = yVue + hv;
    const xVue = vue.libre ? camera.x : milieu;
    const aube = lisse((h - 28.2) / 0.8);
    const nuit = 1 - 0.93 * aube;
    const objets: Objet[] = [{ maille: M.caisse, sansOmbre: true }, { maille: M.tube, allume: tube * 1.1, sansOmbre: true }, { maille: M.parapluie }];
    places.forEach((s, i) => objets.push({ maille: M.siege, large: 0.8, M: suite(translation(V.siege(i), 0, 0), echelle(1 - s.e * 0.3, 1 + s.e, 1)) }));
    for (const p of poignees) objets.push({ maille: M.poignee, large: 0.6, M: suite(translation(p.x, V.RAIL.y, V.RAIL.z), tourZ(p.a)) });
    const o = lisse(bus.portes);
    for (const s of [-1, 1]) objets.push({ maille: M.battants[s < 0 ? 0 : 1], large: 0.6, M: suite(translation(V.PORTE.x + s * (0.5 + o * 0.62), 0, -0.98 - o * 0.1), echelle(1 - o * 0.72, 1, 1)) });
    const allume = voyage.demande.oui ? 1 : 0;
    const halos: Halo[] = [];
    for (const x of V.BARRES) {
      objets.push({ maille: M.boitier, large: 0.4, M: translation(x, V.Y_BOUTON, V.Z_BARRE) });
      objets.push({ maille: M.champignon, large: 0.4, M: translation(x, V.Y_BOUTON + 0.07, V.Z_BARRE + 0.18 - voyage.demande.enfonce * 0.07), allume: 0.6 + allume * 3 });
      if (allume) halos.push({ x, y: V.Y_BOUTON + 0.07, z: V.Z_BARRE + 0.36, rx: 0.75, ry: 0.75, c: [0.5, 0.05, 0.03] });
    }
    // La canette, et les affiches.
    objets.push({ maille: M.canette, large: 0.4, M: suite(translation(canette.x, 0.15, 2.75), tourZ(-canette.x / 0.13)) });
    const panneaux: Panneau[] = [];
    // L'afficheur glisse le long du plafond avec la vue : on le lit de partout.
    const xA = vue.libre ? camera.x : milieu;
    const yA = Math.min(8.05, haut - 0.58 - (haut - yVue) * 0.075);
    // Une vue trop basse : l'afficheur prend la place des affiches, plutôt que de les couper.
    if (yA > 7.8) V.AFFICHES.x.forEach((x, i) => {
      const M0 = suite(translation(x, V.AFFICHES.y, V.AFFICHES.z), tourX(V.AFFICHES.pente));
      objets.push({ maille: M.cadre, large: 1.4, M: M0, sansOmbre: true });
      panneaux.push({ image: affiches[i], M: suite(M0, translation(0, 0, 0.01), echelle(V.AFFICHES.l, V.AFFICHES.h, 1)) });
    });
    const balance = suite(translation(xA, yA + 1.4, 1.75), tourZ(poignees[2].a * 0.14), translation(0, -1.4, 0));
    objets.push({ maille: M.afficheur, M: balance, sansOmbre: true });
    const [cols] = V.AFFICHEUR.points;
    const long = points.ecrire(affiche);
    const decale = long <= cols - 4 ? -Math.floor((cols - long) / 2) : Math.min(long - cols + 5, Math.floor(Math.max(0, defile - 0.9) * 56)) - 3;
    panneaux.push({ image: points.image, M: suite(balance, translation(0, 0, 0.04), echelle(V.AFFICHEUR.l, V.AFFICHEUR.h, 1)), points: V.AFFICHEUR.points, decale });
    halos.push({ x: xA, y: yA, z: 1.95, rx: 3.1, ry: 0.95, c: [0.1, 0.036, 0.004] });
    for (let x = -8.4; x < 10; x += 3.24) halos.push({ x, y: 8.14, z: 0.9, rx: 2.3, ry: 0.75, c: [0.3 * tube, 0.21 * tube, 0.1 * tube] });

    // Le réverbère d'en face, au pas de ceux de la rue.
    const k = Math.round(bus.s / PAS);
    const xl = k * PAS - bus.s;
    const force = lisse((12.6 - Math.abs(xl)) / 4) * nuit * (bus.s > voyage.mer() - 6 ? 0 : 1);
    const teinte = ([[1.9, 0.98, 0.4], [1.9, 1.1, 0.55], [1.85, 0.72, 0.62]] as P3[])[((k % 3) + 3) % 3];
    const cLampe = teinte.map((x) => x * force) as P3;

    const portes: Vitre[] = [];
    for (const s of [-1, 1]) {
      const c = V.PORTE.x + s * (0.5 + o * 0.62), d = 0.42 * (1 - o * 0.72);
      portes.push({ x0: c - d, x1: c + d, y0: 1.6, y1: 5.85, z: -1.02 - o * 0.1 });
    }
    portes.push({ x0: V.PORTE.x - 1.1, x1: V.PORTE.x + 1.1, y0: 0, y1: V.PORTE.haut, z: -1.45 });

    // Une goutte de lumière glisse le long du sourire qui manque, et recommence.
    const perles = [...traites.perles, ...voyage.bullesDeNez()];
    if (visage === 1 && !dessine && appel > 0) {
      const c = calme ? 1.1 : appel % 2.7;
      const [x, y] = voyage.bouche(lisse((c - 0.5) / 1.35));
      const f = lisse(c / 0.35) * (1 - lisse((c - 2.1) / 0.4));
      perles.push({ x, y, z: VITRE.z + 0.03, r: 0.1 * f + 0.001, forme: [1, 1.08] });
      halos.push({ x, y, z: VITRE.z + 0.06, rx: 0.42, ry: 0.42, c: [0.95 * f, 0.66 * f, 0.26 * f] });
    }
    r.rendre(
      {
        t: temps,
        vue: { x: xVue, y: yVue + (calme ? 0 : voyage.secousse() * 0.05 * Math.sin(temps * 30)), demiL, demiH: vue.demiH, coteV: camera.cote },
        avance: bus.s,
        pas: PAS,
        mer: voyage.mer(),
        nuit,
        aube,
        tube,
        pluie: pluie(),
        nette: voyage.nette(),
        lampe: [xl, 9.5, 11],
        cLampe,
        assis,
        objets,
        figurines: voyage.poses(),
        panneaux,
        perles,
        halos,
        ville: ville.image({ avance: bus.s, t: temps, nuit, pluie: pluie(), decors: voyage.decors(), mer: voyage.mer(), regard: xVue, coureurs: voyage.coureurs(), vite: bus.v, jumeau: voyage.jumeau() }),
        portes,
        traits: traites.traits,
        buee: traites.buee,
        memoire,
      },
      tissu,
      bercement,
    );
    traites = { ...traites, traits: [], buee: 0 };
    poserBulles();
    memoire = null;
  }

  // --- Départ : dès que les premiers assis sont là ----------------------------------------------------------------------
  const premiers: IdAnimable[] = [MOI, "ours", "chat", "coureur", "gobelin"];
  const guet = setInterval(() => {
    if (!r.prete(...(PAS_A_PAS ? voyage.tous.map((p) => p.qui) : premiers))) return;
    clearInterval(guet);
    voyage.preparer();
    monter.disabled = false;
    monter.removeAttribute("aria-busy");
    window.__pret = true;
  }, 80);
  // Une figurine qui ne viendrait pas ne laisse personne à quai.
  setTimeout(() => {
    if (!monter.disabled) return;
    clearInterval(guet);
    voyage.preparer();
    monter.disabled = false;
    monter.removeAttribute("aria-busy");
    window.__pret = true;
  }, 20000);
  window.__etat = () => ({ h: voyage.heure(), etat: bus0().etat, s: bus0().s, nom: bus0().nom, qui: voyage.presents().map((p) => `${p.qui}:${p.ou}:${p.place}${p.dort ? "z" : ""}`), annonce: voyage.annonce().texte, bulles: voyage.bulles().map((b) => `${b.qui}: ${b.texte}`) });
  const bus0 = () => voyage.bus;
  const sauter = async (s: number, montrer = true) => {
    muet = true;
    for (let i = 0; i < s * 30; i++) {
      window.__avance?.(1 / 30);
      await new Promise((ok) => setTimeout(ok, 0));
    }
    muet = false;
    if (montrer) for (let i = 0; i < 7; i++) window.__avance?.(1 / 30);
  };
  window.__bus = { sauter, voyage, r, buee, camera, V, souvenirs, qualite };
  void tourY;
  boucle(pas, dessinerScene);
}
