/** La vitrine : un trophée par jeu, les titres que l'on porte, et les exploits que personne n'annonce. */
import { $, $$, confettis, etat, garder, mot, nombre, ouvrir, segments, tete } from "./commun.js";
import { aLa, dans, FIGURINES, finition, FINITIONS, GAGES, JEUX, NOMS_FINITIONS, SAISONS, SECRETS, TITRES_NIVEAU } from "./donnees.js";

let porte = "trophees", reponses = false;
const NIVEAU = 17;

export function vueVitrine(ou) {
  ou.innerHTML = `<section class="vi"><header class="tete-vue"><h1>Ta vitrine</h1>${segments("porte", [["trophees", "Trophées"], ["titres", "Titres"], ["secrets", "Secrets"]], porte)}</header><div class="vi-corps"></div></section>`;
  const corps = $(".vi-corps", ou);

  const trophees = () => {
    const or = JEUX.filter((j) => finition(j) === 3).length;
    corps.innerHTML = `<div class="armoire">${JEUX.map((j) => { const f = finition(j); return `<button data-jeu="${j.id}" data-f="${f}" aria-label="${j.nom}, ${f < 0 ? "pas encore joué" : NOMS_FINITIONS[f]}"><img src="images/objets/${j.id}${FINITIONS[Math.max(0, f)]}.webp" alt=""><small>${j.nom}</small></button>`; }).join("")}<i class="bout"></i><i class="bout"></i></div>
      <p class="note">${or} en or sur 13. Un trophée change de métal quand on progresse dans son jeu, et se pose dans la loge.</p>`;
  };

  const ficheJeu = (id) => {
    const j = JEUX.find((x) => x.id === id), f = finition(j), suivant = j.paliers[f + 1];
    ouvrir(`<div class="fj" data-f="${f}"><img class="fj-objet" src="images/objets/${id}${FINITIONS[Math.max(0, f)]}.webp" alt=""><h2>${j.nom}</h2>
      <p>${j.moi ? `<b>${nombre(j.moi)}</b> ${j.quoi}` : "Pas encore joué"}${suivant ? ` · ${NOMS_FINITIONS[f + 1].toLowerCase()} à ${nombre(suivant)}` : ""}</p>
      <ol>${FINITIONS.map((x, i) => `<li data-ok="${f >= i}"><img src="images/objets/${id}${x}.webp" alt=""><small>${i ? nombre(j.paliers[i]) : "1 partie"}</small></li>`).join("")}</ol>
      <p class="fj-titre">En or, tu peux porter « ${j.titre} »</p>
      <button class="bouton" data-defier>Défier quelqu'un</button></div>`, (d) => ($("[data-defier]", d).onclick = () => defier(j)));
  };

  const defier = (j) => {
    let qui = Object.keys(FIGURINES).find((f) => f !== etat.moi), gage = 0;
    const score = () => Math.max(1, Math.round(j.moi * (1 + (qui.charCodeAt(1) % 5) / 10) + 1));
    ouvrir("", (d) => {
      const montrer = () => {
        d.querySelector(".df")?.remove();
        d.insertAdjacentHTML("beforeend", `<div class="df"><h2>Défier ${dans(qui)}</h2>
          <div class="df-tetes">${Object.keys(FIGURINES).filter((f) => f !== etat.moi).map((f) => `<button data-qui="${f}" aria-pressed="${f === qui}" aria-label="${FIGURINES[f]}">${tete(f)}</button>`).join("")}</div>
          <div class="df-carte"><img src="images/objets/${j.id}.webp" alt=""><p>Trois jours pour faire mieux que <b>${nombre(score())}</b> ${j.quoi}</p></div>
          <div class="df-gage"><span>Qui perd s'appelle, trois jours</span><b class="etiquette-titre">${GAGES[gage]}</b><button class="bouton second" data-gage>Un autre</button></div>
          <button class="bouton" data-envoyer>Envoyer le défi</button>
          <p class="note">Rien à payer, rien à perdre d'autre. S'il refuse, personne ne le sait.</p></div>`);
        $$("[data-qui]", d).forEach((b) => (b.onclick = () => ((qui = b.dataset.qui), montrer())));
        $("[data-gage]", d).onclick = () => ((gage = (gage + 1) % GAGES.length), montrer());
        $("[data-envoyer]", d).onclick = () => (d.close(), mot(`Défi envoyé ${aLa(qui)}`));
      };
      montrer();
    });
  };

  const titres = () => {
    const gagnes = [
      ...TITRES_NIVEAU.filter(([n]) => n <= NIVEAU).map(([n, t]) => [t, `Niveau ${n}`]),
      ...JEUX.filter((j) => finition(j) === 3).map((j) => [j.titre, `${j.nom} en or`]),
      ...SECRETS.filter((s) => s.trouve).map((s) => [s.titre, "Exploit secret"]),
      [SAISONS[5].titre, "Collection du manoir"],
    ];
    const suite = TITRES_NIVEAU.filter(([n]) => n > NIVEAU);
    corps.innerHTML = `<div class="ti"><div class="ti-moi"><div class="scene"><span class="scene-socle"></span><img class="scene-figurine" src="site/entiere/${etat.moi}-2x.webp" alt="${FIGURINES[etat.moi]}"></div><b class="ti-nom">${FIGURINES[etat.moi]}</b><b class="etiquette-titre">${etat.titre}</b></div>
      <div class="ti-liste"><div class="ti-plaques">${gagnes.map(([t, d]) => `<button data-titre="${t}" aria-pressed="${t === etat.titre}"><b>${t}</b><small>${d}</small></button>`).join("")}</div>
      <h2>Plus haut</h2><div class="ti-plaques">${suite.map(([n, t]) => `<span><b>${t}</b><small>Niveau ${n}</small></span>`).join("")}</div></div></div>`;
  };

  const secrets = () => {
    corps.innerHTML = `<div class="se-haut"><p>${SECRETS.filter((s) => s.trouve).length} exploits trouvés sur ${SECRETS.length}. Les autres n'ont qu'un indice.</p><label class="bascule"><input type="checkbox" id="se-reponses"${reponses ? " checked" : ""}><span>Voir les réponses, pour toi seulement</span></label></div>
      <div class="se-liste">${SECRETS.map((s) => `<article data-ok="${!!s.trouve}" data-lu="${reponses}"><i class="cachet">${s.trouve ? "M" : "?"}</i><p>${s.indice}</p>${s.trouve || reponses ? `<b>${s.titre}</b><small>${s.fait}</small>` : ""}</article>`).join("")}</div>`;
    $("#se-reponses", ou).onchange = (e) => ((reponses = e.target.checked), secrets());
  };

  const montrer = () => {
    $$("[data-porte]", ou).forEach((b) => b.setAttribute("aria-pressed", b.dataset.porte === porte));
    ({ trophees, titres, secrets })[porte]();
  };
  ou.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.porte) (porte = b.dataset.porte), montrer();
    if (b.dataset.jeu) ficheJeu(b.dataset.jeu);
    if (b.dataset.titre) {
      etat.titre = b.dataset.titre;
      garder();
      titres();
      confettis($(".scene", ou), 18);
    }
  };
  montrer();
}
