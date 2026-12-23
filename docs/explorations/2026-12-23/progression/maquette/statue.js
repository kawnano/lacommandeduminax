/** La statue : le groupe dore quelqu'un, des pieds à la tête. L'or vient des parties ; qui veut en ajoute. */
import { $, $$, calme, confettis, etat, garder, minax, mot, nombre, ouvrir, pieces, tete } from "./commun.js";
import { de, FIGURINES, STATUES } from "./donnees.js";

const VUES = 24;
/** Du bas du socle au sommet du crâne, en part de la hauteur de l'image : l'or monte entre les deux. */
const BAS = 0.973;
const HAUT = { nain: 0.275, gobelin: 0.143, chat: 0.104, parrain: 0.205, randonneur: 0.166, coureur: 0.127, gorille: 0.196, ours: 0.132, durag: 0.178 };

export function vueStatue(ou) {
  let angle = 0, tenu = null, elan = 0, image = 0, niveau = etat.statue.or / etat.statue.cout;
  const s = () => etat.statue;
  ou.innerHTML = `
  <section class="st">
    <div class="st-scene"><i class="st-faisceau"></i><div class="st-statue" role="img" tabindex="0"><i class="st-vue platre"></i><i class="st-vue or"></i><i class="st-ligne"></i><p class="st-plaque"></p></div><small class="st-geste">Fais-la tourner</small></div>
    <div class="st-cote"></div>
  </section>
  <section class="pl"><h2>La place</h2><div class="pl-rang"></div></section>`;
  const statue = $(".st-statue", ou);

  const habiller = () => {
    const f = s().qui;
    statue.setAttribute("aria-label", `La statue ${de(f)}`);
    for (const [c, n] of [["platre", "platre"], ["or", "or"]]) {
      const v = $(`.${c}`, ou);
      v.style.backgroundImage = `url(images/statues/${f}-${n}-face.webp)`;
      v.dataset.face = "";
      // La planche des 24 vues est plus lourde : la face d'abord, elle ensuite.
      const p = new Image();
      p.onload = () => {
        if (s().qui !== f) return;
        delete v.dataset.face;
        v.style.backgroundImage = `url(${p.src})`;
      };
      p.src = `images/statues/${f}-${n}.webp`;
    }
    $(".st-plaque", ou).innerHTML = `<b>${FIGURINES[f]}</b><span>${STATUES[f]}</span>`;
  };
  const tourner = () => {
    const v = ((Math.round(angle / 15) % VUES) + VUES) % VUES;
    for (const x of $$(".st-vue", ou)) {
      x.style.setProperty("--x", v % 6);
      x.style.setProperty("--y", Math.floor(v / 6));
    }
  };
  const dorer = () => {
    const h = HAUT[s().qui];
    const y = BAS - (BAS - h) * niveau;
    statue.style.setProperty("--or", `${(niveau >= 0.999 ? 0 : y) * 100}%`);
    statue.toggleAttribute("data-plein", niveau >= 0.999);
  };
  const animer = () => {
    const but = s().or / s().cout;
    let encore = false;
    if (Math.abs(but - niveau) > 0.0005) {
      niveau += calme() ? but - niveau : (but - niveau) * 0.045;
      dorer();
      encore = true;
    } else if (niveau !== but) {
      niveau = but;
      dorer();
    }
    if (!tenu && Math.abs(elan) > 0.05) {
      angle += elan;
      elan *= 0.95;
      tourner();
      encore = true;
    }
    image = encore ? requestAnimationFrame(animer) : 0;
  };
  const relancer = () => (image ||= requestAnimationFrame(animer));

  const cote = () => {
    const f = s().qui, fini = s().or >= s().cout;
    const dons = Object.entries(s().donateurs).sort((a, b) => b[1] - a[1]);
    $(".st-cote", ou).innerHTML = `
      <h1>À la gloire ${de(f)}</h1>
      <p class="st-jauge"><b>${nombre(s().or)}</b> / ${nombre(s().cout)} d'or</p>
      <div class="st-barre"><i style="width:${(s().or / s().cout) * 100}%"></i></div>
      ${fini
        ? `<p class="st-quoi">Elle est finie. Elle rejoint la place, pour toujours.</p><div class="gc-actions"><button class="bouton" data-fait="suivante">Choisir la prochaine</button></div>`
        : `<p class="st-quoi">Chaque partie jouée verse un peu d'or. Pas de date limite. Tu peux en ajouter.</p>
      <div class="st-dons">${[10, 50, 100].map((n) => `<button data-don="${n}"${etat.minax < n ? " disabled" : ""}><i class="piece">M</i>${n}</button>`).join("")}</div>
      <p class="st-poche">Il te reste ${minax(etat.minax)}</p>`}
      <div class="st-donateurs">${dons.map(([q, n]) => `<span>${tete(q)}<b>${n}</b></span>`).join("")}</div>`;
  };
  const place = () => {
    $(".pl-rang", ou).innerHTML = etat.place.map((f) => `<figure><img src="images/statues/${f}-or-face.webp" alt="Statue ${de(f)}" loading="lazy"><figcaption><b>${FIGURINES[f]}</b>${STATUES[f]}</figcaption></figure>`).join("") + `<figure class="vide"><span></span><figcaption>La prochaine</figcaption></figure>`;
  };

  const donner = (n, bouton) => {
    n = Math.min(n, etat.minax, s().cout - s().or);
    if (n <= 0) return;
    etat.minax -= n;
    s().or += n;
    s().donateurs[etat.moi] = (s().donateurs[etat.moi] ?? 0) + n;
    garder();
    pieces(bouton, statue, Math.min(14, 3 + n / 10));
    setTimeout(relancer, calme() ? 0 : 500);
    if (s().or >= s().cout) {
      setTimeout(() => (confettis($(".st-scene", ou), 60), (elan = 14), relancer(), cote()), calme() ? 0 : 1900);
      return void $$("[data-don]", ou).forEach((b) => (b.disabled = true));
    }
    cote();
  };
  const voter = () => {
    const cand = Object.keys(STATUES).filter((f) => f !== etat.moi && !etat.place.includes(f) && f !== s().qui).slice(0, 3);
    const libres = cand.length ? cand : Object.keys(STATUES).filter((f) => f !== etat.moi && f !== s().qui).slice(0, 3);
    ouvrir(`<div class="vote"><h2>Qui mérite une statue ?</h2><p>Une voix chacun, jamais pour soi.</p><div>${libres.map((f) => `<button data-vote="${f}"><img src="images/statues/${f}-platre-face.webp" alt=""><b>${FIGURINES[f]}</b><small>${STATUES[f]}</small></button>`).join("")}</div></div>`, (f) =>
      f.querySelectorAll("[data-vote]").forEach((b) => (b.onclick = () => {
        etat.place.push(s().qui);
        if (etat.place.length > 6) etat.place.shift();
        etat.statue = { qui: b.dataset.vote, or: 0, cout: 1800, donateurs: {} };
        etat.minax += 200;
        garder();
        f.close();
        vueStatue(ou);
        mot(`La statue ${de(b.dataset.vote)} commence`);
      })),
    );
  };

  statue.onpointerdown = (e) => {
    tenu = { x: e.clientX, a: angle };
    elan = 0;
    statue.setPointerCapture(e.pointerId);
    $(".st-geste", ou).dataset.vu = "";
  };
  statue.onpointermove = (e) => {
    if (!tenu) return;
    const a = tenu.a + (e.clientX - tenu.x) * 0.7;
    elan = (a - angle) * 0.6;
    angle = a;
    tourner();
  };
  statue.onpointerup = statue.onpointercancel = () => ((tenu = null), relancer());
  statue.onkeydown = (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") ((angle += e.key === "ArrowLeft" ? -15 : 15), tourner(), e.preventDefault());
  };
  ou.onclick = (e) => {
    const b = e.target.closest("button");
    if (b?.dataset.don) donner(Number(b.dataset.don), b);
    if (b?.dataset.fait === "suivante") voter();
  };
  habiller();
  tourner();
  dorer();
  cote();
  place();
  return () => cancelAnimationFrame(image);
}
