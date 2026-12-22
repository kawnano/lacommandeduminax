/* Pose l'habillage sur une page du site (maquette). En vrai : quelques lignes dans Affiche.tsx, Animateur.tsx, Nommes.tsx, FinNominations.tsx et la page The Jungles. */
window.habiller = function (img, site) {
  document.body.classList.add("grand-soir");
  const NOMS = ["annee", "musique", "series", "anime", "cinema", "jeux", "culture", "top", "demain"];
  const h = (t, c, a) => { const e = document.createElement(t); if (c) e.className = c; Object.assign(e, a || {}); return e; };
  const THEMES = ["Ton année", "Musique", "Séries", "Anime & manga", "Cinéma", "Jeux vidéo", "Culture & internet", "Top 2026", "2027"];
  const FIGURINES = ["nain", "gobelin", "chat", "parrain", "randonneur", "coureur", "gorille", "ours", "durag"];
  const TETES = { nain: 0.423, gobelin: 0.152, chat: 0.077, parrain: 0.232, randonneur: 0.173, coureur: 0.114, gorille: 0.216, ours: 0.111, durag: 0.193 };
  for (const t of document.querySelectorAll(".titre-question")) {
    // Bungee, tel qu'il est coupé pour le site, n'a pas le Œ (à ajouter au moment de construire).
    if (t.textContent.includes("Œ")) { t.setAttribute("aria-label", t.textContent); t.textContent = t.textContent.replace("Œ", "OE"); }
    t.classList.toggle("long", t.textContent.length > 26);
  }
  const ici = document.querySelector(".piste button.theme-ic.ici");
  if (ici) {
    const nom = ici.getAttribute("aria-label").split(" :")[0];
    let r = THEMES.indexOf(nom);
    if (r < 0) r = [...document.querySelectorAll(".piste button.theme-ic")].indexOf(ici) % 9;
    document.body.dataset.decor = r;
    // Les nommés : la même figurine et le même décor que pour les questions du thème.
    const h2 = document.querySelector("#nommes-theme");
    if (h2 && !document.querySelector(".animateur")) {
      const f = FIGURINES[r], q = document.querySelector(".questionnaire"), nav = q.querySelector(".bas-questions");
      const anime = (v, t) => { const a = h("div", `animateur animateur-${v}`); a.style.setProperty("--tete", TETES[f]); a.append(h("p", "animateur-bulle", { textContent: "Et les nommés sont…" }), h("img", "", { src: site(`bande/animateur/${f}-${t}.webp`), alt: "" })); return a; };
      q.classList.add("gs-nommes");
      q.firstElementChild.classList.add("avancement");
      h2.parentElement.classList.add("question-corps");
      const t = h("div", "tete-question");
      h2.replaceWith(t);
      t.append(h2, anime("titre", "s"));
      const c = h("aside", "ta-commande");
      nav.classList.remove("mt-auto");
      c.append(anime("scene", "l"), nav);
      q.append(c);
    }
    for (const a of document.querySelectorAll(".animateur")) if (!a.querySelector(".decor")) a.append(h("img", "decor", { src: img(`${r}-${NOMS[r]}`), alt: "" }));
  }
  for (const f of document.querySelectorAll(".fin-cartes")) if (!f.classList.contains("gs-fin")) {
    f.classList.add("gs-fin");
    const s = h("div", "gs-fin-scene");
    s.append(h("img", "", { src: img("af-couche"), alt: "" }), h("img", "enseigne", { src: img("titre"), alt: "" }));
    f.prepend(s);
  }
  for (const a of document.querySelectorAll(".affiche")) {
    if (a.classList.contains("gs-affiche")) continue;
    a.classList.add("gs-affiche");
    const s = h("div", "gs-scene");
    s.append(h("img", "debout", { src: img("af-debout"), alt: "" }), h("img", "couche", { src: img("af-couche"), alt: "" }));
    a.prepend(s);
    const n = a.querySelector(".affiche-nom");
    n.setAttribute("aria-label", n.textContent);
    n.textContent = "";
    n.append(h("img", "enseigne", { src: img("titre"), alt: "" }), h("span", "gs-ii", { textContent: "II" }));
    a.querySelector(".perso")?.remove();
    a.parentElement.querySelector(".edition-roi")?.remove();
  }
  for (const c of document.querySelectorAll(".carte-edition")) if (!c.classList.contains("gs-finie")) { c.classList.add("gs-finie"); c.prepend(h("img", "gs-fond", { src: img("passee"), alt: "" })); }
};
