import "server-only";
import { JEUX_SEULS, type JeuSeul, type PartieEnCours, type Presence } from "@/lib/presence";
import { consommer } from "../auth/limiteur";
import { modeSimulation } from "../mode";
import { identiteDuCompte, jetonAppareil } from "../salons/joueur";
import { defisPour } from "../salons/nain/moteur";
import { partiesPour } from "../salons/parties";
// Les moteurs déclarent leurs salons en se chargeant : ils doivent tous l'être avant la première lecture.
import "../salons/moteur";
import "../salons/file/moteur";
import "../salons/etage/moteur";
import "../salons/lucarne/moteur";
import { enLigne, signaler } from "./memoire";

const RIEN: Presence = { enLigne: [], parties: [], defis: [] };

/** Un membre connecté se signale (et dit quel jeu il a ouvert seul) : qui d'autre est là, les parties en cours, les défis qui l'attendent. Un visiteur ne voit rien. */
export async function presence(adresse: string, jeu: string | null): Promise<Presence> {
  if (modeSimulation()) return { ...RIEN, parties: await partiesDuMembre(null) };
  if (!consommer(`presence:${adresse}`, 600, 60_000)) return RIEN;
  const moi = await identiteDuCompte();
  if (!moi?.compteId || !consommer(`presence:${moi.compteId}`, 60, 60_000)) return RIEN;
  signaler({ id: moi.compteId, nom: moi.nom, figurine: moi.figurine, jeu: (JEUX_SEULS as readonly (string | null)[]).includes(jeu) ? (jeu as JeuSeul) : null });
  return { enLigne: enLigne(moi.compteId), parties: await partiesDuMembre(moi.compteId), defis: defisPour(moi.compteId) };
}

/** Les parties à montrer à ce membre, sur cet appareil : pour que l'accueil arrive avec elles. */
export async function partiesDuMembre(compteId: string | null): Promise<PartieEnCours[]> {
  return partiesPour({ compteId, jeton: await jetonAppareil() });
}
