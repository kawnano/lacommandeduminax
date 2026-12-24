/** La grande commande : une caisse par semaine, remplie à plusieurs. Et les tickets qui attendent quand on n'est pas là. */
import { $, $$, calme, confettis, etat, garder, ICONES, mot, nombre, pieces, site, tete } from "./commun.js";
import { FIGURINES, JEUX } from "./donnees.js";
import { hasard } from "./moteur.js";

const BUT = 36;
const PALIERS = [10, 10, 15];
const PLAFOND = 10;
const JOURS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
const alea = hasard(Date.now() % 1e9);
const unDe = (l) => l[Math.floor(alea() * l.length)];
const autres = () => Object.keys(FIGURINES).filter((f) => f !== etat.moi);
const neuve = () => ({ jour: 0, objets: [] });
/** Combien chacun vient, dans la maquette : certains presque jamais, et ce n'est pas grave. */
const VENUE = { gobelin: 0.9, chat: 0.6, gorille: 0.5, coureur: 0.7, nain: 0.8, parrain: 0.35, randonneur: 0.3, durag: 0.15, ours: 0.6 };

function journee(c) {
  for (const f of autres()) if (alea() < VENUE[f]) for (let n = 1 + Math.floor(alea() * 2); n > 0; n--) if (c.objets.filter((o) => o.qui === f).length < PLAFOND) c.objets.push({ qui: f, jeu: unDe(JEUX).id });
}

/** La place du n-ième objet dans la caisse : des rangées qui montent, un peu en désordre. */
function place(n) {
  const h = hasard(n * 97 + 5);
  const rang = Math.floor(n / 6), col = n % 6;
  const large = Math.min(1, 0.92 + rang * 0.005);
  return { x: 50 + (((col + (rang % 2 ? 0.5 : 0)) / 5.5 - 0.5) * 68 + (h() - 0.5) * 5) * large, y: 41 - rang * 6.2 + (h() - 0.5) * 4 + Math.abs(col - 2.5) * rang * 0.55, r: (h() - 0.5) * 50 };
}

