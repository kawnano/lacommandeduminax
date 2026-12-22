/**
 * Le site s'habille selon la période (le PO, 18/12) : décor, couleurs et musique changent tout seuls
 * à Noël, au Nouvel An et la semaine avant la cérémonie. Hors période, le comptoir de tous les jours.
 *
 * La date est celle de Paris, lue par le navigateur : un petit script du <head> pose `data-periode`
 * sur <html> avant le premier affichage (pas d'éclair). Le décor est déjà dans la page, caché
 * hors de sa période : aucun code ni image en plus à télécharger.
 *
 * Chacun peut couper le décor (Réglages, « Décor de saison », allumé par défaut, gardé sur l'appareil) :
 * `data-saison` dit la période du jour, `data-periode` celle qu'on montre (rien si le décor est coupé).
 *
 * Pour voir une période à l'avance : `?periode=noel` dans l'adresse (gardé le temps de l'onglet),
 * `?periode=aucune` pour revenir au comptoir, `?periode=auto` pour suivre la date.
 */

export type Periode = "noel" | "nouvel-an";

type Jour = [mois: number, jour: number];

/** Les périodes, dans l'ordre de l'année. Une période peut passer d'une année à l'autre (du 27/12 au 2/1). */
export const CALENDRIER: { periode: Periode; du: Jour; au: Jour }[] = [
  { periode: "noel", du: [12, 1], au: [12, 26] },
  { periode: "nouvel-an", du: [12, 27], au: [1, 2] },
];

const PERIODES: Periode[] = ["noel", "nouvel-an"];

const valeur = ([m, j]: Jour) => m * 100 + j;

/** La période d'un jour (mois de 1 à 12), ou rien. */
export function periodeDuJour(mois: number, jour: number): Periode | null {
  const v = mois * 100 + jour;
  for (const { periode, du, au } of CALENDRIER) {
    const a = valeur(du);
    const b = valeur(au);
    if (a <= b ? v >= a && v <= b : v >= a || v <= b) return periode;
  }
  return null;
}

/** Le jour à Paris, quel que soit le fuseau de l'appareil. */
export function jourAParis(date = new Date()): Jour {
  const morceaux = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", month: "numeric", day: "numeric" }).formatToParts(date);
  const lire = (type: string) => Number(morceaux.find((p) => p.type === type)?.value);
  return [lire("month"), lire("day")];
}

/**
 * Côté serveur, pour une page déjà propre à chacun (rendue à la demande) : le bonnet de Noël si le jour (à Paris) est dans
 * la période. Le décor coupé sur l'appareil, ou une autre période choisie, est rattrapé dans le navigateur par HabitsDeSaison.tsx.
 */
export function habitDuJour(date = new Date()): "" | "-noel" {
  return periodeDuJour(...jourAParis(date)) === "noel" ? "-noel" : "";
}

export const estPeriode = (v: unknown): v is Periode => PERIODES.includes(v as Periode);

const CLE_DECOR = "minax:decor";
const CHANGEMENT = "minax:periode";

/** La période affichée maintenant par la page (posée par le script du <head>). */
export function periodeAffichee(): Periode | null {
  if (typeof document === "undefined") return null;
  const p = document.documentElement.dataset.periode;
  return estPeriode(p) ? p : null;
}

/** La période du jour, que le décor soit montré ou coupé. */
export function periodeDuMoment(): Periode | null {
  if (typeof document === "undefined") return null;
  const p = document.documentElement.dataset.saison;
  return estPeriode(p) ? p : null;
}

/** Le décor de saison est-il montré sur cet appareil ? (Oui, sauf si on l'a coupé.) */
export function decorAllume(): boolean {
  try {
    return localStorage.getItem(CLE_DECOR) !== "non";
  } catch {
    return true;
  }
}

/** Montre ou coupe le décor de saison, tout de suite et pour les prochaines visites. */
export function changerDecor(allume: boolean) {
  try {
    if (allume) localStorage.removeItem(CLE_DECOR);
    else localStorage.setItem(CLE_DECOR, "non");
  } catch {}
  const d = document.documentElement;
  const p = periodeDuMoment();
  if (allume && p) d.dataset.periode = p;
  else delete d.dataset.periode;
  window.dispatchEvent(new Event(CHANGEMENT));
}

/** Prévient quand le décor est montré ou coupé. Rend de quoi arrêter. */
export function suivrePeriode(rappel: () => void): () => void {
  window.addEventListener(CHANGEMENT, rappel);
  return () => window.removeEventListener(CHANGEMENT, rappel);
}

/**
 * Les modèles 3D et les portraits des figurines ont une version de Noël, avec le bonnet (docs/design/comptoir/figurines/noel.mjs) :
 * le suffixe à ajouter au nom du fichier, selon ce que montre la page.
 */
export function habitDeSaison(): "" | "-noel" {
  return periodeAffichee() === "noel" ? "-noel" : "";
}

/**
 * Le même calcul, en script autonome pour le <head> : il tourne avant React. L'heure de Paris y est comptée à la main
 * (une heure de plus que l'heure universelle, deux de fin mars à fin octobre) : `Intl` chargeait tout son calendrier
 * et bloquait chaque page 50 à 130 ms sur un téléphone moyen.
 */
export const scriptPeriode = (calendrier = CALENDRIER) => `(function(){try{var d=document.documentElement,c=${JSON.stringify(calendrier)},k="minax:periode",o=localStorage.getItem("${CLE_DECOR}")!=="non",poser=function(x){d.dataset.saison=x;if(o)d.dataset.periode=x},q=new URLSearchParams(location.search).get("periode");if(q){if(q==="auto")sessionStorage.removeItem(k);else sessionStorage.setItem(k,q)}var f=sessionStorage.getItem(k);if(f){if(f!=="aucune")poser(f);return}var t=Date.now(),y=new Date(t).getUTCFullYear(),h=function(m){var x=new Date(Date.UTC(y,m+1,0,1));return+x-x.getUTCDay()*864e5},p=new Date(t+(t>=h(2)&&t<h(9)?72e5:36e5)),v=(p.getUTCMonth()+1)*100+p.getUTCDate();for(var i=0;i<c.length;i++){var a=c[i].du[0]*100+c[i].du[1],b=c[i].au[0]*100+c[i].au[1];if(a<=b?v>=a&&v<=b:v>=a||v<=b){poser(c[i].periode);return}}}catch(e){}})()`;
export const SCRIPT_PERIODE = scriptPeriode();
