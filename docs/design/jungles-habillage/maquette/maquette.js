/* La maquette : les vrais écrans du site, copiés, avec l'habillage par-dessus. Rien n'est enregistré. */
(() => {
  const { coque, pages, ordre, images } = window.ECRANS;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
  Object.assign(document.documentElement.dataset, coque.html, { theme: "clair" });
  document.documentElement.className = coque.htmlClasse;
  document.body.className = coque.corps;
  const pleine = (h) => h.replace(/§(\d+)§/g, (_, i) => "data:image/svg+xml;charset=utf-8," + images[i]);
  document.body.innerHTML = coque.neige + coque.haut + '<main></main>' + coque.saison;
  const main = $("main");
  // Le logo tourne en 3D sur le vrai site ; ici, une tête fixe.
  $(".haut .logo-bande")?.replaceChildren(Object.assign(new Image(), { src: "site/bande/tetes/gobelin.webp", alt: "" }));
  const etat = {}; // les choix faits dans la maquette, par question
  const REACTIONS = ["Logique.", "Validé.", "Respect.", "Bien vu.", "Ça se défend.", "Osé."];
  let ici = null, minuteur = 0, sens = "avant";

  const theme = (q) => { const d = document.createElement("div"); d.innerHTML = pages["q:" + q].html; return $$(".piste li", d).findIndex((l) => $(".ici", l)); };
  const themes = Object.fromEntries(ordre.map((q) => [q, theme(q)]));
  const faites = (q) => (etat[q] ? etat[q].length > 0 : !/bouton second">\s*(Passer|Terminer)/.test(pages["q:" + q].html));

  function montrer(cle) {
    const p = pages[cle];
    if (!p) return;
    ici = cle;
    clearTimeout(minuteur);
    main.className = p.classe;
    main.innerHTML = pleine(p.html);
    window.habiller((n) => `images/${n}.webp`, (n) => `site/${n}`);
    document.body.classList.toggle("gs-nuit", cle === "fin");
    document.body.classList.toggle("gs-questions", /^[qn]:/.test(cle));
    for (const a of $$(".haut a")) {
      const actif = a.getAttribute("href") === (cle === "accueil" ? "/" : "/jungles");
      if (["/", "/jungles", "/jeux", "/bazar"].includes(a.getAttribute("href")) && a.closest("nav")) actif ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
    }
    window.scrollTo(0, 0);
    if (cle.startsWith("q:")) question(cle.slice(2));
    if (cle === "accueil") parler();
  }
  // L'adresse n'a que des lettres et des tirets : #q-m-album, #n-2, #jungles.
  const lien = (cle) => cle.replace(":", "-"), lue = () => location.hash.slice(1).replace(/^([qn])-/, "$1:");
  const aller = (cle, s = "avant") => { sens = s; if (location.hash !== "#" + lien(cle)) location.hash = lien(cle); else montrer(cle); };
  addEventListener("hashchange", () => montrer(pages[lue()] ? lue() : "accueil"));

  function question(q) {
    const corps = $(".question-corps");
    corps.classList.remove("avant", "arriere");
    corps.classList.add(sens);
    // L'avancement suit les choix faits dans la maquette.
    const duTheme = ordre.filter((x) => themes[x] === themes[q]);
    $$(".segments button").forEach((b, i) => b.classList.toggle("faite", faites(duTheme[i])));
    $$(".piste button").forEach((b, i) => { const l = ordre.filter((x) => themes[x] === i); b.classList.toggle("fini", l.length > 0 && l.every(faites)); });
    const mur = $$(".mur .tuile, .bande .membre", corps);
    if (!mur.length || !$(".places")) { simples(q); return; }
    const max = $$(".places .place").length, modele = $(".place.pleine")?.cloneNode(true);
    const numerote = max > 1;
    if (!etat[q]) etat[q] = $$(".places .place.pleine button").map((b) => b.getAttribute("aria-label").replace("Retirer ", ""));
    const nom = (t) => ($("b:not(.tuile-coche b)", t) || t).textContent.trim();
    const plus = $(".tuile[aria-pressed=false] .tuile-coche, .membre[aria-pressed=false] .tuile-coche")?.innerHTML || "+";
    const coche = '<svg class="ic" viewBox="0 0 24 24"><path d="m5 12.500 4.500 4.500L19 7.500"/></svg>';
    function peindre(arrive) {
      const choix = etat[q];
      for (const t of mur) {
        const k = choix.indexOf(nom(t)), c = $(".tuile-coche", t);
        t.setAttribute("aria-pressed", String(k >= 0));
        t.toggleAttribute("aria-disabled", false);
        if (c) c.innerHTML = k < 0 ? plus : numerote ? `<b>${k + 1}</b>` : coche;
      }
      const ul = $(".places");
      ul.innerHTML = "";
      for (let i = 0; i < max; i++) {
        const li = document.createElement("li"), n = choix[i];
        li.className = "place " + (n ? "pleine" : "vide") + (n && n === arrive ? " arrive" : "");
        if (n) {
          const t = mur.find((x) => nom(x) === n), v = t && ($(".visuel", t) || $("img", t));
          const b = document.createElement("button");
          b.type = "button"; b.setAttribute("aria-label", "Retirer " + n);
          if (v) { const w = v.cloneNode(true); w.classList.add("visuel"); w.removeAttribute("style"); b.append(w); } else b.innerHTML = `<span class="visuel sans-image">${n}</span>`;
          b.insertAdjacentHTML("beforeend", '<span class="retirer" aria-hidden="true"><svg class="ic" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></span>');
          b.onclick = () => { etat[q] = etat[q].filter((x) => x !== n); peindre(); dire("Tu changes d'avis ?"); };
          li.append(b);
        } else li.innerHTML = max > 1 ? `<span>${i + 1}</span>` : '<svg class="ic" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>';
        ul.append(li);
      }
      const suivant = $(".bas-questions .bouton"), dernier = ordre.at(-1) === q;
      suivant.className = choix.length ? "bouton" : "bouton second";
      suivant.textContent = dernier ? "Terminer" : choix.length ? "Suivant" : "Passer";
      $$(".segments button")[duTheme.indexOf(q)]?.classList.toggle("faite", choix.length > 0);
    }
    mur.forEach((t) => (t.onclick = (e) => {
      if (e.target.closest(".bouton-extrait")) return;
      const n = nom(t), l = etat[q];
      if (l.includes(n)) { etat[q] = l.filter((x) => x !== n); peindre(); dire("Tu changes d'avis ?"); return; }
      if (l.length >= max) { if (max > 1) { $(".service.plateau").classList.add("secoue"); setTimeout(() => $(".service.plateau")?.classList.remove("secoue"), 420); return; } l.length = 0; }
      l.push(n);
      voler(t);
      peindre(n);
      dire(`${n}. ${REACTIONS[(n.length + l.length) % REACTIONS.length]}`);
    }));
    peindre();
  }
  /** Les questions simples : une option, une note, un champ. */
  function simples(q) {
    const s = $(".bas-questions .bouton"), prete = () => { etat[q] = [1]; s.className = "bouton"; s.textContent = ordre.at(-1) === q ? "Terminer" : "Suivant"; };
    if (faites(q)) prete();
    for (const g of $$(".question-corps [role=radiogroup], .question-corps fieldset, .question-corps .pile")) for (const b of $$("[role=radio],button[aria-pressed]", g)) b.onclick = () => {
      $$("[role=radio],button[aria-pressed]", g).forEach((x) => x.setAttribute(x.hasAttribute("aria-checked") ? "aria-checked" : "aria-pressed", String(x === b)));
      prete(); dire(REACTIONS[b.textContent.length % REACTIONS.length]);
    };
    $$(".question-corps input,.question-corps textarea").forEach((c) => c.addEventListener("input", prete));
  }
  /** L'affiche s'envole du mur jusqu'à l'assiette. */
  function voler(t) {
    if (calme) return;
    const v = $(".visuel,img", t), a = v?.getBoundingClientRect();
    if (!a) return;
    requestAnimationFrame(() => {
      const z = $(".place.arrive")?.getBoundingClientRect();
      if (!z) return;
      const c = v.cloneNode(true);
      Object.assign(c.style, { position: "fixed", zIndex: 60, left: a.left + "px", top: a.top + "px", width: a.width + "px", height: a.height + "px", objectFit: "cover", borderRadius: "12px", transformOrigin: "0 0", pointerEvents: "none" });
      document.body.append(c);
      c.animate([{ transform: "none" }, { transform: `translate(${z.left - a.left}px,${z.top - a.top}px) scale(${z.width / a.width})` }], { duration: 380, easing: "cubic-bezier(.3,.7,.2,1)" }).onfinish = () => c.remove();
    });
  }
  function dire(texte) {
    for (const a of $$(".animateur")) {
      const b = $(".animateur-bulle", a), n = b.cloneNode(false);
      n.dataset.avant ??= b.dataset.avant || b.textContent;
      n.textContent = texte; n.classList.add("reagit"); b.replaceWith(n);
      const im = $("img:not(.decor)", a);
      if (!calme) im.animate([{ transform: "none" }, { transform: "translateY(-5%) rotate(-3deg)" }, { transform: "none" }, { transform: "translateY(-2%)" }, { transform: "none" }], { duration: 600, easing: "ease-out" });
    }
    clearTimeout(minuteur);
    minuteur = setTimeout(() => $$(".animateur-bulle").forEach((b) => { b.classList.remove("reagit"); b.textContent = b.dataset.avant; }), 2400);
  }
  /** Sur l'affiche, le gobelin et le chat lâchent leur phrase, comme aujourd'hui. */
  function parler() {
    const s = $(".gs-affiche .gs-scene");
    if (!s) return;
    const QUI = { chat: { t: "Habiboo", d: [.145, .565], c: [.165, .505] }, gobelin: { t: "Est-ce que t'as une tour ?", d: [.29, .53], c: [.31, .5] } };
    const etroit = () => innerWidth < 1100;
    let q = "gobelin";
    const dessiner = () => {
      $(".gs-bulle")?.remove();
      const b = document.createElement("p"), f = etroit() ? QUI[q].c : QUI[q].d, im = $(etroit() ? ".couche" : ".debout", s).getBoundingClientRect(), a = $(".gs-affiche").getBoundingClientRect();
      const r = etroit() ? 1 / .86 : 3 / 4, l = Math.max(im.width, im.height * r), h = l / r;
      b.className = "gs-bulle"; b.textContent = QUI[q].t;
      b.style.left = Math.max(innerWidth < 768 ? 58 : 80, im.left - a.left + im.width / 2 + (f[0] - .5) * l) + "px"; b.style.top = im.top - a.top + f[1] * h - 8 + "px";
      $(".gs-affiche").append(b);
      if (innerWidth < 768) setTimeout(() => b.remove(), 3200); // au téléphone, elle ne reste pas devant le titre
    };
    setTimeout(dessiner, 500);
    s.style.zIndex = 0; $$(".gs-affiche>:not(.gs-scene)").forEach((e) => (e.style.zIndex = 1));
    s.onclick = () => { q = q === "chat" ? "gobelin" : "chat"; dessiner(); };
  }

  function precedente() { const i = ordre.indexOf(ici.slice(2)); if (i > 0) aller("q:" + ordre[i - 1], "arriere"); }
  function suivante() {
    const i = ordre.indexOf(ici.slice(2)), cible = i + 1 < ordre.length ? "q:" + ordre[i + 1] : "fin", pl = $(".service.plateau");
    if (!pl || !$(".place.pleine") || calme) return aller(cible);
    pl.classList.add("ferme");
    setTimeout(() => aller(cible), 480);
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("button"), a = e.target.closest("a");
    if (a) {
      e.preventDefault();
      const h = a.getAttribute("href") || "";
      if (h === "/") aller("accueil");
      else if (h === "/jungles") aller("jungles");
      else if (h.includes("q=suite")) aller("q:" + (ordre.find((q) => themes[q] === 1) || ordre[0]));
      return;
    }
    if (!b || !ici) return;
    const li = b.closest(".piste li");
    if (li) {
      const i = [...li.parentElement.children].indexOf(li);
      if (ici.startsWith("n:")) return aller("n:" + i, i > +ici.slice(2) ? "avant" : "arriere");
      return aller("q:" + (ordre.find((q) => themes[q] === i && !faites(q)) || ordre.find((q) => themes[q] === i)), i >= themes[ici.slice(2)] ? "avant" : "arriere");
    }
    if (b.closest(".segments")) { const q = ici.slice(2), l = ordre.filter((x) => themes[x] === themes[q]), i = $$(".segments button").indexOf(b); return aller("q:" + l[i], i >= l.indexOf(q) ? "avant" : "arriere"); }
    if (b.closest(".bas-questions")) {
      if (ici.startsWith("n:")) { const n = +ici.slice(2) + (b.matches(".rond") ? -1 : 1); return pages["n:" + n] ? aller("n:" + n, b.matches(".rond") ? "arriere" : "avant") : aller("jungles"); }
      return b.matches(".rond") ? precedente() : suivante();
    }
  });
  addEventListener("submit", (e) => e.preventDefault());
  let d = null;
  addEventListener("touchstart", (e) => (d = e.target.closest("input,textarea") ? null : { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() }), { passive: true });
  addEventListener("touchend", (e) => {
    if (!d || !ici?.startsWith("q:")) return;
    const t = e.changedTouches[0], x = t.clientX - d.x;
    if (Math.abs(x) < 70 || Math.abs(x) < 2 * Math.abs(t.clientY - d.y) || Date.now() - d.t > 700) return;
    x < 0 ? suivante() : precedente();
  }, { passive: true });

  montrer(pages[lue()] ? lue() : "accueil");
  document.body.style.visibility = "visible";
})();