export function vueCaisse(ou) {
  if (!etat.caisse) {
    etat.caisse = neuve();
    for (; etat.caisse.jour < 3; etat.caisse.jour++) journee(etat.caisse);
    garder();
  }
  ou.innerHTML = `
  <section class="gc">
    <div class="gc-scene"><div class="caisse"><img src="images/objets/caisse-dos.webp" alt=""><div class="caisse-objets"></div><img class="caisse-face" src="images/objets/caisse-face.webp" alt="La caisse de la semaine"></div><div class="gc-lueur"></div></div>
    <div class="gc-cote">
      <h1>La grande commande</h1>
      <p class="gc-quoi">Chaque partie jouée met un objet dans la caisse. On l'ouvre dimanche, tous ensemble.</p>
      <div class="gc-jours"></div>
      <div class="gc-jauge"></div>
      <div class="gc-tetes"></div>
      <div class="gc-actions"></div>
    </div>
  </section>
  <section class="tk">
    <div class="tk-texte"><h2>Les tickets t'attendent</h2><p>Pas venu depuis <b id="tk-n"></b> ? Les commandes du jour restent sur le pique, trois au plus. Une partie peut en cocher plusieurs d'un coup.</p>
      <input type="range" id="tk-jours" min="0" max="14" value="4" aria-label="Jours d'absence"><p class="tk-gain" role="status"></p></div>
    <div class="tk-pique"></div>
  </section>`;
  let ouverte = false;

  const montrer = (tombe = 0) => {
    const c = etat.caisse, n = c.objets.length;
    const visibles = c.objets.slice(-54);
    const debut = n - visibles.length;
    $(".caisse-objets", ou).innerHTML = visibles.map((o, i) => {
      const p = place((debut + i) % 60);
      return `<img src="images/objets/${o.jeu}.webp" alt="" style="left:${p.x}%;top:${p.y}%;--r:${p.r}deg;${i >= visibles.length - tombe ? `animation-delay:${(i - visibles.length + tombe) * 70}ms` : "animation:none"}">`;
    }).join("");
    const dimanche = c.jour === 6;
    $(".gc-jours", ou).innerHTML = JOURS.map((j, i) => `<span data-etat="${i < c.jour ? "passe" : i === c.jour ? "ici" : ""}">${j[0]}</span>`).join("") + `<b>${dimanche ? "C'est ce soir" : 6 - c.jour === 1 ? "On ouvre demain" : `On ouvre dans ${6 - c.jour} jours`}</b>`;
    const palier = Math.min(3, Math.floor((n / BUT) * 3));
    $(".gc-jauge", ou).innerHTML = `<div class="jauge-or"><i style="width:${Math.min(100, (n / BUT) * 100)}%"></i>${PALIERS.map((g, i) => `<span data-ok="${palier > i}" style="left:${((i + 1) / 3) * 100}%"><i class="piece">M</i>+${g}</span>`).join("")}</div>`;
    const parQui = {};
    for (const o of c.objets) parQui[o.qui] = (parQui[o.qui] ?? 0) + 1;
    $(".gc-tetes", ou).innerHTML = Object.entries(parQui).sort((a, b) => b[1] - a[1]).map(([f, k]) => `<span class="${f === etat.moi ? "moi" : ""}" title="${FIGURINES[f]}">${tete(f)}<b>${k}</b></span>`).join("");
    const mienne = parQui[etat.moi] ?? 0;
    $(".gc-actions", ou).innerHTML = dimanche
      ? `<button class="bouton" data-fait="ouvrir">Ouvrir la caisse</button>`
      : `<button class="bouton" data-fait="jouer"${mienne >= PLAFOND ? " disabled" : ""}>${mienne >= PLAFOND ? "Ta part est faite" : "Jouer une partie"}</button><button class="bouton second" data-fait="demain">Jour suivant</button>`;
    garder();
  };

  const jouer = () => {
    const j = unDe(JEUX);
    etat.caisse.objets.push({ qui: etat.moi, jeu: j.id });
    montrer(1);
    mot(`${j.nom} : un objet de plus`);
  };
  const demain = () => {
    const avant = etat.caisse.objets.length;
    etat.caisse.jour++;
    journee(etat.caisse);
    montrer(etat.caisse.objets.length - avant);
  };
  const ouvrirCaisse = () => {
    if (ouverte) return;
    ouverte = true;
    if ($(".caisse", ou).getBoundingClientRect().top < 0) scrollTo({ top: 0, behavior: calme() ? "auto" : "smooth" });
    const c = etat.caisse, n = c.objets.length;
    const palier = Math.min(3, Math.floor((n / BUT) * 3));
    const gain = PALIERS.slice(0, palier).reduce((a, b) => a + b, 0), or = n * 5;
    const presents = [...new Set(c.objets.map((o) => o.qui))], venus = presents.length;
    const jaiJoue = c.objets.some((o) => o.qui === etat.moi);
    const scene = $(".gc-scene", ou);
    scene.dataset.ouvre = "";
    setTimeout(() => {
      confettis(scene, 50);
      $$(".caisse-objets img", ou).forEach((i, k) => i.animate?.([{}, { transform: `translate(-50%,-50%) translate(${(k % 9) * 30 - 120}px,-${260 + (k % 5) * 50}px) rotate(${k * 47}deg) scale(.5)`, opacity: 0 }], { duration: calme() ? 1 : 1500, delay: calme() ? 0 : (k % 12) * 45, easing: "cubic-bezier(.2,.7,.4,1)", fill: "forwards" }));
      // Et voilà ceux qui l'ont remplie, debout dans la caisse vide : les uns derrière, les autres devant.
      const arriere = Math.floor(venus / 2);
      $(".caisse-objets", ou).insertAdjacentHTML("beforeend", presents.map((f, i) => {
        const fond = i < arriere, rang = fond ? arriere : venus - arriere, k = fond ? i : i - arriere;
        return `<img class="venu" src="site/portraits/${f}-256.webp" alt="${FIGURINES[f]}" style="left:${50 + (k - (rang - 1) / 2) * 15.5}%;top:${fond ? 24 : 34}%;--r:${k % 2 ? 4 : -4}deg;animation-delay:${500 + i * 90}ms">`;
      }).join(""));
      if (jaiJoue) etat.minax += gain;
      // L'or de la semaine part dans la statue, ouverte ou non.
      etat.statue.or = Math.min(etat.statue.cout, etat.statue.or + or);
      $(".gc-cote", ou).innerHTML = `<h1>${palier === 3 ? "Caisse pleine !" : palier ? "Belle caisse" : "Une petite semaine"}</h1>
        <div class="gc-gain"><p><b>${jaiJoue ? `+${gain}` : gain}</b><i class="piece">M</i></p><span>${jaiJoue ? `pour toi, et pour les ${venus - 1} autres` : "pour chacun de ceux qui ont joué. La prochaine fois, une seule partie suffit"}</span></div>
        <div class="gc-gain"><p><b>+${nombre(or)}</b> d'or</p><span>versés dans la statue du groupe</span></div>
        <div class="gc-actions"><a class="bouton" href="#statue">Voir la statue</a><button class="bouton second" data-fait="suite">Semaine suivante</button></div>`;
      etat.caisse = neuve();
      garder();
      if (jaiJoue) pieces($(".caisse", ou), $(".gc-gain", ou), 10);
    }, calme() ? 0 : 620);
  };

  // ——— Les tickets ———
  const MAX = 3;
  const DATE = Date.UTC(2027, 1, 18);
  let faits = new Set(), poses = -1;
  const tickets = () => {
    const n = Number($("#tk-jours", ou).value);
    $("#tk-n", ou).textContent = n === 0 ? "hier" : n === 1 ? "un jour" : `${n} jours`;
    $("#tk-jours", ou).style.setProperty("--part", `${(n / 14) * 100}%`);
    const gardes = Math.min(MAX, n);
    const liste = Array.from({ length: gardes + 1 }, (_, i) => {
      const d = new Date(DATE - i * 86_400_000).toISOString().slice(0, 10);
      return { d, nom: i === 0 ? "Aujourd'hui" : JOURS[(new Date(`${d}T12:00Z`).getUTCDay() + 6) % 7], defis: site.defisDuJour(d) };
    });
    const total = liste.flatMap((t) => t.defis).reduce((s, x) => s + (faits.has(x.id) ? x.xp : 0), 0);
    const complets = liste.filter((t) => t.defis.every((x) => faits.has(x.id))).length;
    $(".tk-gain", ou).innerHTML = total ? `<b>+${total} XP</b>${complets ? ` et <b>${complets} ticket${complets > 1 ? "s" : ""} complet${complets > 1 ? "s" : ""}</b>` : ""}` : "Touche un défi pour le faire.";
    if (poses === gardes) {
      // Mêmes tickets : on coche sur place, sans les reposer (ni perdre le bouton choisi au clavier).
      $$(".ticket", ou).forEach((t, i) => (t.dataset.complet = liste[i].defis.every((x) => faits.has(x.id))));
      const defis = liste.flatMap((t) => t.defis);
      for (const b of $$("[data-defi]", ou)) {
        const fait = faits.has(b.dataset.defi);
        if (String(fait) === b.getAttribute("aria-pressed")) continue;
        b.setAttribute("aria-pressed", fait);
        $("i", b).innerHTML = fait ? ICONES.fait : `+${defis.find((x) => x.id === b.dataset.defi).xp}`;
      }
      return;
    }
    poses = gardes;
    $(".tk-pique", ou).innerHTML = `<i class="tige"></i>${liste.map((t, i) => `<div class="ticket" style="--i:${i};--r:${[-2, 3, -4, 2][i]}deg" data-complet="${t.defis.every((x) => faits.has(x.id))}"><header><b>${t.nom}</b><span class="tampon">Fait</span></header>${t.defis.map((x) => `<button data-defi="${x.id}" aria-pressed="${faits.has(x.id)}"><img src="images/objets/${x.jeu ?? "poids"}.webp" alt=""><span>${x.nom}</span><i>${faits.has(x.id) ? ICONES.fait : `+${x.xp}`}</i></button>`).join("")}</div>`).join("")}`;
  };
  $("#tk-jours", ou).oninput = () => ((faits = new Set()), tickets());

  ou.onclick = (e) => {
    const b = e.target.closest("[data-fait]")?.dataset.fait;
    if (b === "jouer") jouer();
    if (b === "demain") demain();
    if (b === "ouvrir") ouvrirCaisse();
    if (b === "suite") vueCaisse(ou);
    const d = e.target.closest("[data-defi]")?.dataset.defi;
    if (d) (faits.has(d) ? faits.delete(d) : faits.add(d), tickets());
  };
  montrer(etat.caisse.objets.length);
  tickets();
}
