/**
 * Le moteur du Bal masqué dans le navigateur : la boucle d'images, la mise en scène (qui s'avance, qui parle, le projecteur, le
 * masque qui tombe), la caméra et la bulle. Il ne connaît ni React ni les règles : la page lui donne la vue du serveur, et à chaque
 * étape il remet tout le monde en place avant de jouer la suite. Une animation manquée (onglet caché, réseau coupé) ne décale rien.
 */
import { adresseVisage } from "@/components/figurines/visage-jeu";
import { creerFinesse } from "@/components/jeux/finesse";
import { rythme3d } from "@/components/site/rythme3d";
import { ENCORE, IDS, melanger, type IdBal, type Remarque } from "@/lib/bal-masque/regles";
import { DUREES, type PartieBalVue, type VueBal } from "@/lib/bal-masque/salon";
import { sigles, teinteJoueur } from "@/lib/joueurs";
import { nomDe } from "./noms";
import { creerScene, type Camera } from "./scene";
import { jouerSon } from "./sons";

type Mode = "accueil" | "choix" | "salon" | "partie" | "fin";
export type MoteurBal = {
  /** Derrière l'accueil : une partie se joue toute seule. */
  accueil: () => void;
  /** Le choix : sa figurine, seule sous le projecteur. */
  vitrine: (id: IdBal) => void;
  /** La vue du serveur : les gens du salon, ou la partie. */
  suivre: (vue: VueBal) => void;
  /** Éclaire celui qu'on désigne pendant le vote (null : personne). */
  designer: (id: IdBal | null) => void;
  /** Qui est à ce point de l'écran ? */
  toucher: (x: number, y: number) => IdBal | null;
  arreter: () => void;
};

type Options = {
  toile: HTMLCanvasElement;
  racine: HTMLElement;
  bulle: HTMLElement;
  /** Là où poser le nom de chaque joueur, au-dessus de sa tête. */
  noms: HTMLElement;
  surPret: () => void;
  surEchec: () => void;
  /** Ce que la démo est en train de montrer. */
  surLegende: (texte: string | null) => void;
  /** Le masque est par terre : on peut dire qui était dessous. */
  surTombe: (numero: number) => void;
};

type Vue = { nom: Mode | "un" | "revele"; id?: IdBal };
/** Lancée par `attendre` quand la mise en scène a changé entre-temps. */
const STOP = Symbol("stop");
/** La finesse du dessin, du plus net au plus léger. */
/** La place du nom d'un joueur, entre sa tête et sa bulle. */
const HAUTEUR_NOM = 24;
/** La démo de l'accueil : trois indices d'accord, un qui ne l'est pas. */
const DEMO = ["Four", "Mozzarella", "Part", "Italie"];
const DEMO_INTRUS = "Pain";

const phrase = ({ mot }: Remarque, cible: string, toi: boolean) => {
  const m = `«\u00a0${mot}\u00a0»`;
  return [`${m}, sérieusement ?`, `${m} ? ${toi ? "Explique-toi" : "Bizarre"}.`, `${cible}, avec ${m}…`][mot.length % 3];
};

