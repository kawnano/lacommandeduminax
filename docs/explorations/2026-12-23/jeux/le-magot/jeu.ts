/** Le magot : la page. */
import { preparerSon } from "../socle/sons";
import { ESSAI, monter } from "../socle/toile";
import { creerJeu, type Jeu } from "./partie";
import { creerScene, type SceneMagot } from "./scene";
import { chanson } from "./sons";

// Avant les boutons : la musique attend qu'on la demande.
preparerSon();
const hote = document.querySelector<HTMLElement>("#jeu")!;
let scene: SceneMagot | null = null;
let jeu: Jeu | null = null;
const toile = monter(hote, (moteur, taille) => {
  const s = (scene = creerScene(moteur, taille));
  return {
    pas: (dt) => (jeu ? jeu.pas(dt) : s.pas(dt)),
    dessiner: () => (jeu ? jeu.dessiner() : s.dessiner()),
    surTaille: () => (jeu ? jeu.surTaille() : s.surTaille()),
  };
});
if (!toile || !scene) hote.append(Object.assign(document.createElement("p"), { className: "sans", textContent: "Cet appareil ne sait pas afficher la 3D." }));
else {
  jeu = creerJeu(hote, scene);
  jeu.surTaille();
  chanson();
  if (ESSAI) {
    const j = jeu;
    const s = scene;
    // Le temps passe pas à pas, en laissant le déroulé avancer entre deux pas.
    const passer = async (secondes: number, jusqua?: () => boolean) => {
      for (let i = Math.round(secondes * 60); i > 0; i--) {
        j.pas(1 / 60);
        for (let k = 0; k < 4; k++) await Promise.resolve();
        if (jusqua?.()) break;
      }
      j.dessiner();
    };
    Object.assign(window.__jeu!, { s, etat: j.etat, partie: j.partie, passer });
  }
}
