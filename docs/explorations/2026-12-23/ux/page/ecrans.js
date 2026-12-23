// Les trois propositions. Chaque écran est dessiné à sa vraie taille, puis réduit pour tenir dans la page.
const ic = (n) => `<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const tete = (nom) => `<img src="img/tete-${TETES[nom] ?? "base"}.webp" alt="">`;
const calme = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const habit = (id, image) => { const j = JEUX[id]; return `--f:${j.f};--c:${j.c};--t:${j.t};--d:${j.d};--a:${j.a};--ab:${j.ab};--at:${j.at};--o:${j.o};--ot:${j.ot};--police:'${j.police}';--graisse:${id === "nain" ? 800 : 400};--image:url(img/${image}.webp)`; };
const coins = (quitter = "Quitter") => `<div class="coins"><button class="rond" aria-label="${quitter}">${ic("gauche")}</button><button class="rond" aria-label="Réglages">${ic("reglages")}</button></div>`;
const confettis = () => `<div class="confettis" aria-hidden="true">${Array.from({ length: 34 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:${["#c62a1b", "#f3d37a", "#2a78d6", "#1fa34a", "#ff5fa2"][i % 5]};animation-delay:${((i * 13) % 20) / 14}s"></i>`).join("")}</div>`;

// ——— Fin de partie ———
function fin(id, situation) {
  const j = JEUX[id], solo = !!j.score, bien = situation === "bien", sans = situation === "sans";
  const moi = "Mirabelle";
  let titre, gros, sous, lignes, figs, tampon = "";
  if (solo) {
    const n = bien ? j.score : j.avant;
    const liste = [...j.rangs, [moi, bien ? j.score : j.avant]].sort((a, b) => b[1] - a[1]);
    const place = liste.findIndex((l) => l[0] === moi);
    const devant = liste[place - 1];
    titre = j.nom; gros = n;
    sous = `Encore ${ecrire(j, devant[1] - n)} pour passer ${devant[0]}`;
    lignes = liste.slice(Math.max(0, place - 2), Math.max(0, place - 2) + 3).map((l) => [liste.indexOf(l) + 1, l[0], ecrire(j, l[1]), l[0] === moi]);
    if (bien) tampon = `<div class="tampon">Record</div>`;
    figs = j.affiche ? "" : `<img class="saute" src="img/nain-2x.webp" alt="">`;
  } else if (j.groupe) {
    const l = bien ? j.rangs : j.perdu;
    titre = bien ? j.groupe : `${l[0][0]} gagne`;
    lignes = l.map((x, i) => [i + 1, x[0], ecrire(j, x[1]), x[0] === moi]);
    figs = l.map((x, i) => `<img class="saute ${i ? "petit" : ""} ${i === 1 ? "gauche" : ""}" style="animation-delay:${(l.length - i) * 0.12}s" src="img/${TETES[x[0]]}-2x.webp" alt="">`).join("");
  } else {
    titre = j.ensemble[bien ? 0 : 1]; gros = j.total[bien ? 0 : 1]; sous = j.legende;
    const qui = ["Mirabelle", "Marmite", "Patachon"];
    lignes = null;
    figs = qui.map((x, i) => `<img class="saute ${i ? "petit" : ""} ${i === 1 ? "gauche" : ""}" style="animation-delay:${(3 - i) * 0.12}s" src="img/${TETES[x]}-2x.webp" alt="">`).join("");
  }
  return `<div class="e ${solo ? "solo" : ""} ${bien ? "fete" : ""}" style="${habit(id, j.affiche ? `affiche-${id}` : `salle-${id}`)}">
    <div class="decor"></div>${bien ? confettis() : ""}${coins()}
    ${figs ? `<div class="figs">${figs}</div>` : ""}
    <div class="panneau">${tampon}
      <div class="grand-titre gros" style="font-size:${titre.length > 16 ? 32 : 40}px;text-shadow:0 3px 18px var(--f)">${titre}</div>
      ${gros !== undefined ? `<div class="score"><b${typeof gros === "string" && gros.length > 7 ? ` class="mot"` : ""}><span data-compte="${typeof gros === "number" ? gros : ""}">${gros.toLocaleString("fr-FR")}</span>${typeof gros === "number" ? `<small>${j.u(gros)}</small>` : ""}</b><span>${sous}</span></div>` : ""}
      ${lignes ? `<ol class="rang">${lignes.map(([r, nom, v, m], i) => `<li class="${m ? "moi" : ""}" style="--n:${i}"><i>${r}</i>${tete(nom)}<span>${m ? "Toi" : nom}</span><b>${v}</b></li>`).join("")}</ol>` : ""}
      ${sans ? `<div class="garder"><span>Crée ton compte, ${solo ? `ce ${j.quoi === "barre" || j.quoi === "montée" ? "score" : j.quoi}` : "cette partie"} te suit.</span><button class="btn court">Créer mon compte</button></div>` : ""}
      <div class="boutons"><button class="btn action" data-rejouer>Rejouer</button>${solo ? `<button class="btn">Classement</button>` : `<button class="btn" data-autres aria-expanded="false">Autre jeu</button>`}</div>
    </div>
    ${solo ? "" : `<div class="tiroir" role="dialog" aria-label="On joue à quoi ?" hidden><div class="tiroir-haut"><span class="grand-titre">On joue à quoi ?</span><button class="rond" data-autres aria-label="Fermer">${ic("croix")}</button></div>
      <div class="affiches">${Object.keys(JEUX).filter((k) => JEUX[k].places && k !== id).map((k, i) => `<button data-ensemble="${k}" style="--n:${i}" ><img src="img/mini-${k}.webp" alt=""><span>${k === "nain" ? "Le nain" : JEUX[k].nom}</span></button>`).join("")}</div></div>`}</div>`;
}
function animerScore(racine) {
  const b = racine.querySelector("[data-compte]"), n = Number(b?.dataset.compte);
  if (!n || calme()) return;
  const depart = performance.now();
  const pas = (t) => { if (!b.isConnected) return; const k = Math.min(1, (t - depart) / 700), e = 1 - (1 - k) ** 3; b.textContent = Math.round(n * e).toLocaleString("fr-FR"); if (k < 1) requestAnimationFrame(pas); };
  requestAnimationFrame(pas);
}

// ——— Salon ———
const ARRIVENT = [["Marmite", "#ff9d2e"], ["Turbo", "#ff7ab8"], ["Patachon", "#7bd88f"]];
const REGLES = { lucarne: "Match d'une minute", balance: "1 tour, 30 s pour poser", file: "5 manches, de 1 à 100", etage: "Temps normal, avec jokers", nain: "15 s par question", poids: "4 sur le ring", bal: "Mélange, 7 joueurs" };
let presents = 1;
function salon(id, role) {
  const j = JEUX[id], places = j.places;
  presents = Math.min(presents, places);
  const hote = role === "hote", manque = presents < 2;
  const qui = [["Mirabelle", "#4aa3ff"], ...ARRIVENT].slice(0, presents);
  if (!hote && presents < 2) { presents = 2; return salon(id, role); }
  const cases = Array.from({ length: places }, (_, i) => qui[i]
    ? `<div class="place"><img class="fig saute" src="img/${TETES[qui[i][0]]}-2x.webp" alt=""><span class="nom" style="--teinte:${qui[i][1]}">${(hote ? i === 0 : i === 1) ? "Toi" : qui[i][0]}</span></div>`
    : `<div class="place libre"><button data-arrive aria-label="Inviter quelqu'un">${ic("plus")}</button><span class="nom">Inviter</span></div>`).join("");
  return `<div class="e salon" style="${habit(id, `salle-${id}`)}">
    <div class="decor"></div>${coins()}
    <div class="code"><button data-code aria-label="Copier le code K, P, M, Z"><span class="lettres">${[..."KPMZ"].map((l, n) => `<b style="--n:${n}">${l}</b>`).join("")}${ic("copier")}</span></button></div>
    <div class="sol" style="--places:${places}">${cases}</div>
    <div class="panneau">
      <div class="grand-titre gros">${j.nom}</div>
      ${hote ? `<button class="regle">${ic("reglages")}<span>${REGLES[id]}</span>${ic("droite")}</button>` : `<div class="regle">${ic("reglages")}<span>${REGLES[id]}</span></div>`}
      ${hote ? `<button class="btn action" data-lancer ${manque ? "disabled" : ""}>${manque ? "Il manque un joueur" : `Lancer à ${presents}`}</button>` : `<button class="btn" disabled>Mirabelle lance la partie</button>`}
    </div></div>`;
}

// ——— Sans compte ———
const VISITEUR = {
  profil: { nom: "Profil", titre: "Choisis ta figurine", texte: "Elle te suit dans tous les jeux.", habit: ["#e4e8ea", "#fafbfb", "#16191b", "#525c61", "#f3d37a", "#221a0a"] },
  bazar: { nom: "Bazar", titre: "Le Bazar", texte: "Un compagnon t'attend.", habit: ["#e4e8ea", "#fafbfb", "#16191b", "#525c61", "#8fe3d0", "#10282a"] },
  contrat: { nom: "Le contrat", titre: "Une mission secrète", texte: "Touche le dossier.", habit: ["#16110d", "#33271e", "#fbf1dc", "#d9bfa6", "#f3d37a", "#221a0a"] },
  palmares: { nom: "Palmarès", titre: "Qui a gagné ?", texte: "Les résultats sont pour ceux qui ont voté.", habit: ["#0d1147", "#232a75", "#fff6dc", "#c3cbf6", "#f3c95b", "#221a0a"] },
};
let figurine = "gobelin", ouvert = false;
function visiteur(id) {
  const v = VISITEUR[id], [f, c, t, d, o, ot] = v.habit;
  const heros = {
    profil: `<img class="grande saute" src="img/${figurine}-2x.webp" alt="">`,
    bazar: `<i class="halo"></i><img class="grande" src="img/nain-2x.webp" alt=""><img class="autour" style="left:4%;top:18%" src="img/fantome-2x.webp" alt=""><img class="autour" style="right:3%;top:10%;animation-delay:-1s" src="img/dragon-2x.webp" alt=""><img class="autour" style="left:3%;bottom:6%;animation-delay:-2s" src="img/pirate-2x.webp" alt=""><img class="autour" style="right:3%;bottom:8%;animation-delay:-1.5s" src="img/astronaute-2x.webp" alt="">`,
    contrat: `<div class="dossier"><button data-dossier aria-pressed="${ouvert}" aria-label="Ouvrir le dossier"><span><em>Secret</em></span><span><div>Fais-lui dire <mark>«&nbsp;c'est pas faux&nbsp;»</mark> trois fois dans la même soirée.</div></span></button></div>`,
    palmares: "",
  }[id];
  return `<div class="e invite ${{ palmares: "theatre", bazar: "bazar" }[id] ?? ""}" style="--f:${f};--c:${c};--t:${t};--d:${d};--o:${o};--ot:${ot};--a:#c62a1b;--ab:#8f1d10;--at:#fff;--police:Bungee;--image:url(img/${id === "palmares" ? "scene-debout" : "affiche-contrat"}.webp);--image-large:url(img/scene-large.webp)">
    ${id === "contrat" || id === "palmares" ? `<div class="decor"></div>` : ""}
    <div class="heros">${heros}</div>
    <div class="panneau"><div class="grand-titre">${v.titre}</div><p>${id === "contrat" && ouvert ? "Crée ton compte pour recevoir la tienne." : v.texte}</p>
      ${id === "profil" ? `<div class="tetes" role="group" aria-label="Figurines">${["nain", "gobelin", "chat", "parrain", "randonneur", "coureur"].map((h) => `<button data-figurine="${h}" aria-pressed="${h === figurine}" aria-label="${h}"><img src="img/tete-${h}.webp" alt=""></button>`).join("")}</div>` : ""}
      <div class="compte"><button class="btn action">${id === "profil" ? "Garder celle-ci" : "Créer mon compte"}</button><button class="btn">J'ai déjà un compte</button></div>
    </div></div>`;
}