export function demarrerMoteur(o: Options): MoteurBal | null {
  const premiere = creerScene(o.toile);
  if (!premiere) return null;
  let sc = premiere;
  const calme = matchMedia("(prefers-reduced-motion: reduce)");
  const arret = new AbortController();

  let mode: Mode = "accueil";
  let ids: IdBal[] = [];
  let vue: Vue = { nom: "accueil" };
  let cle = "";
  let derniere: VueBal | null = null;
  let pret = false;
  let image = 0;
  let avant = 0;
  /** Combien de fois la scène a été remise en place : une image fixe se refait quand il change. */
  let etapes = 0;

  // --- Les figurines : quelques-unes pour le premier écran, les autres juste après ---
  const demandees = new Map<IdBal, Promise<void>>();
  function besoin(liste: readonly IdBal[]) {
    return Promise.all(
      liste.map((id) => {
        let p = demandees.get(id);
        if (!p) {
          p = sc.charger(id, [adresseVisage(id)], arret.signal);
          demandees.set(id, p);
          p.then(
            // Arrivée en retard : elle entre par le côté et rejoint sa place.
            () => pret && !calme.matches && sc.arriver(id),
            () => demandees.delete(id),
          );
        }
        return p;
      }),
    );
  }

  // --- Le déroulé : on attend, et on s'arrête net si l'étape change ---
  let fil = 0;
  let attentes: { s: number; fil: number; ok: () => void; non: (r: symbol) => void }[] = [];
  const attendre = (s: number) => new Promise<void>((ok, non) => attentes.push({ s, fil, ok, non }));
  function tic(dt: number) {
    const encore: typeof attentes = [];
    for (const a of attentes) {
      if (a.fil !== fil) a.non(STOP);
      else if ((a.s -= dt) <= 0) a.ok();
      else encore.push(a);
    }
    attentes = encore;
  }
  /** Change d'étape : l'ancienne s'arrête, la lumière revient, plus personne ne parle. */
  function jouer(scene: () => Promise<void>) {
    fil++;
    etapes++;
    tic(0);
    taire();
    sc.nuit(0);
    sc.projo({ k: 0 });
    for (const id of ids) {
      sc.humeur(id, "");
      sc.regarder(id, null);
    }
    scene().catch((e: unknown) => {
      if (e !== STOP) throw e;
    });
  }

  // --- Où est la partie libre de l'écran ---
  function zone() {
    const l = o.racine.clientWidth || 1;
    const h = o.racine.clientHeight || 1;
    const large = (l >= 820 && l / h >= 1.1) || (h <= 480 && l >= 560);
    const page = o.racine.querySelector("[data-bas]")?.getBoundingClientRect();
    if (large) {
      if (mode === "partie") return { large, gauche: page ? Math.min(0.5, page.right / l) : 0.34, haut: h <= 480 ? 0.24 : 0.06, bas: 0.03 };
      return { large, gauche: mode === "accueil" ? 0.32 : 0.34, haut: 0.02, bas: 0.02 };
    }
    const bas = page ? Math.max(0, 1 - page.top / h) : 0.4;
    if (mode === "accueil") return { large, gauche: 0, haut: 0.27, bas: Math.min(0.4, bas) };
    return { large, gauche: 0, haut: mode === "fin" ? 0.25 : 0.09, bas: Math.min(0.72, bas) };
  }
  function camera(): Camera {
    const z = zone();
    const T = calme.matches ? 0 : sc.S.t;
    const cadre = (w: number, v: number, c: Omit<Camera, "dist">): Camera => ({ haut: z.haut, bas: z.bas, gauche: z.gauche, dist: sc.distance(w, v, z), vite: fixee ? 99 : 3, ...c });
    const g = vue.id ? sc.place(vue.id) : null;
    if (g && vue.nom === "un") return cadre(z.large ? 4.6 : 3, 3.1, { x: g.x * 0.85, y: 0.95, z: g.z, lacet: g.x * -0.05 + Math.sin(T * 0.3) * 0.03, pente: 0.14 });
    if (g && vue.nom === "revele") return cadre(z.large ? 4.8 : 3.1, z.large ? 3.7 : 3.8, { x: g.x * 0.9, y: z.large ? 1.2 : 1.3, z: g.z, lacet: Math.sin(T * 0.3) * 0.04, pente: 0.17 });
    if (vue.nom === "choix") return cadre(z.large ? 2.6 : 1.9, z.large ? 2.9 : 2.7, { x: 0, y: 1, z: 0, lacet: 0, pente: 0.1 });
    if (vue.nom === "accueil") return cadre(z.large ? 8.6 : 5.3, z.large ? 5.6 : 5.4, { x: 0, y: z.large ? 1.5 : 1.35, z: -0.3, lacet: Math.sin(T * 0.13) * 0.2, pente: 0.2 });
    return cadre(z.large ? 8.7 : 5.5, z.large ? 4.2 : 3.6, { x: 0, y: 0.8, z: -0.35, lacet: Math.sin(T * 0.2) * 0.04, pente: z.large ? 0.27 : 0.42 });
  }
  const voir = (nom: Vue["nom"], id?: IdBal) => void (vue = { nom, id });
  const enCercle = (liste: readonly IdBal[], d_un_coup: boolean) => sc.cercle(liste, d_un_coup || calme.matches, zone().large ? { rx: 3.2, rz: 2.1 } : { rx: 1.72, rz: 2.1, z: 0, ouvre: 1.9 });

  // --- La bulle suit celui qui parle ---
  let parleur: IdBal | null = null;
  function parler(id: IdBal, texte: string, petite = false) {
    parleur = id;
    o.bulle.textContent = texte;
    o.bulle.toggleAttribute("data-petite", petite);
    o.bulle.toggleAttribute("data-vide", false);
  }
  function taire() {
    parleur = null;
    o.bulle.toggleAttribute("data-vide", true);
  }
  function suivreBulle() {
    const t = parleur && sc.surEcran(parleur);
    if (!t) return;
    const z = zone();
    const l = o.bulle.offsetWidth;
    // La pointe s'arrête au-dessus du nom.
    const h = o.bulle.offsetHeight + (etiquettes.has(parleur!) ? HAUTEUR_NOM : 0);
    const W = o.racine.clientWidth;
    const gauche = z.large ? W * z.gauche + 8 : 10;
    // Jamais sur le titre de l'accueil, ni sur les boutons du haut.
    const titre = mode === "accueil" && !z.large ? o.racine.querySelector(".bm-accueil header")?.getBoundingClientRect().bottom : undefined;
    const y = Math.max(titre ?? (o.racine.clientHeight <= 480 ? 10 : z.large ? 64 : 74), t.y - h - 14);
    // À la hauteur des deux boutons de droite (pause, réglages), elle s'arrête avant eux.
    const droite = !z.large && mode === "partie" && y < 126 ? 72 : 10;
    const x = Math.max(gauche, Math.min(W - l - droite, t.x - l / 2));
    o.bulle.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    o.bulle.style.setProperty("--dx", `${Math.max(24 - l / 2, Math.min(l / 2 - 24, t.x - x - l / 2)).toFixed(1)}px`);
  }

  // --- À distance : la couleur et le nom de chaque joueur (docs/design/reconnaitre-les-joueurs/) ---
  let joueurs: { id: IdBal; nom: string; couleur: number | null }[] = [];
  let moi: IdBal | null = null;
  const etiquettes = new Map<IdBal, HTMLElement>();
  let cleNoms = "";
  function marquer(v: VueBal | null) {
    const p = v && v.phase !== "attente" ? v.partie : null;
    joueurs = !v || v.seul ? [] : p ? p.gens.map((g) => ({ id: g.id, nom: g.nom ?? "", couleur: g.couleur })) : v.joueurs.map((j) => ({ id: j.perso, nom: j.nom, couleur: j.couleur }));
    moi = p ? p.moi : (v?.joueurs.find((j) => j.id === v.moi)?.perso ?? null);
    sc.marquer(joueurs.length ? new Map(joueurs.map((j) => [j.id, j.couleur === null ? null : teinteJoueur(j.couleur)])) : null);
  }
  /** Les noms suivent les têtes : le pseudo quand il y a la place, trois lettres sinon. */
  function suivreNoms() {
    const vrais = joueurs.filter((j) => j.couleur !== null);
    const { large } = zone();
    const court = !large && vrais.length > 3;
    const suite = JSON.stringify([court, moi, vrais]);
    if (suite !== cleNoms) {
      cleNoms = suite;
      const lettres = sigles(vrais);
      etiquettes.clear();
      for (const j of vrais) {
        const e = document.createElement("span");
        e.className = "mq-nom";
        e.dataset.nom = j.id;
        e.textContent = j.id === moi ? "Toi" : court ? lettres.get(j.id)! : j.nom;
        e.style.setProperty("--mq", teinteJoueur(j.couleur!));
        etiquettes.set(j.id, e);
      }
      o.noms.replaceChildren(...etiquettes.values());
    }
    // Un masque qui tombe a déjà son nom en grand ; au téléphone, le titre de la fin prend la place, et les noms sont dessous.
    const cacher = vue.nom === "revele" || (vue.nom === "fin" && !large);
    o.noms.toggleAttribute("data-vide", cacher);
    if (cacher) return;
    // Du plus proche au plus lointain : quand deux noms se touchent, celui de derrière monte.
    const poses: { x: number; y: number; l: number }[] = [];
    const la = [...etiquettes].map(([id, e]) => ({ e, t: sc.surEcran(id), z: sc.place(id)?.z ?? 0 })).sort((a, b) => b.z - a.z);
    for (const { e, t } of la) {
      e.style.visibility = t ? "visible" : "hidden";
      if (!t) continue;
      const l = e.offsetWidth;
      const genant = () => poses.find((p) => Math.abs(p.x - t.x) < (p.l + l) / 2 + 2 && Math.abs(p.y - t.y) < HAUTEUR_NOM - 4);
      for (let p = genant(), n = 0; p && n < 9; p = genant(), n++) t.y = p.y - HAUTEUR_NOM + 4;
      poses.push({ x: t.x, y: t.y, l });
      e.style.transform = `translate(${t.x.toFixed(1)}px,${t.y.toFixed(1)}px) translate(-50%,-100%)`;
    }
  }

  // --- L'accueil joue tout seul ---
  async function demo() {
    o.surLegende(null);
    await attendre(1.2);
    for (let k = 0; ; k++) {
      const la = ids.filter(sc.presente);
      if (la.length < 4) {
        await attendre(0.5);
        continue;
      }
      const intrus = la[(k * 3) % la.length];
      const ordre = melanger(la.filter((i) => i !== intrus), Math.random).slice(0, 3);
      ordre.splice(1 + (k % 2), 0, intrus);
      o.surLegende("Donne un indice");
      for (const [i, id] of ordre.entries()) {
        sc.humeur(id, "parle");
        parler(id, id === intrus ? DEMO_INTRUS : DEMO[i]);
        await attendre(1.35);
        sc.humeur(id, "");
      }
      taire();
      o.surLegende("Démasque l'intrus");
      sc.nuit(0.85);
      eclairer(intrus, { r: 1.1, k: 1 });
      sc.humeur(intrus, "tremble");
      await attendre(1.5);
      sc.humeur(intrus, "choque");
      sc.tomber(intrus);
      await attendre(2.4);
      sc.ramasser(intrus);
      sc.nuit(0);
      sc.projo({ k: 0 });
      sc.humeur(intrus, "");
      o.surLegende(null);
      await attendre(1.6);
      sc.masquer(intrus, true);
    }
  }

  // --- La partie ---
  const eclairer = (id: IdBal, reste: { r: number; k: number; vite?: number }) => {
    const g = sc.place(id);
    if (g) sc.projo({ x: g.x, z: g.z, ...reste });
  };
  /** Moi au milieu du cercle, au fond : toujours face à l'écran. */
  function enOrdre(p: PartieBalVue): IdBal[] {
    const l = p.gens.map((g) => g.id).filter((i) => i !== p.moi);
    if (p.moi) l.splice(Math.floor(l.length / 2), 0, p.moi);
    return l;
  }
  function avancerVers(id: IdBal) {
    const i = ids.indexOf(id);
    // Sa place dans le cercle, un pas vers nous : calculée depuis le cercle, pas depuis l'endroit où il se trouve.
    enCercle(ids, false);
    const g = i >= 0 ? sc.but(id) : null;
    if (g) sc.placer(id, g.x * 0.45, Math.min(1.1, g.z + 1.7), 0, calme.matches);
    voir("un", id);
  }

  async function etape(v: VueBal, p: PartieBalVue, d_un_coup: boolean) {
    const { phase } = v;
    if (phase !== "fin") {
      enCercle(ids, d_un_coup);
      voir("partie");
    }
    if (phase === "carton") for (const id of ids) sc.masquer(id, true);
    if (phase === "suite") jouerSon("tour");
    if (phase === "indices" && p.parle) {
      avancerVers(p.parle);
      if (!p.dit) return;
      sc.humeur(p.parle, "parle");
      parler(p.parle, p.gens.find((g) => g.id === p.parle)?.indices.at(-1) ?? "");
      jouerSon("mot", ids.indexOf(p.parle));
    }
    if (phase === "vote" && p.remarque) {
      const { de, sur } = p.remarque;
      parler(de, phrase(p.remarque, sur === p.moi ? "Toi" : nomDe(p, sur), sur === p.moi), true);
      sc.humeur(de, "parle");
      jouerSon("choix");
      await attendre(3.4);
      sc.humeur(de, "");
      taire();
    }
    if (phase === "votes")
      for (const [k, { de, pour }] of (p.votes ?? []).entries()) {
        jouerSon("jeton", k);
        if (pour !== ENCORE) sc.regarder(de, pour);
        await attendre(DUREES.voix / 1000);
      }
    if (phase === "sauve") {
      sc.nuit(0.6);
      jouerSon("noir");
    }
    if (phase === "masque" && p.revele) await demasquer(p, p.revele.id, p.revele.role === "intrus");
    if (phase === "fin" && p.fin) await fete(p, p.fin, d_un_coup);
  }

  /** Le noir, le projecteur qui cherche, et le masque qui tombe (`DUREES.masque` en tout). */
  async function demasquer(p: PartieBalVue, cible: IdBal, intrus: boolean) {
    const passe = melanger(ids.filter((i) => i !== cible), Math.random).slice(0, 4);
    sc.nuit(1);
    jouerSon("noir");
    jouerSon("roulement", 1.3 + passe.length * 0.42);
    const premier = sc.place(passe[0]);
    if (premier) sc.projoDepuis(premier.x, premier.z);
    await attendre(0.45);
    for (const [i, id] of [...passe, cible].entries()) {
      eclairer(id, { r: 1.05, k: 1, vite: 9 });
      jouerSon("projo");
      await attendre(0.26 + i * 0.06);
    }
    const g = sc.but(cible);
    if (g) sc.placer(cible, g.x * 0.3, 1.5, 0, calme.matches);
    voir("revele", cible);
    suivi = cible;
    await attendre(0.75);
    sc.humeur(cible, "tremble");
    await attendre(0.55);
    sc.humeur(cible, "choque");
    sc.tomber(cible);
    jouerSon("masque");
    await attendre(0.75);
    jouerSon(intrus ? "intrus" : "invite");
    o.surTombe(p.numero);
    await attendre(2);
    sc.ramasser(cible);
  }
  /** Celui que le projecteur accompagne pendant qu'il s'avance. */
  let suivi: IdBal | null = null;

  /** Les gagnants devant, en fête ; les autres derrière, vexés. Seul contre tous, l'intrus démasqué boude devant. */
  async function fete(p: PartieBalVue, fin: NonNullable<PartieBalVue["fin"]>, d_un_coup: boolean) {
    const large = zone().large;
    const deuxCotes = [ids.filter((i) => i !== fin.intrus), [fin.intrus]];
    const [gagnants, perdants] = fin.gagne === "invites" ? deuxCotes : [deuxCotes[1], deuxCotes[0]];
    const recul = perdants.length > 1 ? 0 : 0.9;
    const net = d_un_coup || calme.matches;
    const rang = (i: number, n: number) => (n < 2 ? 0 : i / (n - 1) - 0.5);
    gagnants.forEach((id, i) => {
      const u = rang(i, gagnants.length);
      sc.placer(id, u * Math.min(large ? 5.2 : 3.1, gagnants.length * 1.15), 0.7 - recul - Math.abs(u) * 1.2 - (i % 2) * (large ? 0 : 0.8), -u * 0.5, net);
      sc.humeur(id, "fete");
    });
    perdants.forEach((id, i) => {
      const u = rang(i, perdants.length);
      if (perdants.length < 2) sc.placer(id, 0, 1.5, 0, net);
      else sc.placer(id, u * Math.min(large ? 6.5 : 4, perdants.length * 1.2), -3.1 + Math.abs(u) * 0.6, -u * 0.5, net);
      sc.humeur(id, "boude");
    });
    voir("fin");
    const moi = p.moi;
    if (!d_un_coup && moi) jouerSon(gagnants.includes(moi) ? "gagne" : "perdu");
    // Sur une image fixe, la chute ne se verrait pas : le masque est déjà par terre.
    if (d_un_coup || (!enMouvement() && lent())) sc.masquer(fin.intrus, false);
    if (!calme.matches) sc.confettis(110);
    await attendre(0.8);
    sc.tomber(fin.intrus);
    await attendre(2.2);
    for (const id of ids) sc.ramasser(id);
    while (!calme.matches) {
      await attendre(1.6);
      sc.confettis(26);
    }
  }

  // --- Une image ---
  function pas(ecoule: number) {
    tic(ecoule);
    if (vue.nom === "revele" && suivi) eclairer(suivi, { r: 1.15, k: 1 });
    sc.S.calme = calme.matches;
    sc.rendre(Math.min(0.05, ecoule), camera);
    suivreBulle();
    suivreNoms();
  }
  /** `?bal3d` garde les menus animés, même sans carte graphique (captures). */
  const anime = new URLSearchParams(location.search).has("bal3d");
  let fixee = "";
  const enMouvement = () => mode === "partie" || anime;
  const finesse = creerFinesse();
  const rythme = rythme3d();
  const lent = () => sc.logiciel || finesse.traine(60);
  /** Sans carte graphique, les menus sont une seule image, refaite quand quelque chose change : les boutons répondent tout de suite. */
  function fixe() {
    // La hauteur des réglages compte aussi : c'est elle qui dit où cadrer la figurine.
    const reglages = Math.round(o.racine.querySelector("[data-bas]")?.getBoundingClientRect().top ?? 0);
    const suite = [mode, etapes, joueurs.map((j) => j.id + j.couleur).join(""), o.racine.clientWidth, o.racine.clientHeight, reglages, sc.S.finesse, ids.filter(sc.presente).join()].join();
    if (suite === fixee) return;
    fixee = suite;
    sc.arranger();
    sc.rendre(0, camera);
    suivreNoms();
  }
  function boucle(ms: number) {
    image = requestAnimationFrame(boucle);
    const vif = enMouvement();
    rythme.image(ms);
    if (sc.logiciel) {
      sc.S.reflet = !vif;
      sc.S.finesse = vif ? 0.5 : 1;
      // Une image, puis au moins quatre fois ce qu'elle a coûté : les boutons et le salon gardent la main.
      if (vif && (ms - avant < 120 || !rythme.respirer(ms))) return;
    }
    const ecoule = Math.min(1, (ms - (avant || ms)) / 1000);
    avant = ms;
    if (!pret || sc.perdue()) return;
    if (!vif && lent()) return fixe();
    fixee = "";
    pas(ecoule);
    rythme.dessine(ms);
    if (sc.logiciel) return;
    if (finesse.mesurer(ecoule * 1000)) sc.S.finesse = finesse.valeur();
    // Plus rien à gagner sur la finesse, et toujours lent : le parquet perd son reflet.
    else if (finesse.traine(40)) sc.S.reflet = false;
  }

  // Le téléphone a repris la carte graphique (application quittée longtemps) : on refait la scène au retour.
  o.toile.addEventListener("webglcontextlost", (e) => e.preventDefault(), { signal: arret.signal });
  o.toile.addEventListener(
    "webglcontextrestored",
    () => {
      const neuve = creerScene(o.toile);
      if (!neuve) return o.surEchec();
      neuve.S.finesse = sc.S.finesse;
      neuve.S.reflet = sc.S.reflet;
      sc = neuve;
      fixee = "";
      demandees.clear();
      void besoin(IDS).catch(() => {});
      const [m, v] = [mode, derniere];
      cle = "";
      if (m === "accueil") moteur.accueil();
      else if (m === "choix") moteur.vitrine(ids[0]);
      else if (v) moteur.suivre(v);
    },
    { signal: arret.signal },
  );

  const moteur: MoteurBal = {
    accueil() {
      mode = "accueil";
      cle = "accueil";
      ids = melanger(IDS, Math.random).slice(0, 7);
      // Les premières arrivées au milieu : le cercle n'est jamais vide d'un côté.
      const la = ids.filter(sc.presente);
      const autres = ids.filter((i) => !sc.presente(i));
      const moitie = Math.ceil(autres.length / 2);
      ids = [...autres.slice(0, moitie), ...la, ...autres.slice(moitie)];
      void besoin(ids).catch(() => {});
      marquer(null);
      sc.installer(ids);
      voir("accueil");
      jouer(async () => {
        enCercle(ids, true);
        await demo();
      });
    },
    vitrine(id) {
      if (cle === `choix ${id}`) return;
      mode = "choix";
      cle = `choix ${id}`;
      ids = [id];
      void besoin(ids).catch(() => {});
      marquer(null);
      sc.installer(ids);
      sc.placer(id, 0, 0, 0, true);
      voir("choix");
      jouer(async () => {
        sc.nuit(0.25);
        sc.projoDepuis(0, 0);
        sc.projo({ x: 0, z: 0, r: 1.5, k: 0.55 });
        for (;;) {
          sc.humeur(id, "parle");
          await attendre(3.4);
        }
      });
    },
    suivre(v) {
      derniere = v;
      marquer(v);
      const p = v.phase === "attente" ? null : v.partie;
      const suite = p ? [v.code, p.numero, v.phase, p.tour, p.parle, p.dit, !!p.remarque].join() : `salon ${v.joueurs.map((j) => j.perso).join()}`;
      if (suite === cle) return;
      const debut = !p || cle.split(",", 2).join() !== [v.code, p.numero].join();
      cle = suite;
      if (!p) {
        const deja = mode === "salon";
        mode = "salon";
        ids = v.joueurs.map((j) => j.perso);
        void besoin(ids).catch(() => {});
        sc.installer(ids, !deja);
        voir("salon");
        return jouer(async () => enCercle(ids, !deja));
      }
      mode = v.phase === "fin" ? "fin" : "partie";
      if (debut) {
        ids = enOrdre(p);
        void besoin(ids).catch(() => {});
        sc.installer(ids);
      }
      jouer(() => etape(v, p, debut));
    },
    designer(id) {
      if (id) eclairer(id, { r: 0.95, k: 0.5 });
      else sc.projo({ k: 0 });
    },
    toucher(x, y) {
      const r = o.toile.getBoundingClientRect();
      return sc.toucher(x - r.left, y - r.top);
    },
    arreter() {
      arret.abort();
      cancelAnimationFrame(image);
      fil++;
      tic(0);
      sc.detruire();
    },
  };

  const premieres = melanger(IDS, Math.random).slice(0, 4);
  void besoin(premieres).then(
    () => {
      if (arret.signal.aborted) return;
      pret = true;
      o.surPret();
      // Sans carte graphique, chaque figurine préparée fige la page : seulement celles qu'on montre.
      if (sc.logiciel) return;
      // Les autres un peu après : la page s'affiche vite même en 4G lente.
      const t = setTimeout(() => void besoin(IDS).catch(() => {}), 1200);
      arret.signal.addEventListener("abort", () => clearTimeout(t));
    },
    () => {
      if (!arret.signal.aborted) o.surEchec();
    },
  );
  image = requestAnimationFrame(boucle);
  return moteur;
}
