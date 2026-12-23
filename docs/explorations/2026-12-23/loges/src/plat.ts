/**
 * Les loges sans la 3D (iPhone en mode isolement, très vieux téléphone, 3D qui tombe sans cesse) : la photo de chaque loge à la place
 * de la pièce. On visite, on fait coucou, on voit ce qui est nouveau. On n'aménage pas : il faudrait voir ce qu'on pose.
 */
import { surnomDansPhrase, surnomDe } from "@/lib/bande";
import { lien } from "./adresses";
import { lire, neufs, noterCoucou, passeChez, vuChez } from "./carnet";
import { parId } from "./catalogue";
import type { Loge } from "./monde";
import { decrire } from "./parler";
import { logeDe, profilDe, PROFILS } from "./profils";

declare const FICHIERS: string;
type Mode = "vivre" | "couloir" | "visite";
const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const racine = document.documentElement;

/** `encore` : on a une carte graphique, on peut retenter la 3D. */
export function ouvrirPlat({ moi, hote = moi, mode: depart = "vivre", encore }: { moi: string; hote?: string; mode?: string; encore: (() => void) | null }) {
  const fin = new AbortController();
  const ecouter = (q: EventTarget, type: string, f: (e: Event) => void) => q.addEventListener(type, f, { signal: fin.signal });
  let mode: Mode = depart === "couloir" || depart === "visite" ? depart : "vivre";
  let chez = mode === "visite" ? hote : moi;
  const photo = (id: string, petite = false) => {
    const mienne = id === moi && !petite && (lire(`loges:photo:${id}`) as string | null);
    return mienne || `${FICHIERS || "/loges/dist/fichiers"}/photos/${id}${petite ? "-480" : ""}.webp`;
  };
  const cadre = $("#plat");
  const mot = $("#mot");
  let effacer = 0;
  const dire = (html: string, ms = 3200) => {
    mot.dataset.ici = "";
    mot.innerHTML = html;
    clearTimeout(effacer);
    effacer = window.setTimeout(() => delete mot.dataset.ici, ms);
  };

  function peindre(foyer?: string) {
    racine.dataset.mode = mode;
    delete mot.dataset.ici;
    racine.dataset.sans3d = "";
    racine.removeAttribute("data-choisi");
    const nouveaux = neufs(moi);
    const loge = (chez === moi && (lire(`loges:${moi}`) as Loge | null)) || logeDe(profilDe(chez));
    racine.dataset.theme = mode !== "couloir" && loge.heure === "nuit" ? "sombre" : "clair";
    const titre = mode === "couloir" ? "Le couloir" : `La loge ${surnomDansPhrase(chez, { de: "de " })}`;
    $("#titre").textContent = titre;
    $<HTMLImageElement>("#portrait").src = lien(`/bande/portraits/${mode === "couloir" ? moi : chez}-128.webp`);
    $("#qui").toggleAttribute("data-fixe", true);
    $<HTMLButtonElement>("#qui").disabled = true;
    $("#retour").hidden = mode === "vivre";
    $("#retour").setAttribute("aria-label", mode === "visite" ? "Retourner dans le couloir" : "Rentrer dans ma loge");
    $("#neufs").hidden = !nouveaux.size;
    $("#neufs").textContent = String(nouveaux.size);
    $("#combien").textContent = nouveaux.size ? `${nouveaux.size} nouveautés` : "";
    cadre.tabIndex = mode === "couloir" ? -1 : 0; // la photo peut déborder : elle défile aussi au clavier
    $("#encore").hidden = !encore;
    $<HTMLButtonElement>("#coucou").disabled = false;
    if (mode === "couloir")
      cadre.innerHTML = `<ul class="portes">${PROFILS.map((p) => `<li><button type="button" class="tuile" data-chez="${p.id}"><img src="${photo(p.id, true)}" alt="" width="480" height="400" loading="lazy"><span class="nom">${p.id === moi ? "Ma loge" : surnomDe(p.id)}</span>${nouveaux.has(p.id) ? '<b class="neuf">Nouveau</b>' : ""}</button></li>`).join("")}</ul>`;
    else {
      const image = new Image(1200, 1000);
      image.alt = decrire(loge, chez);
      image.src = photo(chez);
      cadre.replaceChildren(image);
      // Au téléphone, la photo est plus large que l'écran : on part du milieu de la pièce.
      const centrer = () => cadre.scrollTo({ left: (cadre.scrollWidth - cadre.clientWidth) / 2 });
      image.onload = centrer;
      centrer();
    }
    if (foyer) document.querySelector<HTMLElement>(foyer)?.focus({ preventScroll: true });
  }
  function entrer(id: string) {
    chez = id;
    mode = id === moi ? "vivre" : "visite";
    const neuf = neufs(moi).has(id) && profilDe(id).neuf;
    peindre(mode === "visite" ? "#coucou" : "#visiter");
    if (!neuf) return;
    vuChez(id);
    dire(`<b>${parId.get(neuf.m)!.nom}</b>Nouveau chez ${surnomDe(id).replace(/^L(?=e |a |')/, "l")}`);
  }
  const couloir = () => {
    const depuis = chez;
    mode = "couloir";
    peindre(`[data-chez="${depuis}"]`);
  };
  const rentrer = () => entrer(moi);

  ecouter(cadre, "click", (e) => {
    const id = (e.target as Element).closest<HTMLElement>("[data-chez]")?.dataset.chez;
    if (id) entrer(id);
  });
  ecouter($("#visiter"), "click", couloir);
  ecouter($("#maison"), "click", rentrer);
  ecouter($("#retour"), "click", () => (mode === "visite" ? couloir() : rentrer()));
  ecouter($("#coucou"), "click", () => {
    noterCoucou(chez, moi);
    $<HTMLButtonElement>("#coucou").disabled = true;
    dire(`${surnomDe(chez)} le saura en rentrant`);
  });
  ecouter($("#encore"), "click", () => encore?.());

  peindre();
  const passe = mode === "vivre" && passeChez(moi);
  if (passe) {
    noterCoucou(moi, null);
    dire(`<img src="${lien(`/bande/portraits/${passe}-128.webp`)}" alt="" width="44" height="44"><span><b>${surnomDe(passe)}</b>vous a fait coucou</span>`, 4200);
  } else dire("Sans la 3D, on visite mais on n'aménage pas", 4200);

  return {
    etat: () => ({ mode, moi, hote: chez }),
    arreter() {
      fin.abort();
      clearTimeout(effacer);
      cadre.replaceChildren();
      $<HTMLButtonElement>("#qui").disabled = false;
      $("#encore").hidden = true;
      delete racine.dataset.sans3d;
      delete mot.dataset.ici;
    },
  };
}
