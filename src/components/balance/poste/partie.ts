/** Le poste d'un vrai salon : la scène suit ce que dit le serveur (VueSalon). Les règles et les minuteurs restent au serveur. */
import type { Indice, JoueurVue, VueSalon } from "@/lib/balance";
import { FIGURINE_BASE, portraitFigurine } from "@/lib/figurines";
import type { Planche } from "@/components/jeux/plein-jour/panneaux";
import { margesAutour, monterToile } from "@/components/jeux/plein-jour/toile";
import { bruit } from "../bruits";
import type { Lien } from "./lien";
import { conduireRevelation } from "./revelation";
import { toilePoste } from "./scene";

const PAS_S = 1 / 30;
/** Au-delà (onglet caché), on ne rattrape pas le temps perdu. */
const RATTRAPAGE_S = 1;
/** Une tête posée claque sur le bord. */
const CLAQUE_S = 0.35;
/** L'aiguille fait un bruit de cran tous les 5, à ses traits. */
const CRAN = 5;

export type SuiviPoste = { vue: VueSalon; noms: Record<string, string> };
export type PartiePoste = { suivre: (s: SuiviPoste) => void; arreter: () => void };

export function pancarte(indice: Indice, noms: Record<string, string>): Planche {
  if (indice.genre === "mot") return { texte: indice.texte };
  if (indice.genre === "membre") return { texte: noms[indice.figurine] ?? indice.figurine, image: portraitFigurine(indice.figurine, 256), rond: true };
  return { texte: indice.titre, image: indice.image };
}

