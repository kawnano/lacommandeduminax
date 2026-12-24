// La maquette : la vraie page Jeux (capturée sur le site), avec les rangements par-dessus.
{
  const RANGEMENTS = [
    ["tous", "Tous"],
    ["favoris", "Favoris"],
    ["recents", "Récents"],
    ["plusieurs", "À plusieurs"],
    ["action", "Action"],
    ["quiz", "Quiz"],
    ["ambiance", "Ambiance"],
    ["tranquille", "Tranquille"],
  ];
  // Chaque jeu est dans une seule famille ; « À plusieurs » les traverse.
  const FAMILLES = {
    action: ["course", "lucarne", "poids", "neuf"],
    quiz: ["plus", "etage", "nain"],
    ambiance: ["contrat", "bal", "balance", "file"],
    tranquille: ["tour", "tierlist"],
    plusieurs: ["contrat", "lucarne", "poids", "bal", "balance", "etage", "file", "nain"],
  };
  const MIN = 60_000, H = 60 * MIN, J = 24 * H;
  const CLE = "maquette-jeux-ranges";
  const maintenant = Date.now();
  let etat = { favoris: ["lucarne", "bal", "neuf"], recents: { course: maintenant - 40 * MIN, poids: maintenant - 26 * H, plus: maintenant - 30 * H, nain: maintenant - 3 * J, etage: maintenant - 5 * J } };
  try {
    etat = JSON.parse(localStorage.getItem(CLE)) ?? etat;
  } catch {}
  const garder = () => {
    try {
      localStorage.setItem(CLE, JSON.stringify(etat));
    } catch {}
  };

  const grille = document.querySelector(".grille-jeux");
  const calme = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const places = new Map([...grille.children].map((li) => [li.querySelector(".carte-jeu").dataset.jeu, li]));
  const ordre = [...places.keys()];
  let choix = "tous";

  const quand = (t) => {
    const d = Date.now() - t;
    if (d < 2 * MIN) return "À l'instant";
    if (d < H) return `Il y a ${Math.round(d / MIN)} min`;
    if (d < 20 * H) return `Il y a ${Math.round(d / H)} h`;
    return d < 2 * J ? "Hier" : `Il y a ${Math.round(d / J)} jours`;
  };

  const barre = document.createElement("div");
  barre.className = "rangements";
  barre.setAttribute("role", "group");
  barre.setAttribute("aria-label", "Ranger les jeux");
  barre.innerHTML = RANGEMENTS.map(([id, nom]) => `<button type="button" class="rangement" data-id="${id}" aria-pressed="${id === choix}"><img class="jouet" src="rangements/${id}.webp" alt="" width="160" height="160" draggable="false"><span>${nom}</span></button>`).join("");
  document.querySelector(".jeux-barre").after(barre);

  const vide = document.createElement("li");
  vide.className = "place-vide";

  for (const [id, li] of places) {
    const nom = li.querySelector(".carte-jeu-nom");
    const direct = li.querySelector(".cj-haut .cj-direct");
    if (direct) nom.before(direct);
    const q = document.createElement("span");
    q.className = "cj-quand";
    nom.after(q);
    const b = document.createElement("button");
    b.type = "button";
    b.className = "cj-etoile";
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.200l2.700 5.600 6.100.8-4.500 4.200 1.100 6.100L12 17l-5.400 2.900 1.100-6.100-4.500-4.200 6.100-.8Z"/></svg><img src="rangements/favoris.webp" alt="" draggable="false">`;
    b.onclick = () => {
      etat.favoris = etat.favoris.includes(id) ? etat.favoris.filter((x) => x !== id) : [...etat.favoris, id];
      garder();
      marquer();
      // Dans Favoris, retirer une étoile laisse l'affiche en place : rien ne glisse sous le doigt.
    };
    li.append(b);
  }

  function marquer() {
    for (const [id, li] of places) {
      const oui = etat.favoris.includes(id);
      const b = li.querySelector(".cj-etoile");
      b.setAttribute("aria-pressed", oui);
      b.setAttribute("aria-label", `${li.querySelector(".carte-jeu-nom").textContent} en favori`);
      li.querySelector(".cj-quand").textContent = etat.recents[id] ? quand(etat.recents[id]) : "";
    }
  }

  function liste() {
    if (choix === "tous") return ordre;
    if (choix === "favoris") return ordre.filter((id) => etat.favoris.includes(id));
    if (choix === "recents") return Object.keys(etat.recents).sort((a, b) => etat.recents[b] - etat.recents[a]);
    return ordre.filter((id) => FAMILLES[choix].includes(id));
  }

  function ranger() {
    const avant = new Map([...places].filter(([, li]) => li.isConnected).map(([id, li]) => [id, li.getBoundingClientRect()]));
    const ids = liste();
    grille.dataset.rangement = choix;
    if (ids.length) grille.replaceChildren(...ids.map((id) => places.get(id)));
    else {
      vide.innerHTML = `<img class="jouet" src="rangements/${choix}.webp" alt="">Touche l'étoile d'un jeu`;
      grille.replaceChildren(vide);
    }
    if (calme) return;
    ids.forEach((id, i) => {
      const li = places.get(id), a = avant.get(id), b = li.getBoundingClientRect();
      const reglage = { duration: 320, easing: "cubic-bezier(.2,.8,.2,1)" };
      if (a && (a.x !== b.x || a.y !== b.y)) li.animate([{ translate: `${a.x - b.x}px ${a.y - b.y}px` }, { translate: "0 0" }], reglage);
      else if (!a) li.animate([{ opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1 }], { ...reglage, delay: Math.min(i, 8) * 18, fill: "backwards" });
    });
  }

  barre.onclick = (e) => {
    const b = e.target.closest(".rangement");
    if (!b) return;
    // Retoucher un rangement choisi revient à tous les jeux.
    choix = b.dataset.id === choix ? "tous" : b.dataset.id;
    for (const x of barre.children) x.setAttribute("aria-pressed", x.dataset.id === choix);
    const cible = barre.querySelector("[aria-pressed=true]");
    barre.scrollTo({ left: cible.offsetLeft - barre.offsetLeft - (barre.clientWidth - cible.offsetWidth) / 2, behavior: calme ? "auto" : "smooth" });
    marquer();
    ranger();
  };

  // Les liens ne mènent nulle part ici ; toucher une affiche la fait passer en tête des récents.
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a");
    if (!a) return;
    e.preventDefault();
    const id = a.closest(".grille-jeux")?.contains(a) && a.dataset.jeu;
    if (!id) return;
    etat.recents[id] = Date.now();
    garder();
    marquer();
  });
  document.addEventListener("submit", (e) => e.preventDefault());

  const logo = document.querySelector(".logo-bande");
  if (logo) logo.innerHTML = '<img class="fixe" src="rangements/logo.webp" alt="">';

  marquer();
  ranger();
}
