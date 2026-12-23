/** Un téléphone qui joue tout seul : pour regarder la démo sans toucher à rien, et pour essayer le serveur avec beaucoup de téléphones. */
import { POSES, type Geste, type ImageControle, type VueManette } from "./commun";

export function creerPilote(envoyer: (g: Geste) => void, hasard: () => number = Math.random) {
  let fait = "";
  let minuteurs: ReturnType<typeof setTimeout>[] = [];
  let n = 1000;
  let tenu = false;
  let lutte: ReturnType<typeof setInterval> | null = null;
  const plusTard = (ms: number, f: () => void) => void minuteurs.push(setTimeout(f, ms));
  const un = <T>(l: readonly T[]) => l[Math.floor(hasard() * l.length)];
  function arreter() {
    minuteurs.forEach(clearTimeout);
    minuteurs = [];
    if (lutte) clearInterval(lutte);
    lutte = null;
    if (tenu) envoyer({ type: "avancer", tenu: (tenu = false), n: ++n });
  }
  /** À chaque vue : une étape nouvelle, une réponse. */
  function voir(v: VueManette) {
    const j = v.jeu;
    const p = v.prive;
    const cle = [v.phase, v.numero, j && "n" in j ? j.n : "", j && "etape" in j ? j.etape : "", p?.id === "poids" ? p.etat === "dehors" : ""].join();
    if (cle === fait) return;
    fait = cle;
    arreter();
    if (v.phase === "regle") plusTard(1200 + hasard() * 1800, () => envoyer({ type: "pret" }));
    if (v.phase === "tirage" && v.tirage) {
      const e = un(v.tirage.propositions);
      plusTard(1500 + hasard() * 2500, () => envoyer({ type: "proposer", epreuve: e }));
    }
    if (v.phase === "photo") plusTard(1500 + hasard() * 3000, () => envoyer({ type: "poser", pose: un(POSES).id }));
    if (v.phase === "ceremonie") for (let k = 0; k < 4; k++) plusTard(400 + k * 500, () => envoyer({ type: "sauter" }));
    if (["tirage", "bilan", "surprise"].includes(v.phase)) for (let k = 0; k < 3; k++) plusTard(1200 + k * 900 + hasard() * 500, () => envoyer({ type: "jeter", quoi: hasard() < 0.7 ? "tomate" : "fleur", id: un(v.joueurs).id }));
    if (!j || !p) return;
    const reflechir = 2200 + hasard() * 4000;
    if (j.id === "quiz" && j.etape === "question") plusTard(reflechir, () => envoyer({ type: "reponse", choix: Math.floor(hasard() * 4) }));
    if (j.id === "qui" && j.etape === "vote") plusTard(reflechir, () => envoyer({ type: "voter", id: un(v.joueurs).id }));
    if (j.id === "coffre" && j.etape === "monte" && p.id === "coffre" && p.etat === "dedans") plusTard(3500 + hasard() * 6500, () => envoyer({ type: "sortir" }));
    if (j.id === "magot" && j.etape === "choix") plusTard(1800 + hasard() * 2500, () => {
      const fait = hasard() < 0.4 ? "voler" : "partager";
      envoyer({ type: "magot", fait, dit: hasard() < 0.85 ? "partager" : "voler" });
    });
    if (j.id === "magot" && j.etape === "doute") plusTard(1800 + hasard() * 3000, () => envoyer({ type: "designer", qui: j.paroles?.find((x) => x.id !== v.moi && x.louche && x.dit !== "voler")?.id ?? null }));
    if (j.id === "balance" && p.id === "balance") {
      const cible = p.cible;
      if (p.donneur && j.etape === "indice" && cible !== null) plusTard(reflechir, () => envoyer({ type: "indice", texte: cible < 30 ? `Très ${j.gauche.toLowerCase()}` : cible > 70 ? `Très ${j.droite.toLowerCase()}` : "Entre les deux" }));
      if (!p.donneur && j.etape === "poser") plusTard(reflechir, () => envoyer({ type: "aiguille", position: /Très/.test(j.indice ?? "") ? (j.indice!.toLowerCase().includes(j.gauche.toLowerCase()) ? 15 : 85) : 20 + hasard() * 60, valide: true }));
    }
    if (p.id === "poids") {
      const appuis: [number, number] = [0, 0];
      if (p.etat === "dehors") lutte = setInterval(() => p.cibles.length && envoyer({ type: "lancerSur", id: un(p.cibles) }), 3300);
      else {
        let a = hasard() * 6.28;
        lutte = setInterval(() => {
          a += (hasard() - 0.5) * 2;
          const frappe = hasard() < 0.5;
          if (frappe) appuis[0]++;
          envoyer({ type: "entree", x: Math.cos(a) * 0.55, z: Math.sin(a) * 0.55, frappe, saisir: false, n: ++n, appuis: [...appuis] });
        }, 350);
      }
    }
  }
  /** La course : il lit la même image que le grand écran, avec le temps de réaction de quelqu'un. */
  function regarder(i: ImageControle) {
    const veut = i.c === 0;
    if (veut === tenu) return;
    tenu = veut;
    plusTard(180 + hasard() * 260, () => envoyer({ type: "avancer", tenu: veut, n: ++n }));
  }
  return { voir, regarder, arreter: () => ((fait = ""), arreter()) };
}
export type Pilote = ReturnType<typeof creerPilote>;
