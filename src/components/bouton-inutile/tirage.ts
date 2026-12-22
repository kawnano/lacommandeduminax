/**
 * Quelle surprise pour cet appui ? Un sac mélangé, gardé d'une visite à l'autre : jamais deux fois la même avant de les avoir
 * toutes vues. La rare n'est pas dans le sac : à chaque appui, elle a une chance sur cent de prendre la place.
 */
export const SURPRISES = ["atterrissage", "habiboo", "casse", "fuite", "gravite", "tour", "multiplication", "panne", "danse", "saisie", "rien"] as const;
export const RARE = "or";
export const CHANCE_RARE = 0.01;
export type Surprise = (typeof SURPRISES)[number] | typeof RARE;

export const estSurprise = (x: unknown): x is Surprise => x === RARE || (SURPRISES as readonly unknown[]).includes(x);

function melanger(alea: () => number): Surprise[] {
  const l: Surprise[] = [...SURPRISES];
  for (let i = l.length - 1; i > 0; i--) {
    const j = Math.floor(alea() * (i + 1));
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
}

/**
 * Tire une surprise : rend celle à jouer et le sac qui reste. `derniere` ne revient pas en tête d'un sac neuf, et la toute première
 * n'est jamais « Rien ». `possible` écarte celles que la page ne permet pas ; elles restent dans le sac pour une autre fois.
 */
export function tirer(sac: readonly Surprise[] | null, derniere: Surprise | null, possible: (s: Surprise) => boolean = () => true, alea: () => number = Math.random): { surprise: Surprise; sac: Surprise[] } {
  if (sac && alea() < CHANCE_RARE) return { surprise: RARE, sac: [...sac] };
  let reste: Surprise[] = (sac ?? []).filter((s) => s !== RARE);
  if (!reste.some(possible)) {
    reste = melanger(alea);
    const evitee = sac ? derniere : "rien";
    if (reste[0] === evitee) reste.push(reste.shift()!);
  }
  const surprise = reste.find(possible) ?? "rien";
  return { surprise, sac: reste.filter((s) => s !== surprise) };
}

const CLE = "minax:bouton";

/** Le sac de cet appareil. Sans mémoire (navigation privée), chaque visite repart d'un sac neuf. */
export function tirerIci(possible: (s: Surprise) => boolean): Surprise {
  let sac: Surprise[] | null = null;
  let derniere: Surprise | null = null;
  try {
    const garde = JSON.parse(localStorage.getItem(CLE) ?? "null") as { sac?: unknown; derniere?: unknown } | null;
    if (garde && Array.isArray(garde.sac)) sac = garde.sac.filter(estSurprise);
    if (garde && estSurprise(garde.derniere)) derniere = garde.derniere;
  } catch {}
  const t = tirer(sac, derniere, possible);
  try {
    localStorage.setItem(CLE, JSON.stringify({ sac: t.sac, derniere: t.surprise }));
  } catch {}
  return t.surprise;
}