/** `racine` porte l'interface (et la zone libre `.bp-libre`, où on tourne l'aiguille) ; la toile est posée dans `hote`, derrière. */
export function creerPartie(hote: HTMLElement, racine: HTMLElement, { calme, lien, surPanne }: { calme: boolean; lien: Lien; surPanne: () => void }): PartiePoste | null {
  let suivi: SuiviPoste | null = null;
  let numero = 0;
  let conduire: ((t: number) => boolean) | null = null;
  let revele = 0;
  let marque = false;
  let libre = "";
  let images = 0;
  let cran: number | null = null;

  const t = monterToile(hote, { ...toilePoste(calme), pas, surTaille: () => cadrer(true), surPanne });
  if (!t) return null;
  const { scene } = t;
  const { S } = scene;
  const points = document.createElement("div");
  points.className = "bp-points";
  hote.append(points);
  lien.brancher((x, y) => {
    const r = hote.getBoundingClientRect();
    return scene.valeur(x - r.left, y - r.top);
  });

  const zone = () => [...racine.querySelectorAll(".bp-libre")].at(-1) ?? null;
  const joueur = (id: string): JoueurVue | undefined => suivi?.vue.joueurs.find((j) => j.id === id);

  /** Le décor suit la place libre : la balance derrière le cadran, à côté, ou nulle part quand il n'y a que lui à voir. */
  function cadrer(sec = false) {
    if (!suivi) return;
    const z = zone();
    const r = z?.getBoundingClientRect();
    const forme = r && r.height ? r.width / r.height : 1;
    const jIndique = suivi.vue.phase === "indice" && suivi.vue.manche?.balanceId === suivi.vue.moi;
    const avant = S.decor;
    if (suivi.vue.phase === "fin") S.decor = "podium";
    else if (forme > (jIndique ? 1.6 : 1.15)) S.decor = "large";
    else S.decor = jIndique && forme > 0.8 ? "seul" : "haut";
    // D'un décor à l'autre, la balance change de place : la caméra ne traverse pas la pièce.
    scene.viser({ ...scene.cadre(), marges: margesAutour(hote, z, 8) }, sec || S.decor !== avant);
  }

  function pas(brut: number) {
    if (!suivi) return;
    const { vue } = suivi;
    const m = vue.manche;
    if (vue.phase === "poser" && m) {
      const moi = m.devins.includes(vue.moi) ? joueur(vue.moi) : undefined;
      if (moi) {
        const v = lien.position() ?? moi.position ?? 50;
        scene.poser({ id: moi.id, figurine: moi.figurine, position: v }, true);
        S.aiguille = v;
        const c = Math.round(v / CRAN);
        if (cran !== null && c !== cran) bruit("cran");
        cran = c;
      }
    } else cran = null;
    if (conduire?.((performance.now() - revele) / 1000) && !marque) marquer();
    for (let reste = Math.min(brut, RATTRAPAGE_S); reste > 0; reste -= PAS_S) scene.avancer(Math.min(PAS_S, reste));
    // La zone libre bouge quand l'interface change (clavier du téléphone, affiche choisie…).
    if (++images % 12 === 0) {
      const r = zone()?.getBoundingClientRect();
      const cle = r ? [r.x, r.y, r.width, r.height].map(Math.round).join() : "";
      if (cle !== libre) {
        libre = cle;
        cadrer();
      }
    }
    poserPoints();
  }

  /** Les points de la manche : sous chaque tête, et sur la pancarte pour la balance. */
  function marquer() {
    marque = true;
    const { vue } = suivi!;
    for (const j of vue.joueurs) {
      if (j.points === null) continue;
      const b = document.createElement("b");
      b.dataset.j = j.id;
      b.dataset.n = String(j.points);
      if (j.id === vue.manche?.balanceId) b.dataset.balance = "";
      b.append(document.createElement("span"));
      b.firstElementChild!.textContent = j.points ? `+${j.points}` : "0";
      points.append(b);
    }
  }
  function poserPoints() {
    for (const e of points.children as HTMLCollectionOf<HTMLElement>) {
      const balance = "balance" in e.dataset;
      const q = balance ? null : scene.ecranTete(e.dataset.j!);
      const p = balance ? (S.decor === "seul" ? null : scene.ecranPancarte()) : q;
      e.hidden = !p;
      if (!p) continue;
      e.style.transform = `translate(${p.x.toFixed(1)}px,${(p.y + (q ? q.cote * 0.6 : 0)).toFixed(1)}px) translate(-50%,-50%)`;
      if (q) e.style.fontSize = `${Math.max(14, q.cote * 0.32).toFixed(1)}px`;
    }
  }

  function suivre(s: SuiviPoste) {
    const avant = suivi?.vue;
    suivi = s;
    const { vue, noms } = s;
    const m = vue.manche;
    const change = !avant || avant.phase !== vue.phase || avant.manche?.numero !== m?.numero;
    for (const j of vue.joueurs) scene.charger(j.figurine);

    if (vue.phase === "fin") {
      if (!change) return;
      scene.vider();
      points.replaceChildren();
      conduire = null;
      numero = 0;
      S.podium = [...vue.joueurs].sort((a, b) => b.score - a.score).slice(0, 3).map((j) => j.figurine);
      scene.confettis(0, 5, 1, 120);
      cadrer(true);
      return;
    }
    if (!m) return;
    if (m.numero !== numero) {
      numero = m.numero;
      scene.vider();
      points.replaceChildren();
      conduire = null;
      S.moi = vue.moi;
      S.balance = joueur(m.balanceId)?.figurine ?? FIGURINE_BASE;
      scene.ecrireBouts(m.carte.gauche, m.carte.droite);
    }
    if (m.indice) {
      scene.ecrireIndice(pancarte(m.indice, noms));
      S.indice = 1;
    }
    if (vue.phase === "indice" && change) {
      if (m.cible !== null) {
        scene.ecrireZones(m.cible);
        S.zones = 1;
        S.aiguille = m.cible;
      } else S.tremble = 0.12;
    }
    if (vue.phase === "poser") {
      if (change) Object.assign(S, { zones: 0, tremble: 0, aiguille: 50 });
      // Les têtes des autres, si on a le droit de les voir.
      for (const j of vue.joueurs) {
        if (j.id !== vue.moi && j.position !== null) scene.poser({ id: j.id, figurine: j.figurine, position: j.position });
        if (j.pose && !avant?.joueurs.find((x) => x.id === j.id)?.pose) scene.sauter(j.id, CLAQUE_S);
      }
    }
    if (vue.phase === "revele" && change) {
      S.tremble = 0;
      const enDirect = !!avant && avant.manche?.numero === m.numero && !calme;
      const tetes = vue.joueurs.flatMap((j) => (m.devins.includes(j.id) && j.position !== null ? [{ id: j.id, figurine: j.figurine, position: j.position, points: j.points ?? 0 }] : []));
      revele = enDirect ? performance.now() : -1e6;
      marque = false;
      conduire = conduireRevelation(scene, { tetes, cible: m.cible ?? 50, passee: m.passee, son: enDirect ? bruit : undefined });
    }
    if (change) cadrer(!avant);
  }

  return {
    suivre,
    arreter() {
      lien.brancher(null);
      points.remove();
      t.arreter();
    },
  };
}
