/** Le carnet de la tour : la carte des balises, ce que veulent les passagers, les pannes, les consignes du soir. */
import { SURNOMS } from "@/lib/bande";
import { el, tete } from "../socle/page";
import { enSvg } from "./balises";
import { FUMEES, HUMEURS, TEMOINS, type Cap, type Carnet, type Consigne, type Fumee, type Humeur, type Objet, type Piste, type Temoin } from "./regles";

const svg = (dedans: string, classe = "") => {
  const s = el("span", { class: `dessin ${classe}`, "aria-hidden": "true" });
  s.innerHTML = dedans;
  return s;
};
const ANGLES: Record<Cap, number> = { droite: 0, bas: 90, gauche: 180, haut: -90 };
export const CAP_DIT: Record<Cap, string> = { gauche: "à gauche", droite: "à droite", haut: "monte", bas: "descends" };
export const fleche = (cap: Cap) => svg(`<svg viewBox="0 0 24 24" style="rotate:${ANGLES[cap]}deg"><path d="M3 9.2h8.5V4L21 12l-9.5 8v-5.2H3z"/></svg>`, "fleche");
const DESSINS: Record<Temoin, string> = {
  cloche: '<path d="M12 3.500a5.5 5.5 0 0 1 5.5 5.500c0 5 2 6 2 7.500h-15c0-1.5 2-2.5 2-7.500A5.5 5.5 0 0 1 12 3.500zM9.8 19a2.3 2.3 0 0 0 4.4 0z"/>',
  goutte: '<path d="M12 2.500c4 5 6.3 8 6.3 11.500a6.3 6.3 0 0 1-12.6 0c0-3.5 2.3-6.5 6.3-11.500z"/>',
  etoile: '<path d="M12 2.500l2.9 6.2 6.6.8-4.9 4.6 1.3 6.700L12 17.500l-5.9 3.3 1.3-6.700L2.5 9.500l6.6-.8z"/>',
};
export const temoin = (t: Temoin) => svg(`<svg viewBox="0 0 24 24">${DESSINS[t]}</svg>`, "temoin");
export const TEMOIN_DIT: Record<Temoin, string> = { cloche: "Cloche", goutte: "Goutte", etoile: "Étoile" };
export const OBJET_DIT: Record<Objet, string> = { klaxon: "Klaxon", cacahuetes: "Cacahuètes", oreiller: "Oreillers", levier: "Levier", ventilo: "Ventilateur", cle: "Clé" };
const nomme = (o: Objet) => el("figure", { class: "nomme" }, objet(o), el("figcaption", {}, OBJET_DIT[o]));
export const objet = (o: Objet) => el("img", { src: `images/${o}.webp`, alt: OBJET_DIT[o], class: "objet", draggable: "false" });

const HUMEUR_DIT: Record<Humeur, string> = { rage: "En colère", baille: "Endormi", larmes: "En larmes", peur: "Mort de peur" };
const FUMEE_DIT: Record<Fumee, string> = { verte: "Fumée verte", rose: "Fumée rose", jaune: "Fumée jaune" };
const CONSIGNES: Record<Consigne, [string, string]> = {
  gd: ["La carte est à l'envers", "Gauche veut dire droite."],
  hb: ["La carte est tête en bas", "Monte veut dire descends."],
  fumee: ["Le mécano a tout mélangé", "Fumée verte : lis la rose. Fumée rose : lis la verte."],
  humeur: ["Ils ont trop bu de café", "En larmes : lis « Endormi ». Endormi : lis « En larmes »."],
};
const PISTE_DIT: Record<Piste, string> = { rouge: "la rouge", verte: "la verte", bleue: "la bleue" };

/** Ce que la tour doit demander à son pilote. Seul, on le voit : pas besoin de le lire. */
const demande = (texte: string) => el("p", { class: "demande" }, texte);
const carte = (c: Carnet) => el("div", { class: "page-carte" }, demande("Quel dessin vois-tu ?"), el("ul", { class: "carte" }, ...c.balises.map((b) => el("li", { "aria-label": `${b.id.replace("-", ", ")} : ${CAP_DIT[b.cap]}` }, svg(enSvg(b.id), "neon"), fleche(b.cap)))));
function abord(c: Carnet) {
  const table = c.pannes;
  return el(
    "div",
    { class: "abord" },
    demande("Qui parle ? De quelle humeur ?"),
    el(
      "ul",
      { class: "humeurs" },
      ...HUMEURS.map((h) => el("li", {}, el("b", {}, HUMEUR_DIT[h]), nomme(c.humeurs[h]))),
      c.chouchou ? el("li", { class: "chouchou" }, tete(c.chouchou.qui), el("b", {}, `${SURNOMS[c.chouchou.qui]}, toujours`), nomme(c.chouchou.objet)) : null,
    ),
    table ? demande("Quelle fumée ? Quel voyant ?") : null,
    table
      ? el(
          "table",
          { class: "pannes" },
          el("thead", {}, el("tr", {}, el("td"), ...TEMOINS.map((t) => el("th", { scope: "col", "aria-label": TEMOIN_DIT[t] }, temoin(t))))),
          el("tbody", {}, ...FUMEES.map((f) => el("tr", {}, el("th", { scope: "row", class: `f-${f}` }, el("i"), FUMEE_DIT[f]), ...TEMOINS.map((t) => el("td", {}, nomme(table[f][t])))))),
        )
      : null,
  );
}
const cesoir = (c: Carnet) =>
  el(
    "div",
    { class: "cesoir" },
    ...c.consignes.map((k) => el("p", { class: "consigne" }, el("b", {}, CONSIGNES[k][0]), CONSIGNES[k][1])),
    c.piste ? el("p", { class: `consigne piste p-${c.piste}` }, el("b", {}, `Atterris sur ${PISTE_DIT[c.piste]}`), el("i"), el("i"), el("i"), el("i"), el("i")) : null,
  );

/** Le carnet entier ; `ouvert` : la page montrée d'abord. */
export function creerCarnet(c: Carnet, auChangement: () => void) {
  const pages = [
    ["Carte", carte(c)],
    ["À bord", abord(c)],
    ["Ce soir", cesoir(c)],
  ] as const;
  const onglets = pages.map(([titre], i) => el("button", { type: "button", role: "tab", click: () => aller(i, true) }, titre));
  if (c.consignes.length) onglets[2].append(el("i", { class: "point", "aria-label": "à lire" }));
  const feuilles = pages.map(([titre, contenu]) => el("section", { class: "folio", "aria-label": titre }, el("h3", {}, titre), contenu));
  function aller(n: number, geste = false) {
    onglets.forEach((o, i) => o.setAttribute("aria-selected", String(i === n)));
    feuilles.forEach((f, i) => f.classList.toggle("ici", i === n));
    if (geste) auChangement();
  }
  aller(0);
  return { page: el("div", { class: "carnet" }, el("div", { class: "onglets", role: "tablist" }, ...onglets), el("div", { class: "feuilles" }, ...feuilles)), aller };
}
