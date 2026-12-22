import "server-only";
import { JEUX_SEULS, type JeuSeul, type PartieEnCours, type Presence } from "@/lib/presence";
import { consommer } from "../auth/limiteur";
import { modeSimulation } from "../mode";
import { comptesCaches, noterVu } from "../en-ligne";
import { identiteDuCompte, jetonAppareil } from "../salons/joueur";
import { defisPour } from "../salons/nain/moteur";
import { partiesPour } from "../salons/parties";
// Les moteurs déclarent leurs salons en se chargeant : ils doivent tous l'être avant la première lecture.
import "../salons/moteur";
import "../salons/file/moteur";
import "../salons/etage/moteur";
import "../salons/lucarne/moteur";
import "../salons/bal-masque/moteur";
import "../salons/poids-lourd/moteur";
import { enLigne, signaler } from "./memoire";

const RIEN: Presence = { enLigne: [], parties: [], defis: [] };

/** Un membre connecté se signale (et dit quel jeu il a ouvert seul) : qui d'autre est là, les parties en cours, les défis qui l'attendent. Un visiteur ne voit rien. */
export async function presence(adresse: string, jeu: string | null): Promise<Presence> {
  if (modeSimulation()) return { ...RIEN, parties: await partiesDuMembre(null) };
  if (!consommer(`presence:${adresse}`, 600, 60_000)) return RIEN;
  const moi = await identiteDuCompte();
  if (!moi?.compteId || !consommer(`presence:${moi.compteId}`, 60, 60_000)) return RIEN;
  // « Visible en ligne » éteint : il n'est vu nulle part et ne voit personne ; un défi déjà lancé l'attend toujours.
  if ((await comptesCaches()).has(moi.compteId)) return { ...RIEN, defis: defisPour(moi.compteId) };
  noterVu(moi.compteId);
  signaler({ id: moi.compteId, nom: moi.nom, figurine: moi.figurine, jeu: (JEUX_SEULS as readonly (string | null)[]).includes(jeu) ? (jeu as JeuSeul) : null });
  return { enLigne: enLigne(moi.compteId), parties: await partiesDuMembre(moi.compteId), defis: defisPour(moi.compteId) };
}

/** Les parties à montrer à ce membre, sur cet appareil : pour que l'accueil arrive avec elles. */
export async function partiesDuMembre(compteId: string | null): Promise<PartieEnCours[]> {
  const parties = partiesPour({ compteId, jeton: await jetonAppareil() });
  if (modeSimulation()) return parties;
  const caches = await comptesCaches();
  if (compteId && caches.has(compteId)) return [];
  // Une partie où il ne reste que des gens cachés ne s'annonce pas.
  return parties.map((p) => ({ ...p, joueurs: p.joueurs.filter((j) => !j.id || !caches.has(j.id)) })).filter((p) => p.joueurs.length > 0);
}
