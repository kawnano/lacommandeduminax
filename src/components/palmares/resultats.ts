import type { LigneClassementDTO, PalmaresDTO, ResultatQuestionDTO } from "@/lib/types";

/** Une question à laquelle personne n'a répondu n'a rien à montrer. */
function aDesResultats(r: ResultatQuestionDTO): boolean {
  return Boolean(r.classement?.length || r.totaux?.length || r.reponses?.length) || (r.moyenne !== undefined && r.nbReponses > 0);
}

/** Les résultats rangés par thème, dans l'ordre de l'édition, sans les questions restées vides. */
export function parTheme(p: PalmaresDTO): { theme: string; resultats: ResultatQuestionDTO[] }[] {
  const groupes: { theme: string; resultats: ResultatQuestionDTO[] }[] = [];
  for (const r of p.resultats.filter(aDesResultats)) {
    const dernier = groupes.at(-1);
    if (dernier && dernier.theme === r.question.theme) dernier.resultats.push(r);
    else groupes.push({ theme: r.question.theme, resultats: [r] });
  }
  return groupes;
}

/** Les totaux valent-ils d'être montrés ? Non quand chacun a répondu autre chose et que les réponses sont signées. */
export function totauxUtiles(r: ResultatQuestionDTO): boolean {
  if (!r.totaux?.length) return false;
  const signees = (r.reponses ?? []).some((rep) => rep.membre !== null);
  return !(signees && r.totaux.every((t) => t.nb <= 1));
}

export type ReponseRegroupee = NonNullable<ResultatQuestionDTO["reponses"]>[number] & { nb: number };

/** Les réponses anonymes identiques (un même mot) ne sont montrées qu'une fois, avec leur nombre. */
export function regrouperReponses(reponses: NonNullable<ResultatQuestionDTO["reponses"]>): ReponseRegroupee[] {
  const sortie: ReponseRegroupee[] = [];
  const parMot = new Map<string, ReponseRegroupee>();
  for (const rep of reponses) {
    if (rep.membre === null && rep.valeur.type === "mot") {
      const cle = rep.valeur.texte.trim().toLocaleLowerCase("fr");
      const deja = parMot.get(cle);
      if (deja) {
        deja.nb += 1;
        continue;
      }
      const nouvelle = { ...rep, nb: 1 };
      parMot.set(cle, nouvelle);
      sortie.push(nouvelle);
    } else sortie.push({ ...rep, nb: 1 });
  }
  return sortie.sort((a, b) => b.nb - a.nb);
}

export function gagnants(classement: LigneClassementDTO[] | undefined): LigneClassementDTO[] {
  return (classement ?? []).filter((l) => l.rang === 1);
}

export function formatMoyenne(m: number): string {
  return m.toLocaleString("fr-FR", { maximumFractionDigits: 1 });
}

export function pluriel(n: number, mot: string): string {
  return `${n} ${mot}${n > 1 ? "s" : ""}`;
}
