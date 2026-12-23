/**
 * Limites contre les abus, gardées en mémoire (rien n'est stocké en base).
 * Un seul processus sert le site : la mémoire suffit. Un redémarrage remet les compteurs à zéro.
 */
type Fenetre = { nb: number; fin: number };
type Echecs = { nb: number; bloqueJusqua: number; dernier: number };

const CLE = Symbol.for("minax.limiteur");
type Etat = { fenetres: Map<string, Fenetre>; echecs: Map<string, Echecs>; nettoyeLe?: number };
type AvecEtat = typeof globalThis & { [CLE]?: Etat };

function etat(): Etat {
  const g = globalThis as AvecEtat;
  g[CLE] ??= { fenetres: new Map(), echecs: new Map() };
  return g[CLE];
}

function nettoyer(maintenant: number) {
  const e = etat();
  // Une fois par minute au plus : tout relire à chaque demande coûterait cher quand il y a beaucoup de monde.
  if (e.fenetres.size + e.echecs.size < 10_000 || maintenant - (e.nettoyeLe ?? 0) < 60_000) return;
  e.nettoyeLe = maintenant;
  for (const [k, f] of e.fenetres) if (f.fin < maintenant) e.fenetres.delete(k);
  for (const [k, x] of e.echecs) if (x.dernier < maintenant - 3_600_000 && x.bloqueJusqua < maintenant) e.echecs.delete(k);
}

/** Compte une tentative (ou `poids` d'un coup) ; false si la limite (max par fenêtre) est atteinte. */
export function consommer(cle: string, max: number, fenetreMs: number, maintenant = Date.now(), poids = 1): boolean {
  nettoyer(maintenant);
  const fenetres = etat().fenetres;
  const f = fenetres.get(cle);
  if (!f || f.fin < maintenant) {
    fenetres.set(cle, { nb: poids, fin: maintenant + fenetreMs });
    return true;
  }
  if (f.nb + poids > max) return false;
  f.nb += poids;
  return true;
}

export const ECHECS_AVANT_ATTENTE = 5;
const ATTENTE_MAX = 15 * 60_000;

/** Millisecondes d'attente restantes avant une nouvelle tentative (0 = libre). */
export function attenteRestante(cle: string, maintenant = Date.now()): number {
  const x = etat().echecs.get(cle);
  return x && x.bloqueJusqua > maintenant ? x.bloqueJusqua - maintenant : 0;
}

/** Après 5 échecs, attente croissante : 30 s, 1 min, 2 min… jusqu'à 15 min. */
export function noterEchec(cle: string, maintenant = Date.now()): void {
  nettoyer(maintenant);
  const echecs = etat().echecs;
  const x = echecs.get(cle) ?? { nb: 0, bloqueJusqua: 0, dernier: 0 };
  if (x.dernier < maintenant - 3_600_000) x.nb = 0; // une heure sans échec : on repart de zéro
  x.nb += 1;
  x.dernier = maintenant;
  if (x.nb >= ECHECS_AVANT_ATTENTE) {
    x.bloqueJusqua = maintenant + Math.min(ATTENTE_MAX, 30_000 * 2 ** (x.nb - ECHECS_AVANT_ATTENTE));
  }
  echecs.set(cle, x);
}

/** Rend une tentative comptée dans une fenêtre (essai finalement réussi). */
export function rembourser(cle: string): void {
  const f = etat().fenetres.get(cle);
  if (f && f.nb > 0) f.nb -= 1;
}

/** Retire un échec noté par avance (essai finalement réussi), sans effacer les autres. */
export function retirerEchec(cle: string): void {
  const x = etat().echecs.get(cle);
  if (!x || x.nb === 0) return;
  x.nb -= 1;
  if (x.nb < ECHECS_AVANT_ATTENTE) x.bloqueJusqua = 0;
}

export function effacerEchecs(cle: string): void {
  etat().echecs.delete(cle);
}

/** Pour les tests. */
export function viderLimiteur(): void {
  (globalThis as AvecEtat)[CLE] = { fenetres: new Map(), echecs: new Map() };
}

/**
 * Clé d'une adresse pour les limites : une adresse IPv6 est regroupée par bloc /64
 * (un même abonné en dispose de milliards) ; une IPv4 reste telle quelle.
 */
export function cleAdresse(ip: string): string {
  if (!ip.includes(":")) return ip;
  const [tete, queue = ""] = ip.toLowerCase().split("::");
  const debut = tete ? tete.split(":") : [];
  const fin = queue ? queue.split(":") : [];
  const complet = ip.includes("::") ? [...debut, ...Array(Math.max(0, 8 - debut.length - fin.length)).fill("0"), ...fin] : debut;
  return complet.slice(0, 4).map((x) => x.replace(/^0+(?=.)/, "")).join(":") + "::/64";
}
