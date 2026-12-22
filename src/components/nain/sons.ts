"use client";

/**
 * Les bruits de la mine, fabriqués dans le navigateur : du bois, de la pierre et un marimba, tous courts, ronds et discrets (le PO, 22/12 :
 * ceux de la maquette étaient « trop forts et pas beaux du tout »). Rien de strident, rien qui dure : la mèche brûle en silence.
 */
import { useEffect, useRef } from "react";
import { hz, note, souffle, type Voies } from "@/components/son/bruitages";
import { voiesAudio } from "@/components/son/moteur";
import { reglages } from "@/components/son/reglages";
import { vainqueur, type VueNain } from "@/lib/nain";

/** Une lame de marimba : la note, et une pointe claire qui s'éteint tout de suite. */
function lame(v: Voies, t: number, midi: number, volume = 0.05, duree = 0.5) {
  const f = hz(midi);
  note(v, f, t, duree, volume, { attaque: 0.006, echo: 0.25 });
  note(v, f * 3.93, t, 0.07, volume * 0.16, { attaque: 0.004 });
}
/** Un petit coup sur du bois. */
function bois(v: Voies, t: number, f: number, volume: number) {
  note(v, f, t, 0.09, volume, { vers: f * 0.72, attaque: 0.003 });
  note(v, f * 2.4, t, 0.035, volume * 0.25, { attaque: 0.003 });
}
/** De la pierre qui roule, étouffée. */
function pierre(v: Voies, t: number, duree: number, volume: number, f = 420) {
  souffle(v, t, duree, volume, { type: "lowpass", f, vers: 110, q: 0.3, attaque: 0.02, echo: 0.12 });
}

export type SonNain = "arrivee" | "compte" | "marche" | "question" | "reponse" | "autre" | "tic" | "juste" | "faux" | "gagne" | "perdu" | "egal";
export const SONS_NAIN: Record<SonNain, (v: Voies, t: number) => void> = {
  arrivee: (v, t) => [67, 72].forEach((m, i) => lame(v, t + i * 0.11, m, 0.04)),
  compte: (v, t) => lame(v, t, 67, 0.04, 0.35),
  marche: (v, t) => [0, 1, 2, 3].forEach((i) => bois(v, t + 0.06 + i * 0.19, i % 2 ? 128 : 142, 0.028)),
  question: (v, t) => [64, 71].forEach((m, i) => lame(v, t + i * 0.09, m, 0.038)),
  reponse: (v, t) => {
    bois(v, t, 330, 0.055);
    pierre(v, t, 0.12, 0.03, 700);
  },
  autre: (v, t) => bois(v, t, 230, 0.035),
  tic: (v, t) => bois(v, t, 620, 0.02),
  // La roche cède (un souffle sourd), puis la gemme répond.
  juste: (v, t) => {
    pierre(v, t, 0.4, 0.06);
    [72, 76, 79, 84].forEach((m, i) => lame(v, t + 0.12 + i * 0.075, m, 0.042));
  },
  faux: (v, t) => {
    pierre(v, t, 0.4, 0.06);
    [55, 51].forEach((m, i) => lame(v, t + 0.14 + i * 0.16, m, 0.05, 0.4));
  },
  gagne: (v, t) => [60, 67, 72, 76, 79, 84].forEach((m, i) => lame(v, t + i * 0.12, m, 0.046, i === 5 ? 1.1 : 0.5)),
  perdu: (v, t) => [67, 64, 60].forEach((m, i) => lame(v, t + i * 0.2, m, 0.042, 0.6)),
  egal: (v, t) => [64, 67, 64, 67].forEach((m, i) => lame(v, t + i * 0.14, m, 0.042)),
};

export function sonnerNain(son: SonNain, dans = 0) {
  const v = voiesAudio();
  if (!v || !reglages().effets) return;
  SONS_NAIN[son](v, v.c.currentTime + 0.01 + dans);
}

/** Ce que le duel fait entendre quand la vue du serveur change. Mes propres réponses sonnent au toucher (PartieNain). */
export function sonDuNain(avant: VueNain | null, apres: VueNain): SonNain | null {
  if (!avant) return null;
  const q = apres.question;
  if (avant.phase !== apres.phase || avant.question?.numero !== q?.numero) {
    if (apres.phase === "fin") {
      const gagnant = apres.joueurs.length < 2 ? apres.moi : vainqueur(apres.joueurs);
      return gagnant === null ? "egal" : gagnant === apres.moi ? "gagne" : "perdu";
    }
    if (apres.phase === "revele" && q) return q.choixDe?.[apres.moi] === q.juste ? "juste" : "faux";
    return apres.phase === "question" ? "marche" : null;
  }
  // La question arrive : le serveur envoie son texte à l'ouverture.
  if (apres.phase === "question" && !avant.question?.texte && q?.texte) return "question";
  if (apres.joueurs.length > avant.joueurs.length) return "arrivee";
  const autres = (v: VueNain) => v.joueurs.filter((j) => j.id !== v.moi && j.repondu).length;
  return autres(apres) > autres(avant) ? "autre" : null;
}

/** La réponse tombe un court instant après : la flamme file au bout de la mèche. */
const DANS: Partial<Record<SonNain, number>> = { juste: 0.22, faux: 0.22, gagne: 0.3, perdu: 0.3, egal: 0.3 };

export function useSonsNain(vue: VueNain | null) {
  const avant = useRef<VueNain | null>(null);
  useEffect(() => {
    if (!vue) return;
    const son = sonDuNain(avant.current, vue);
    avant.current = vue;
    if (son) sonnerNain(son, DANS[son]);
  }, [vue]);
}

/** Les dernières secondes : un petit coup de bois chacune. Le compte à rebours du départ : une note par chiffre. */
export function useTicFinal(secondes: number | null, seuil = 4, son: SonNain = "tic") {
  const derniere = useRef<number | null>(null);
  useEffect(() => {
    if (secondes === null) return;
    if (secondes !== derniere.current && secondes > 0 && secondes <= seuil) sonnerNain(son);
    derniere.current = secondes;
  }, [secondes, seuil, son]);
}
