"use server";

import { z } from "zod";
import type { Compteurs } from "@/lib/lucarne/objectifs";
import { IDS_FIGURINES } from "@/lib/lucarne/regles";
import { matchPlausible, NB_TOURS, tourPlausible, type ClassementLucarne } from "@/lib/lucarne/tournoi";
import type { Resultat } from "@/lib/types";
import { enResultat, ErreurAcces } from "@/server/acces";
import { consommer } from "@/server/auth/limiteur";
import { dureePossible } from "@/server/billet";
import { adresseIp } from "@/server/auth/requete";
import { noterPartie } from "@/server/activite/service";
import { jetonAppareilOuNouveau } from "@/server/salons/joueur";
import { verifier } from "@/server/schemas";
import { compteOuVisiteur } from "./lecture";
import * as service from "./service";

const figurine = z.enum(IDS_FIGURINES);
const petit = z.number().int().min(0).max(99);
const schemaMatch = z
  .object({
    mode: z.enum(["tournoi", "rapide"]),
    figurine,
    adversaire: figurine,
    buts: petit,
    encaisses: petit,
    duree: z.number().int().min(0).max(3600),
    /** Le tour joué (tournoi) et le total du tournoi en cours après ce match. */
    tour: z.number().int().min(0).max(NB_TOURS - 1).optional(),
    points: z.number().int().min(0).max(1_000_000).optional(),
    /** Mes buts de la tête (objectif du Rat). */
    tetes: petit.optional(),
    /** Celui de la page (src/server/billet.ts). */
    billet: z.string().max(200),
  })
  .strict();
export type MatchFini = z.infer<typeof schemaMatch>;

/**
 * Un match solo fini : noté dans l'historique des parties (src/server/activite/), avec ou sans compte.
 * Avec un compte : un tour du tournoi gagné va au classement, et le match compte pour les objectifs (personnages à gagner).
 * Rend le classement et les compteurs à jour (null sans compte : les objectifs restent sur l'appareil).
 */
export async function finirMatchLucarne(m: MatchFini): Promise<Resultat<{ record: boolean; classement: ClassementLucarne; compteurs: Compteurs } | null>> {
  const e = verifier(schemaMatch, m);
  if (!e.ok) return e;
  return enResultat(async () => {
    const d = e.donnees;
    const moi = await compteOuVisiteur();
    const cle = moi ? `lucarne:${moi.id}` : `lucarne:visiteur:${await adresseIp()}`;
    if (!consommer(cle, 180, 3_600_000)) throw new ErreurAcces("TROP_DE_TENTATIVES", "Beaucoup de matchs d'un coup. Réessaie dans un moment.");
    const gagne = d.buts > d.encaisses;
    const tour = d.mode === "tournoi" && gagne && d.tour !== undefined && d.points !== undefined ? { figurine: d.figurine, tour: d.tour, points: d.points, buts: d.buts, encaisses: d.encaisses, duree: d.duree } : null;
    const vrai = matchPlausible(d) && dureePossible("lucarne", d.billet, d.duree);
    if (tour && !(vrai && tourPlausible(tour))) throw new ErreurAcces("INVALIDE", "Ce score n'a pas l'air possible.");
    const record = moi && tour ? await service.enregistrer(moi.id, tour) : false;
    // Un match qui n'est pas allé au bout ne compte pas pour les objectifs.
    const compteurs = moi ? await service.compterMatch(moi.id, vrai ? { gagne, encaisses: d.encaisses, tetes: Math.min(d.tetes ?? 0, d.buts) } : null) : null;
    const fin = new Date();
    noterPartie({
      jeu: "lucarne",
      debut: new Date(fin.getTime() - d.duree * 1000),
      fin,
      reglages: { mode: d.mode, ...(d.tour !== undefined ? { tour: d.tour } : {}) },
      resultat: { adversaire: d.adversaire, buts: d.buts, encaisses: d.encaisses, ...(tour ? { points: tour.points } : {}) },
      joueurs: [{ compteId: moi?.id ?? null, appareil: moi ? null : await jetonAppareilOuNouveau(), nom: moi?.nomAffiche ?? "Sans compte", figurine: d.figurine, score: d.buts, rang: gagne ? 1 : 2, gagnant: gagne }],
    });
    return moi && compteurs ? { record, classement: await service.classement(moi.id), compteurs } : null;
  });
}
