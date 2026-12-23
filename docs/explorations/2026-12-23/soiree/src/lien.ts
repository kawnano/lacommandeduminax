/** Le flux d'un écran : il se rouvre tout seul, au retour de veille, et quand le battement du serveur ne s'entend plus. */
const SILENCE_MS = 6_500;
/** Une ouverture qui ne répond pas : on recommence, sur une connexion neuve. */
const OUVERTURE_MS = 2_500;

export function ouvrirFlux(adresse: string, recevoir: Record<string, (donnees: string) => void>, surEtat: (relie: boolean) => void) {
  let source: EventSource | null = null;
  let entendu = 0;
  let perdu: ReturnType<typeof setTimeout> | null = null;
  let relance: ReturnType<typeof setTimeout> | null = null;
  const entendre = () => {
    entendu = Date.now();
    if (perdu) clearTimeout(perdu);
    perdu = null;
    surEtat(true);
  };
  function ouvrir() {
    if (source) perdu ??= setTimeout(() => surEtat(false), 1_200);
    source?.close();
    if (relance) clearTimeout(relance);
    entendu = Date.now();
    const s = (source = new EventSource(adresse));
    s.onopen = entendre;
    s.addEventListener("bat", entendre);
    for (const [nom, f] of Object.entries(recevoir))
      s.addEventListener(nom, (e) => {
        entendu = Date.now();
        f((e as MessageEvent<string>).data);
      });
    s.onerror = () => {
      // Un trou d'une seconde ne se montre pas : le flux revient presque toujours avant.
      perdu ??= setTimeout(() => surEtat(false), 1_200);
      if (s.readyState === EventSource.CLOSED) relance = setTimeout(ouvrir, 1_500);
    };
  }
  const veiller = () => document.visibilityState === "visible" && Date.now() - entendu > (source?.readyState === EventSource.OPEN ? SILENCE_MS : OUVERTURE_MS) && ouvrir();
  const i = setInterval(veiller, 1_000);
  document.addEventListener("visibilitychange", veiller);
  addEventListener("online", ouvrir);
  addEventListener("pageshow", veiller);
  ouvrir();
  const fermer = () => {
    clearInterval(i);
    if (perdu) clearTimeout(perdu);
    if (relance) clearTimeout(relance);
    document.removeEventListener("visibilitychange", veiller);
    removeEventListener("online", ouvrir);
    removeEventListener("pageshow", veiller);
    source?.close();
  };
  return { fermer, ouvrir };
}
