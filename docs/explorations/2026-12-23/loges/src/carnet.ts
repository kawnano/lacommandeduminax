/** Ce que la maquette retient d'une visite à l'autre, dans le navigateur. Sur le site : deux petites tables. */
import { profilDe, PROFILS } from "./profils";

export const lire = (cle: string) => {
  try {
    return JSON.parse(localStorage.getItem(cle) ?? "null") as unknown;
  } catch {
    return null;
  }
};
export const garder = (cle: string, v: unknown) => {
  try {
    localStorage.setItem(cle, JSON.stringify(v));
  } catch {
    /* navigation privée, ou plus de place : la loge vaut pour cette visite */
  }
};

const vus = new Set((lire("loges:vus") as string[] | null) ?? []);
/** Chez qui quelque chose a changé depuis notre dernière visite. */
export const neufs = (moi: string) => new Set(PROFILS.filter((p) => p.neuf && p.id !== moi && !vus.has(`${p.id}:${p.neuf.m}`)).map((p) => p.id));
export function vuChez(id: string) {
  const p = profilDe(id);
  if (!p.neuf) return;
  vus.add(`${p.id}:${p.neuf.m}`);
  garder("loges:vus", [...vus]);
}

const coucous = (lire("loges:coucous") as Record<string, string | null> | null) ?? {};
/** Qui nous a fait coucou en notre absence : on ne l'apprend qu'une fois. */
export const passeChez = (moi: string) => (coucous[moi] === undefined ? profilDe(moi).passe : coucous[moi]) ?? null;
export function noterCoucou(chez: string, de: string | null) {
  coucous[chez] = de;
  garder("loges:coucous", coucous);
}
