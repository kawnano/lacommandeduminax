/** Les figurines d'un prototype, appelées par leur nom : en entier ou la tête seule. Les modèles sont ceux du site, rangés à côté de la page. */
import { preparerVisage } from "@/components/figurines/visage-jeu";
import { PROPORTIONS, type IdAnimable } from "@/lib/figurines-animees";
import { deballer } from "@/components/jeux/figurines3d";
import type { ModeleFigurine, PoseFigurine } from "./figurines";
import type { PleinJour } from "./moteur";

/** Les membres jouables, dans l'ordre où on les montre. */
export const FIGURINES = ["nain", "gobelin", "chat", "parrain", "randonneur", "coureur", "gorille", "ours", "durag"] as const satisfies readonly IdAnimable[];
export type Figurine = (typeof FIGURINES)[number];

/** Un modèle rangé en texte (`modeles/<nom>.json`) : une page partagée par un lien public ne sert pas les fichiers inconnus. */
async function lire(cle: string) {
  const r = await fetch(`modeles/${cle}.json`);
  if (!r.ok) throw new Error(`Modèle introuvable : ${cle}`);
  const texte = atob((await r.json()) as string);
  return deballer(Uint8Array.from(texte, (c) => c.charCodeAt(0)).buffer);
}

/** `hauteur` : celle de toutes les figurines, en unités de scène. */
export function creerTroupe(moteur: PleinJour, hauteur: number, arret?: AbortSignal) {
  const modeles = new Map<string, ModeleFigurine | null>();
  const attente: Promise<void>[] = [];
  function charger(id: IdAnimable, tete = false) {
    const cle = tete ? `tetes/${id}` : id;
    if (modeles.has(cle)) return;
    modeles.set(cle, null);
    attente.push(
      moteur.charger(() => lire(cle), arret, preparerVisage(id)).then(
        (m) => void modeles.set(cle, m),
        (e: unknown) => console.warn("Figurine absente", cle, e),
      ),
    );
  }
  /** La taille qui donne la même hauteur à toutes. */
  function echelle(id: IdAnimable, m: ModeleFigurine) {
    const p = PROPORTIONS[id];
    return hauteur / ((p.cou - m.bas) * p.corps + (Math.min(m.haut, 1.05) - p.cou) * p.tete);
  }
  /** En entier, les pieds en x, y, z. Rien tant que le modèle n'est pas arrivé. */
  function poser(id: IdAnimable, o: Partial<PoseFigurine>): PoseFigurine[] {
    const m = modeles.get(id);
    return m ? [{ modele: m, proportions: PROPORTIONS[id], x: 0, y: 0, z: 0, ...o, taille: echelle(id, m) * (o.taille ?? 1) }] : [];
  }
  /** La tête seule : `x, y, z` est son milieu, `taille` son rayon. */
  function tete(id: IdAnimable, o: Partial<PoseFigurine> & { taille: number }): PoseFigurine[] {
    const m = modeles.get(`tetes/${id}`);
    return m ? [{ modele: m, proportions: PROPORTIONS[id], x: 0, y: 0, z: 0, tete: true, ...o }] : [];
  }
  /** La hauteur du cou au-dessus des pieds, pour ce qu'on pose dessus. */
  function cou(id: IdAnimable) {
    const m = modeles.get(id);
    return m ? (PROPORTIONS[id].cou - m.bas) * PROPORTIONS[id].corps * echelle(id, m) : 0;
  }
  return { charger, poser, tete, cou, pretes: () => Promise.all(attente), est: (id: string) => !!modeles.get(id) };
}
export type Troupe = ReturnType<typeof creerTroupe>;
