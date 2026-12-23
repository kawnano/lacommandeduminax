/** Les saisons : six petits mondes par an, un objet par semaine, et rien qui disparaisse. */
import { $, $$, ICONES } from "./commun.js";
import { SAISONS } from "./donnees.js";

let ici = 0, semaine = 5;
const PLACES = { seul: [[50, 82.2, 54]], duo: [[36, 82, 44], [64, 82, 44]] };

export function vueSaisons(ou) {
  fetch("images/saisons/saisons.json").then((r) => r.json()).then((p) => {
    for (const s of SAISONS) if (p[s.id]?.duo) s.places = p[s.id].duo.map((x) => [x.x, x.y, x.h]);
    montrer();
  }).catch(() => {});
  ou.innerHTML = `
  <section class="sa">
    <div class="sa-scene"><button class="rond" data-va="-1" aria-label="Saison précédente">${ICONES.gauche}</button><div class="sa-monde"></div><button class="rond" data-va="1" aria-label="Saison suivante">${ICONES.droite}</button></div>
    <div class="sa-cote"></div>
    <div class="sa-annee" role="group" aria-label="Les six saisons">${SAISONS.map((s, i) => `<button data-saison="${i}" style="--f:${s.fond[0]};--n:${s.fond[1]}"><img src="images/saisons/${s.id}-petit.webp" alt=""><b>${s.nom}</b><small>${s.quand}</small></button>`).join("")}</div>
  </section>`;

  function montrer(sens = 0) {
    const s = SAISONS[ici];
    $(".sa", ou).style.cssText = `--f:${s.fond[0]};--n:${s.fond[1]}`;
    const places = s.compagnons.length > 1 ? (s.places ?? PLACES.duo) : PLACES.seul;
    $(".sa-monde", ou).innerHTML = `<img src="images/saisons/${s.id}.webp" alt="${s.nom}">${s.compagnons.map((c, i) => `<img class="hote" src="site/compagnons/${c}-2x.webp" alt="" style="left:${places[i][0]}%;top:${places[i][1]}%;height:${places[i][2]}%;animation-delay:${i * 0.35}s">`).join("")}`;
    if (sens) $(".sa-monde", ou).animate([{ transform: `translateX(${sens * 12}%) scale(.94)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 380, easing: "cubic-bezier(.2,.8,.3,1)" });
    const tout = semaine >= 8;
    $(".sa-cote", ou).innerHTML = `
      <h1>${s.nom}</h1><p class="sa-hote">${s.hote} tien${s.compagnons.length > 1 ? "nent" : "t"} le Bazar huit semaines. Un objet arrive chaque vendredi.</p>
      <div class="sa-semaine"><button class="rond" data-semaine="-1" aria-label="Semaine d'avant"${semaine <= 1 ? " disabled" : ""}>${ICONES.gauche}</button><b>Semaine ${semaine} sur 8</b><button class="rond" data-semaine="1" aria-label="Semaine d'après"${tout ? " disabled" : ""}>${ICONES.droite}</button></div>
      <div class="sa-objets">${s.objets.map((o, i) => { const n = ici * 8 + i; return `<span data-la="${i < semaine}" data-neuf="${i === semaine - 1}"><i class="arrivage" style="--x:${n % 8};--y:${Math.floor(n / 8)}"></i><small>${i < semaine ? o : "Bientôt"}</small></span>`; }).join("")}</div>
      <p class="sa-reste">${tout ? `Les huit objets restent au Bazar, au même prix. Qui les a tous porte le titre « ${s.titre} », cette année ou la prochaine.` : "Tu rates une semaine ? Tu ne rates rien : tout reste au Bazar."}</p>`;
    $$("[data-saison]", ou).forEach((b, i) => b.setAttribute("aria-pressed", i === ici));
  }
  ou.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const avant = ici;
    if (b.dataset.va) ici = (ici + Number(b.dataset.va) + 6) % 6;
    if (b.dataset.saison) ici = Number(b.dataset.saison);
    if (b.dataset.semaine) semaine = Math.max(1, Math.min(8, semaine + Number(b.dataset.semaine)));
    montrer(b.dataset.va ? Number(b.dataset.va) : Math.sign(ici - avant));
    if (b.dataset.saison) $(".sa-scene", ou).scrollIntoView({ block: "nearest", behavior: "smooth" });
  };
  montrer();
}
