/** La mise en page d'une page arrive dans un fichier à part, que le téléphone garde un an. S'il manque ou s'il est vide (réseau coupé,
 *  copie abîmée gardée par Safari…), la page s'affiche en vrac, et la recharger ne suffit pas : le téléphone reprend sa copie.
 *  Ce petit script, dans le <head>, surveille ces fichiers et redemande celui qui manque sous une adresse neuve, donc sans passer
 *  par la copie gardée, puis remplace cette copie. Vu sur l'iPhone du PO le 31/12, dans Plus ou moins. */

/** Attente avant de juger qu'un fichier n'arrive pas, puis avant chaque nouvel essai (en ms). */
const ATTENTES = [4000, 1500, 5000, 15000];

function surveiller(attentes: number[]) {
  const essais: Record<string, number> = {};

  const estFeuille = (n: unknown): n is HTMLLinkElement =>
    n instanceof HTMLLinkElement && n.rel === "stylesheet" && !n.disabled && n.href.startsWith(`${location.origin}/_next/`);
  const manque = (l: HTMLLinkElement) => {
    try {
      return !l.sheet || l.sheet.cssRules.length === 0;
    } catch {
      // Un fichier à nous toujours lisible quand il est bien arrivé : le refus veut dire que le chargement a échoué.
      return true;
    }
  };

  function secourir(l: HTMLLinkElement) {
    const adresse = l.href;
    if ("secours" in l.dataset || essais[adresse] || !l.isConnected) return;
    essais[adresse] = 1;
    // La copie gardée par le téléphone est remplacée, pour la prochaine visite.
    fetch(adresse, { cache: "reload" }).catch(() => {});
    const demander = () => {
      const n = document.createElement("link");
      n.rel = "stylesheet";
      n.dataset.secours = "";
      n.href = `${adresse}?secours=${Date.now()}`;
      const rate = () => {
        n.remove();
        const attente = attentes[essais[adresse]++];
        // Plus d'essai : la prochaine page ouverte pourra recommencer.
        if (attente) setTimeout(demander, attente);
        else delete essais[adresse];
      };
      n.onerror = rate;
      n.onload = () => void (manque(n) && rate());
      // Juste après l'original : l'ordre des feuilles, donc leurs priorités, ne change pas.
      l.after(n);
    };
    demander();
  }

  const verifier = (n: unknown) => {
    if (estFeuille(n) && manque(n)) secourir(n);
  };
  const toutes = () => document.querySelectorAll("link").forEach(verifier);
  const plusTard = (n: unknown) => {
    if (estFeuille(n)) setTimeout(() => verifier(n), attentes[0]);
  };

  // « load » et « error » ne remontent pas : on les prend à la descente.
  document.addEventListener("error", (e) => verifier(e.target), true);
  document.addEventListener("load", (e) => verifier(e.target), true);
  // Celles déjà arrivées avant ce script, puis celles que Safari n'a jamais demandées (ni « load » ni « error »).
  window.addEventListener("load", toutes);
  document.querySelectorAll("link").forEach(plusTard);
  new MutationObserver((l) => l.forEach((m) => m.addedNodes.forEach(plusTard))).observe(document.head, { childList: true });
}

export const SCRIPT_MISE_EN_PAGE = `(${surveiller.toString()})(${JSON.stringify(ATTENTES)})`;
