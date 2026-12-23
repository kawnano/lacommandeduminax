/** Derrière le rideau de The Jungles : on le tire, et on tombe sur la répétition. Elle se passe mal. */
import { aCote, arc, borne, demander, doux, elastique, el, entre, glisse, grain, H, habiboo, hasard, L, mix, note, ordi, papiers, poussiere, secouer, son, sort, type Acteur, type Id, type Scene } from "./noyau";

export async function rideau(c: Scene) {
  // Le rideau tombe devant la page : deux pans, et la frise par-dessus.
  const scene = c.poser(el("coulisses"), c.fond);
  const [iw, ih] = [2200, 1300];
  const z = Math.max(L() / iw, H() / ih);
  scene.innerHTML = `<img src="images/coulisses.webp" alt="" style="width:${iw * z}px;height:${ih * z}px;left:${(L() - iw * z) / 2}px;top:${H() - ih * z}px">`;
  scene.style.visibility = "hidden";
  const voilure = c.poser(el("rideau", '<img class="pan" src="images/rideau-pan.webp" alt=""><div class="miroir"><img class="pan" src="images/rideau-pan.webp" alt=""></div><div class="frise"></div>'));
  const [gauche, droite] = voilure.querySelectorAll<HTMLElement>(".pan");
  let ouvert = 0;
  // En s'ouvrant, chaque pan se serre contre son bord.
  const ouvrir = (k: number) => {
    ouvert = k;
    gauche.style.transform = `scaleX(${1 - 0.8 * k})`;
    droite.style.transform = gauche.style.transform;
  };
  ouvrir(0);
  glisse(700, 160, 0.5, 0.08);
  await c.faire(620, (k) => (voilure.style.translate = `0 ${-104 * (1 - k)}%`), elastique);
  son("pose");
  scene.style.visibility = "";

  const t = borne(Math.min(L() * 0.17, H() * 0.115), 50, 122);
  const S = H() - 200 * z; // le milieu du plancher
  const poser = (id: Id, x: number, o: Partial<Acteur> = {}) => c.figurine(id, { taille: t * (id === "nain" ? 1 : 0.9), x, y: S, ...o });
  const [parrain, gobelin, gorille, chat, nain] = await Promise.all([
    poser("parrain", L() * (ordi() ? 0.74 : 0.76), { angle: -0.7, humeur: "blase", y: S + t * 0.5 }),
    poser("gobelin", -t * 2, { humeur: "fier" }),
    poser("gorille", -t * 2, { humeur: "effort" }),
    poser("chat", -t * 2),
    poser("nain", L() + t * 2, { humeur: "content" }),
  ]);
  c.ranger3D();
  // La toile des figurines passe derrière le rideau, comme la pièce.
  c.dessus.append(voilure);

  // On tire : le rideau suit le doigt. Lâché trop tôt, il se referme.
  const dedans = c.poser(el("bi-bulle", "C'est fermé.<i></i>"));
  Object.assign(dedans.style, { left: "50%", top: `${H() * 0.4}px`, translate: "-50% 0" });
  let x0: number | null = null;
  const tire = await c.geste<true>(6500, (ok) => {
    const lacher = () => {
      if (x0 === null) return;
      x0 = null;
      const k0 = ouvert;
      note(160, 0, 0.12, 0.12, { forme: "triangle", vers: 90 });
      aCote(c.faire(260, (k) => x0 === null && ouvrir(k0 * (1 - k)), sort));
    };
    c.ecouter(window, "pointerdown", (e) => (x0 = e.clientX));
    c.ecouter(window, "pointermove", (e) => {
      if (x0 === null) return;
      const k = borne((Math.abs(e.clientX - x0) / Math.min(L() * 0.55, 420)) * 0.5, 0, 0.5);
      ouvrir(k);
      if (Math.random() < 0.3) grain({ x: L() / 2 + hasard(-40, 40), y: hasard(40, H() * 0.7), vy: 40, r: hasard(2, 4), vie: 0.8, c: "#ffe9a0" });
      if (k > 0.22) ok(true);
    });
    c.ecouter(window, "pointerup", lacher);
    c.ecouter(window, "pointercancel", lacher);
  });
  dedans.remove();
  x0 = null;
  const k0 = ouvert;
  glisse(240, 720, tire ? 0.4 : 0.8, 0.07);
  await c.faire(tire ? 420 : 900, (k) => ouvrir(mix(k0, 1, k)), doux);

  const dire = async (a: Acteur, mot: string, ms: number) => {
    a.dire(mot);
    await c.attendre(ms);
    a.taire();
  };
  const centre = L() * (ordi() ? 0.47 : 0.4);
  aCote(dire(parrain, "Entrée du Roi. Noble.", 1500));
  // 1. Le Roi gobelin marche sur sa cape.
  await gobelin.aller(centre - t * 0.7, ordi() ? 250 : 130, 7);
  gobelin.dire("Bonsoir, mon peup…");
  await c.attendre(650);
  gobelin.taire();
  gobelin.humeur = "choque";
  await c.faire(330, (k) => {
    gobelin.penche = -1.45 * k * k; // vers l'avant
    gobelin.x += 2.2;
  });
  son("fracas");
  poussiere(gobelin.x + t * 1.4, S, 16);
  secouer(c, gobelin.x, S, 0.3);
  gobelin.humeur = "ko";
  parrain.humeur = "colere";
  await c.attendre(500);
  await dire(parrain, "On la refait.", 1100);

  // 2. Le Gorille arrive trop vite, et l'emporte avec lui.
  parrain.dire("Le Gorille. Doucement.");
  gorille.humeur = "crie";
  note(70, 0, 0.6, 0.3, { forme: "sawtooth", vers: 50, filtre: [200, 90] });
  const vite = gorille.aller(L() + t * 2.4, ordi() ? 900 : 520, 18);
  const pousse = c.toujours(() => {
    if (gorille.x < gobelin.x - t * 1.1) return;
    gobelin.x = gorille.x + t * 1.1;
    gobelin.penche -= 0.16;
  });
  await vite;
  pousse();
  gobelin.vu = false;
  parrain.taire();
  secouer(c, L(), S, 0.6);
  son("fracas");
  parrain.humeur = "sceptique";
  await dire(parrain, "Trop d'élan.", 1200);

  // 3. Le Nain salue, tourné du mauvais côté.
  aCote(chat.aller(centre - t * 1.1, ordi() ? 300 : 170, 9));
  await nain.aller(centre + t * 0.7, ordi() ? 420 : 240, 13);
  await nain.tourner(Math.PI, 260);
  nain.dire("Merci ! Merci !");
  await c.attendre(1300);
  nain.taire();
  await dire(parrain, "Le public, c'est derrière toi.", 1500);
  parrain.humeur = "fatigue";
  // 4. Le Chat ne fait rien. C'est parfait.
  await chat.tourner(0);
  habiboo(1, 0.28);
  await dire(chat, "Habiboo.", 1100);
  parrain.humeur = "emerveille";
  await dire(parrain, "Lui, on le garde.", 1300);

  // Et là, ils te voient.
  nain.humeur = "surpris";
  await nain.tourner(0, 240);
  const tous = [parrain, chat, nain];
  for (const a of tous) {
    a.humeur = "choque";
    aCote(a.tourner(0, 160));
    aCote(a.sauter(t * 0.3, 280));
  }
  note(880, 0, 0.12, 0.16, { forme: "square", filtre: [2400] });
  nain.dire("Y a quelqu'un.");
  await c.attendre(1300);
  nain.taire();
  parrain.dire("T'as vu quoi ?");
  const avis = await demander(c, ["C'était très beau", "Rien du tout"], L() / 2, Math.min(H() - 84, S + t * 0.9), 10000);
  parrain.taire();
  if (avis === "C'était très beau") {
    for (const a of tous) a.humeur = "emu";
    papiers(L() * 0.3, S - t * 2.4, 34);
    papiers(L() * 0.7, S - t * 2.4, 34);
    son("victoire");
    // Ils saluent, chacun à son rythme.
    await Promise.all(tous.map((a, i) => c.attendre(i * 170).then(() => c.faire(900, (k) => (a.ecrase = -0.32 * arc(k))))));
    await dire(parrain, "Tu sors par où tu es entré.", 1500);
  } else {
    parrain.humeur = "clin";
    await dire(parrain, "Bonne réponse.", 1200);
  }
  // Le rideau claque, puis remonte sur la page.
  await c.faire(240, (k) => ouvrir(1 - k), entre);
  son("tampon");
  secouer(c, L() / 2, 0, 0.4);
  scene.remove();
  for (const a of [...tous, gorille, gobelin]) a.vu = false;
  await c.attendre(420);
  glisse(180, 720, 0.45, 0.07);
  await c.faire(460, (k) => (voilure.style.translate = `0 ${-106 * k}%`), entre);
}
