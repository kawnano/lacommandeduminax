/**
 * Le visage d'une figurine dans un jeu : le jeu dit à chaque image de quelle humeur elle est, le visage suit.
 * Marche avec tous les moteurs qui lisent les `.corps` (figurines3d.ts, figurines-perspective.ts, ville3d) : on leur passe
 * `preparerVisage(id)` au chargement, puis on donne à chaque pose son `humeur` ; le moteur fait vivre le visage juste avant de le dessiner.
 * Un visage ne prend jamais plus d'une petite part du temps : si l'appareil est lent, il se redessine moins souvent. Sans carte
 * graphique, on charge la figurine au visage fixe, bien plus légère à dessiner.
 */
import corps from "@/components/accueil/corps.json";
import { logiciel } from "@/components/jeux/carte-graphique";
import { creerJeu, etatDe, traits, type Jeu, type NomExpression } from "@/lib/expressions";
import { deballer } from "@/components/jeux/figurines3d";
import { VISAGES, type Visage } from "@/lib/visages";
import { creerVisage3dDoucement, type Maillage } from "./visage3d";

/** L'adresse du modèle sans traits d'une figurine, avec sa tenue (par exemple "-noel"). */
export const adresseVisage = (id: string, habit = "") => `/bande/visages/${id}${habit}.corps?v=${corps.version}`;

/** L'humeur du moment, à l'heure `t` (ms). `qui` : deux joueurs avec la même figurine ont chacun la leur (sans lui, ceux de même humeur partagent leur visage). `parle` : la bouche bouge. */
export type Humeur = { nom: NomExpression; t: number; qui?: number | string; parle?: boolean };
export type VisageJeu = {
  /** Le modèle à envoyer à la carte graphique, visage compris. */
  maillage: Maillage;
  /** Où ce modèle a été rangé : points, reste, couleurs. */
  brancher: (gl: WebGL2RenderingContext, tampons: readonly (WebGLBuffer | null)[]) => void;
  /** À appeler juste avant de dessiner la figurine. */
  vivre: (humeur: Humeur) => void;
};
export type Preparateur = (m: Maillage) => Promise<VisageJeu | null>;

/** Au plus une trentaine de visages par seconde, et pas plus d'un sixième du temps pour tous les visages de l'écran. */
const PAS = 33;
const PART = 6;
/** Une figurine montrée plusieurs fois avec des humeurs différentes : pas plus de tant de ms par image pour changer de visage. */
const DOUBLES = 8;
/** Quand chaque visage a été montré pour la dernière fois : ceux de l'écran se partagent le temps. */
const vus = new Map<object, number>();

/** `id` : une figurine du site, ou le visage d'une tête assemblée (figurine rapide). */
export const preparerVisage =
  (id: string | Visage, calme = matchMedia("(prefers-reduced-motion: reduce)").matches): Preparateur =>
  async (m) => {
    const visage = typeof id === "string" ? VISAGES[id as keyof typeof VISAGES] : id;
    if (!visage) return null;
    const pret = await creerVisage3dDoucement(m, visage);
    pret.modeler(traits(visage, etatDe({})));
    const jeux = new Map<number | string, Jeu>();
    const graine = typeof id !== "string" ? Math.floor(Math.random() * 17) : [...id].reduce((s, c) => s + c.charCodeAt(0), 0) % 17;
    const cle = {};
    let gl: WebGL2RenderingContext | null = null;
    let tampons: readonly (WebGLBuffer | null)[] = [];
    let dernier = -Infinity;
    let dernierQui: number | string | null = null;
    let refaits = 0;
    let cout = 0;

    return {
      maillage: pret,
      brancher(g, t) {
        gl = g;
        tampons = t;
      },
      vivre({ nom, t, qui = nom, parle }) {
        if (!gl) return;
        let jeu = jeux.get(qui);
        if (!jeu) jeux.set(qui, (jeu = creerJeu({ graine: graine + jeux.size, calme })));
        if (jeu.nom !== nom) jeu.jouer(nom, t, { passage: 180 });
        if (parle) jeu.parler(160, t);
        vus.set(cle, t);
        for (const [k, quand] of vus) if (Math.abs(t - quand) > 300) vus.delete(k);
        if (qui === dernierQui && t >= dernier && t - dernier < Math.max(PAS, cout * PART * vus.size)) return;
        refaits = t === dernier ? refaits + 1 : 0;
        if (refaits * cout > DOUBLES) return;
        dernier = t;
        dernierQui = qui;
        const debut = performance.now();
        const a = pret.modeler(jeu.traits(visage, t));
        if (a >= 0)
          ([[pret.points, 4], [pret.reste, 12], [pret.couleurs, 4]] as const).forEach(([d, pas], i) => {
            gl!.bindBuffer(gl!.ARRAY_BUFFER, tampons[i]);
            gl!.bufferSubData(gl!.ARRAY_BUFFER, a * pas * d.BYTES_PER_ELEMENT, d.subarray(a * pas, pret.mobiles * pas) as BufferSource);
          });
        cout += (performance.now() - debut - cout) * 0.2;
      },
    };
  };

/**
 * Lit le modèle d'une figurine et prépare son visage. Sans carte graphique, chaque point du visage coûte à chaque image : on prend
 * alors la même figurine avec son visage au repos (`?visages` dans l'adresse de la page garde les visages, pour les captures).
 * `source` : l'adresse du modèle, ou de quoi l'assembler.
 */
export async function ouvrirModele(gl: WebGL2RenderingContext, source: string | ((signal?: AbortSignal) => Promise<Maillage>), preparer?: Preparateur, signal?: AbortSignal): Promise<{ m: Maillage; visage?: VisageJeu }> {
  if (typeof source !== "string") return habiller(await source(signal), preparer, signal);
  let adresse = source;
  const entiere = /^\/bande\/visages\/(?=[^/]+$)/; // les têtes seules n'ont pas de version au visage fixe
  if (preparer && entiere.test(adresse) && logiciel(gl) && !new URLSearchParams(location.search).has("visages")) {
    adresse = adresse.replace(entiere, "/bande/corps/");
    preparer = undefined;
  }
  return habiller(await lireModele(adresse, signal), preparer, signal);
}

/** Lit un `.corps`. */
export async function lireModele(adresse: string, signal?: AbortSignal): Promise<Maillage> {
  const r = await fetch(adresse, { signal });
  if (!r.ok) throw new Error(`Modèle introuvable : ${adresse}`);
  return deballer(await r.arrayBuffer());
}

async function habiller(lu: Maillage, preparer?: Preparateur, signal?: AbortSignal): Promise<{ m: Maillage; visage?: VisageJeu }> {
  const visage = (await preparer?.(lu)) ?? undefined;
  signal?.throwIfAborted();
  return { m: visage?.maillage ?? lu, visage };
}
