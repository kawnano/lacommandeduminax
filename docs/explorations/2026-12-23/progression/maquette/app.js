import { $, etat, garder, ouvrir, remettre, tete } from "./commun.js";
import { FIGURINES } from "./donnees.js";
import { vueAnnee } from "./annee.js";
import { vueCaisse } from "./caisse.js";
import { vueStatue } from "./statue.js";
import { vueSaisons } from "./saisons.js";
import { vueVitrine } from "./vitrine.js";

const VUES = {
  annee: { nom: "L'année", long: "L'année simulée", image: "images/objets/tour.webp", monter: vueAnnee },
  caisse: { nom: "La caisse", long: "La grande commande", image: "images/menu-caisse.webp", monter: vueCaisse },
  statue: { nom: "La statue", long: "La statue", image: "images/menu-statue.webp", monter: vueStatue },
  saisons: { nom: "Saisons", long: "Les saisons", image: "images/saisons/lagon-petit.webp", monter: vueSaisons },
  vitrine: { nom: "Vitrine", long: "Trophées et titres", image: "images/objets/lucarne-or.webp", monter: vueVitrine },
};
let quitter = null;

function menu(ici) {
  $(".menu").innerHTML = `<div class="menu-liens">${Object.entries(VUES).map(([id, v]) => `<a href="#${id}"${id === ici ? ' aria-current="page"' : ""}><img src="${v.image}" alt=""><span class="long">${v.long}</span><span class="court">${v.nom}</span></a>`).join("")}</div>
    <button class="menu-moi" aria-label="Changer de figurine">${tete(etat.moi)}<span><b>${FIGURINES[etat.moi]}</b><small>Changer</small></span></button><small class="menu-note">Maquette. Joueurs et scores inventés.</small>`;
  $(".menu-moi").onclick = () =>
    ouvrir(`<div class="qui"><h2>Qui es-tu ?</h2><div>${Object.entries(FIGURINES).map(([f, n]) => `<button data-moi="${f}" aria-pressed="${f === etat.moi}">${tete(f)}<b>${n}</b></button>`).join("")}</div><button class="bouton second" data-zero>Tout recommencer</button></div>`, (d) => {
      d.querySelectorAll("[data-moi]").forEach((b) => (b.onclick = () => ((etat.moi = b.dataset.moi), garder(), d.close(), aller())));
      d.querySelector("[data-zero]").onclick = () => (remettre(), d.close(), aller());
    });
}

function aller() {
  const demande = location.hash.slice(1);
  const id = demande === "tickets" ? "caisse" : VUES[demande] ? demande : "annee";
  quitter?.();
  $("#feuille").close();
  const ou = $("#vue");
  const neuf = ou.cloneNode(false);
  neuf.dataset.vue = id;
  ou.replaceWith(neuf);
  menu(id);
  quitter = VUES[id].monter(neuf) ?? null;
  if (demande === "tickets") $(".tk").scrollIntoView();
  else scrollTo(0, 0);
}
addEventListener("hashchange", aller);
aller();
