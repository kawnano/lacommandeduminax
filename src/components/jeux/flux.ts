/**
 * L'écran d'un joueur suit son salon (le serveur : src/server/salons/flux.ts). `EventSource` se reconnecte seul après une coupure nette,
 * mais pas dans deux cas courants : une réponse en erreur pendant que le site redémarre (il abandonne), et une connexion morte sans
 * le savoir (passage du wifi à la 4G, téléphone qui se réveille). Ici, on rouvre jusqu'à revenir ; seul un salon disparu arrête tout.
 */
/** Le serveur dit quelque chose au moins toutes les 6 s : sans rien depuis ce temps-là, la connexion est morte. */
const SILENCE_MS = 14_000;
/** Une connexion qui s'ouvre reçoit sa vue tout de suite. */
const OUVERTURE_MS = 8_000;
/** Au réveil de l'écran, un silence plus court suffit pour rouvrir. */
const REVEIL_MS = 7_000;
/** Une coupure plus courte que ça ne se dit pas. */
export const PREVENIR_MS = 2_500;

type Ecoute = {
  recu: (donnees: string) => void;
  /** Le salon n'existe plus, ou on n'y a plus sa place. */
  ferme: () => void;
  /** Vrai quand la connexion est perdue depuis un moment, faux quand elle revient. */
  coupe: (oui: boolean) => void;
};

/** Suit le flux à cette adresse ; renvoie de quoi arrêter. */
export function suivreFlux(adresse: string, { recu, ferme, coupe }: Ecoute): () => void {
  let flux: EventSource | null = null;
  let arrete = false;
  let entendu = false;
  let dernier = Date.now();
  let essais = 0;
  let perdu = false;
  let alerte: ReturnType<typeof setTimeout> | undefined;
  let relance: ReturnType<typeof setTimeout> | undefined;

  function vivant() {
    entendu = true;
    dernier = Date.now();
    essais = 0;
    clearTimeout(alerte);
    alerte = undefined;
    if (perdu) coupe((perdu = false));
  }
  function douter() {
    alerte ??= setTimeout(() => coupe((perdu = true)), PREVENIR_MS);
  }
  function arreter() {
    arrete = true;
    flux?.close();
    clearTimeout(alerte);
    clearTimeout(relance);
    clearInterval(garde);
    document.removeEventListener("visibilitychange", reveil);
    window.removeEventListener("pageshow", reveil);
    window.removeEventListener("online", ouvrir);
  }
  function finir() {
    if (arrete) return;
    arreter();
    if (perdu) coupe(false);
    ferme();
  }

  function ouvrir() {
    if (arrete) return;
    clearTimeout(relance);
    flux?.close();
    entendu = false;
    dernier = Date.now();
    const f = new EventSource(adresse);
    flux = f;
    f.onmessage = (e) => {
      if (f !== flux) return;
      vivant();
      recu(e.data);
    };
    f.addEventListener("la", (e) => {
      if (f !== flux) return;
      vivant();
      repondre(e.data);
    });
    f.addEventListener("ferme", finir);
    f.onerror = () => {
      if (f !== flux || arrete) return;
      douter();
      if (f.readyState === EventSource.CLOSED) void verifier();
    };
  }

  /** Le navigateur a abandonné sans dire pourquoi : le salon a disparu (404), ou le site ne répond pas pour l'instant. */
  async function verifier() {
    const abandon = new AbortController();
    const trop = setTimeout(() => abandon.abort(), OUVERTURE_MS);
    const statut = await fetch(adresse, { cache: "no-store", signal: abandon.signal }).then(
      (r) => r.status,
      () => 0,
    );
    clearTimeout(trop);
    abandon.abort();
    if (arrete) return;
    if (statut === 404) return finir();
    if (statut === 200) return ouvrir();
    relance = setTimeout(verifier, Math.min(5_000, 1_000 * ++essais));
  }

  /** « Je suis là » : sans réponse, le serveur nous compte parti. Il ne connaît plus ce flux : on en ouvre un autre. */
  function repondre(id: string) {
    const f = flux;
    void fetch("/api/flux", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) }).then(
      (r) => r.status === 404 && f === flux && ouvrir(),
      () => {},
    );
  }

  /** L'écran se rallume, ou la page revient de l'historique. */
  function reveil() {
    if (document.visibilityState === "visible" && (Date.now() - dernier > REVEIL_MS || flux?.readyState === EventSource.CLOSED)) ouvrir();
  }
  const garde = setInterval(() => {
    if (flux?.readyState === EventSource.CLOSED || Date.now() - dernier <= (entendu ? SILENCE_MS : OUVERTURE_MS)) return;
    douter();
    ouvrir();
  }, 2_000);
  document.addEventListener("visibilitychange", reveil);
  window.addEventListener("pageshow", reveil);
  window.addEventListener("online", ouvrir);
  ouvrir();
  return arreter;
}

/**
 * Les touches d'un match : chaque envoi dit tout ce qui est tenu. Un envoi perdu repart, sauf si un plus récent l'a remplacé :
 * sinon une touche relâchée resterait enfoncée sur le serveur.
 */
export function envoiSur<E>(envoyer: (e: E) => Promise<{ ok: boolean }>, essaisMax = 20): (e: E) => void {
  let numero = 0;
  return (e) => {
    const n = ++numero;
    const partir = async (essai: number) => {
      const { ok } = await envoyer(e);
      if (!ok && n === numero && essai < essaisMax) setTimeout(() => n === numero && void partir(essai + 1), 250);
    };
    void partir(1);
  };
}
