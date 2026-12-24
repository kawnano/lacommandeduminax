import "server-only";
import { and, eq, isNull } from "drizzle-orm";
import { MAX_IMPORT, idPlaylistYoutube, type ImportDTO } from "@/lib/recos";
import type { Id } from "@/lib/types";
import { importPlaylist, reco } from "../../../db/schema";
import { ErreurAcces } from "../acces";
import { db } from "../db";
import { ErreurYoutube, acces, copier, importActif } from "./youtube";

/**
 * Copier la playlist d'une reco dans son YouTube Music. La copie dure (un titre à la fois) : elle continue côté serveur et l'écran demande où elle en est.
 * L'avancement est en mémoire : si le serveur redémarre pendant une copie, l'écran propose de recommencer.
 * Il est posé sur `globalThis` : Next charge ce fichier une fois pour les actions et une fois pour l'API, qui doivent voir la même copie.
 */
type Etat = { enCours: Map<string, ImportDTO>; depense: { jour: string; unites: number } };
const CLE = Symbol.for("minax.recos-import");
const etat = ((globalThis as typeof globalThis & { [CLE]?: Etat })[CLE] ??= { enCours: new Map(), depense: { jour: "", unites: 0 } });
const { enCours } = etat;
const cleDe = (recoId: Id, compteId: Id) => `${recoId}:${compteId}`;
const lienVers = (playlist: string) => `https://music.youtube.com/playlist?list=${playlist}`;
const PLEIN = "YouTube a fait le plein pour aujourd'hui. Réessaie demain.";

/** Ce qu'on garde du quota de Google (10 000 unités par jour) pour les copies ; 50 par titre, remis à zéro à minuit en Californie, comme chez eux. */
const BUDGET = 9000;
const jourGoogle = () => new Date().toLocaleDateString("fr-CA", { timeZone: "America/Los_Angeles" });
function titresPossibles(): number {
  if (etat.depense.jour !== jourGoogle()) etat.depense = { jour: jourGoogle(), unites: 0 };
  return Math.floor((BUDGET - etat.depense.unites) / 50) - 1;
}

export function avancement(recoId: Id, compteId: Id): ImportDTO | null {
  return enCours.get(cleDe(recoId, compteId)) ?? null;
}

const echec = (e: unknown): ImportDTO => {
  const raison = e instanceof ErreurYoutube ? e.raison : "panne";
  if (raison === "reconnecter") return { etat: "connecter", fait: 0, total: 0, message: null, lien: null };
  const message = raison === "quota" ? PLEIN : raison === "introuvable" ? "Cette playlist est vide ou privée." : "YouTube ne répond pas. Réessaie dans un moment.";
  return { etat: "echec", fait: 0, total: 0, message, lien: null };
};

/** Lance la copie, ou rend celle déjà lancée ou déjà faite. */
export async function importer(recoId: Id, compteId: Id): Promise<ImportDTO> {
  const cle = cleDe(recoId, compteId);
  const deja = enCours.get(cle);
  if (deja?.etat === "en cours") return deja;
  const [[r], [fait]] = await Promise.all([
    db().select({ titre: reco.titre, lien: reco.lien, nbTitres: reco.nbTitres }).from(reco).where(and(eq(reco.id, recoId), isNull(reco.retireeLe))),
    db().select().from(importPlaylist).where(and(eq(importPlaylist.recoId, recoId), eq(importPlaylist.compteId, compteId))),
  ]);
  if (fait) return { etat: "fait", fait: 0, total: 0, message: null, lien: lienVers(fait.playlist) };
  const source = idPlaylistYoutube(r?.lien ?? null);
  if (!r || !source || !importActif()) throw new ErreurAcces("INTROUVABLE", "Cette playlist n'est plus là.");
  const place = Math.min(titresPossibles(), MAX_IMPORT);
  if (place < 1) return { etat: "echec", fait: 0, total: 0, message: PLEIN, lien: null };

  // Deux touchers de suite ne font qu'une copie : le premier a pu réserver la place pendant la lecture de la base.
  const devance = enCours.get(cle);
  if (devance?.etat === "en cours") return devance;
  enCours.set(cle, { etat: "en cours", fait: 0, total: 0, message: null, lien: null });
  let jeton: string;
  try {
    jeton = await acces(compteId);
  } catch (e) {
    enCours.delete(cle);
    return echec(e);
  }
  void (async () => {
    try {
      etat.depense.unites += 50; // la playlist elle-même
      let compte = 0;
      const c = await copier(source, r.titre, jeton, place, (n, total) => {
        etat.depense.unites += (n - compte) * 50;
        compte = n;
        enCours.set(cle, { etat: "en cours", fait: n, total, message: null, lien: null });
      });
      if (!c.copies) throw new ErreurYoutube(c.quota ? "quota" : "introuvable");
      const entiere = Math.max(c.total, r.nbTitres ?? 0); // coupée si elle est très longue ou si le quota du jour est presque atteint
      await db().insert(importPlaylist).values({ recoId, compteId, playlist: c.id }).onConflictDoNothing();
      enCours.set(cle, { etat: "fait", fait: c.copies, total: c.total, message: c.copies < entiere ? `${c.copies} titres copiés sur ${entiere}.` : null, lien: lienVers(c.id) });
    } catch (e) {
      enCours.set(cle, echec(e));
    }
    setTimeout(() => enCours.delete(cle), 10 * 60_000).unref();
  })();
  return enCours.get(cle)!;
}
