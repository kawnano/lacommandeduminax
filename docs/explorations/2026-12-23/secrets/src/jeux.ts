/** Les secrets de la page Jeux : les mots de passe du champ « Code d'une partie », et le Rat en cavale derrière les affiches. */
import { aCote, arc, borne, choisir, demander, elastique, el, entre, grain, H, habiboo, hasard, L, mix, note, ordi, papiers, poussiere, secouer, sol, son, T, tous, trouver, type Acteur, type Scene } from "./noyau";

const affiches = (bord = ordi() ? 160 : -70) => tous(".grille-jeux .carte-jeu").filter((e) => e.getBoundingClientRect().top > 40 && e.getBoundingClientRect().bottom < H() + bord);

// ——— Le Rat en cavale ———

export async function cavale(c: Scene) {
  scrollTo(0, 0);
  const cartes = affiches();
  const w = cartes[0].getBoundingClientRect().width;
  const t = borne(w / 3.1, 44, 74);
  const [rat, ctl] = await Promise.all([c.figurine("rat", { taille: t, vu: false, humeur: "peur" }), c.figurine("controleur", { taille: T() * 0.85, x: L() + 140, y: sol(), angle: -1, humeur: "suspicieux" })]);
  // Il se cache derrière une affiche : on repose une copie de l'affiche par-dessus lui.
  let copie: HTMLElement | null = null;
  const cacher = async (i: number, sorti = 0.62) => {
    const r = cartes[i].getBoundingClientRect();
    copie?.remove();
    copie = c.poser(cartes[i].cloneNode(true) as HTMLElement);
    Object.assign(copie.style, { position: "absolute", left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, margin: "0" });
    rat.x = r.left + r.width * hasard(0.35, 0.65);
    rat.angle = 0;
    rat.vu = true;
    const bas = r.top + t * 3.1;
    await c.faire(300, (k) => (rat.y = mix(bas, r.top + t * (3.1 - 3.1 * sorti), k)), elastique);
    return r;
  };
  const rentrer = async (r: DOMRect) => {
    const y = rat.y;
    await c.faire(130, (k) => (rat.y = mix(y, r.top + t * 3.1, k)));
    rat.vu = false;
  };
  const course = cartes.findIndex((e) => e.dataset.jeu === "course");
  let ici = course < 0 ? 0 : course;
  // Son affiche est vide sans lui : on la grise, le temps de la fuite.
  const vide = cartes[ici];
  vide.classList.add("vide");
  c.ensuite(() => vide.classList.remove("vide"));
  let r = await cacher(ici);
  son("pose");
  rat.dire("Psst.");
  await c.attendre(1100);
  rat.taire();
  await rentrer(r);
  aCote(ctl.aller(L() * (ordi() ? 0.72 : 0.62), ordi() ? 420 : 240, 11).then(() => ctl.tourner(-0.3)));
  await c.attendre(ordi() ? 900 : 700);
  ctl.dire("Vous avez vu un rat ?");
  await c.attendre(1500);
  ctl.taire();
  // On le débusque trois fois.
  const MOTS = ["Chut !", "Pas ici.", "T'es avec qui ?"];
  for (let n = 0; n < 3; n++) {
    let j = ici;
    while (j === ici) j = Math.floor(Math.random() * cartes.length);
    ici = j;
    r = await cacher(j, 0.42);
    rat.humeur = "inquiet";
    const x = rat.x;
    const y0 = rat.y;
    let vie = 0;
    const guette = c.toujours((dt) => {
      vie += dt;
      rat.regard = Math.sin(vie * 2.6) * 0.7;
      rat.y = y0 + Math.sin(vie * 1.7) * t * 0.12;
    });
    ctl.angle = borne((x - ctl.x) / 300, -1, 1);
    const trouve = await c.geste<true>(9000, (ok) =>
      c.ecouter(window, "pointerdown", (e) => {
        if (Math.abs(e.clientX - x) < t * 1.3 && e.clientY > r.top - t * 2 && e.clientY < r.bottom) ok(true);
        else if (e.clientY < sol() - T()) son("tic");
      }),
    );
    guette();
    if (trouve) {
      rat.humeur = "choque";
      rat.dire(MOTS[n]);
      note(900, 0, 0.1, 0.14, { forme: "triangle", vers: 1500 });
      await c.attendre(650);
      rat.taire();
    }
    await rentrer(r);
    poussiere(x, r.top, 6);
    ctl.humeur = "sceptique";
    if (n === 1) {
      ctl.dire("Il y a comme une odeur de fraude.");
      aCote(c.attendre(1500).then(() => ctl.taire()));
    }
    await c.attendre(260);
  }
  (copie as HTMLElement | null)?.remove();
  // Plus de cachette : il sort, et c'est à toi de voir.
  rat.taille = T() * 0.8;
  rat.vu = true;
  rat.x = ordi() ? L() * 0.3 : L() * 0.2;
  rat.y = sol() + T() * 4;
  rat.regard = 0;
  rat.angle = 0.5;
  rat.humeur = "gene";
  await c.faire(320, (k) => (rat.y = mix(sol() + T() * 4, sol(), k)), elastique);
  await ctl.tourner(0.1, 200);
  ctl.humeur = "colere";
  ctl.dire("Une dernière fois. Où est-il ?");
  const choix = await demander(c, ["Juste là", "Vu personne"], L() / 2, sol() - T() * (ordi() ? 0.8 : 3.6));
  ctl.taire();
  if (choix === "Juste là") {
    rat.humeur = "choque";
    rat.dire("Balance !");
    son("cloche");
    await c.attendre(1100);
    rat.taire();
    ctl.dire("Merci pour votre civisme.");
    await Promise.all([rat.aller(-160, ordi() ? 640 : 330, 20), c.attendre(260).then(() => ctl.aller(-150, ordi() ? 620 : 320, 17))]);
    ctl.taire();
    const b = c.poser(el("bi-tampon", "Balance"));
    Object.assign(b.style, { left: `${(L() - b.offsetWidth) / 2}px`, top: `${H() * 0.34}px` });
    son("tampon");
    secouer(c, L() / 2, H() * 0.4, 0.8);
    await c.attendre(1700);
  } else {
    ctl.humeur = "suspicieux";
    ctl.dire("Je note.");
    await c.attendre(1100);
    ctl.taire();
    await ctl.aller(L() + 150, ordi() ? 420 : 240, 10);
    rat.humeur = "clin";
    await rat.tourner(0);
    rat.dire("T'as rien vu, t'as tout gagné.");
    const p = c.poser(el("piece-volante"));
    son("caisse");
    await c.faire(800, (k) => {
      p.style.left = `${mix(rat.x, L() / 2, k) - 26}px`;
      p.style.top = `${rat.y - T() * 1.6 - arc(k) * 160}px`;
      p.style.rotate = `${k * 720}deg`;
    });
    await c.attendre(700);
    rat.taire();
    rat.humeur = "gene";
    rat.dire("C'est un prêt.");
    const x = parseFloat(p.style.left);
    await c.faire(400, (k) => ((p.style.left = `${mix(x, rat.x, k)}px`), (p.style.scale = `${1 - k * 0.6}`)));
    p.remove();
    await c.attendre(900);
    rat.taire();
    await rat.aller(-160, ordi() ? 760 : 420, 19);
  }
}

// ——— Les mots du champ « Code d'une partie » ———

type Code = (c: Scene, champ: HTMLElement) => Promise<void>;
const sousLeChamp = (champ: HTMLElement) => {
  const r = champ.getBoundingClientRect();
  return { x: borne(r.left + r.width * 0.5, 90, L() - 90), y: Math.min(sol(), r.bottom + T() * 3.55) };
};
async function visiteur(c: Scene, id: Parameters<Scene["figurine"]>[0], champ: HTMLElement, humeur: Acteur["humeur"]) {
  const p = sousLeChamp(champ);
  const a = await c.figurine(id, { taille: T() * 0.9, x: p.x, y: H() + T() * 4, humeur });
  await c.faire(460, (k) => (a.y = mix(H() + T() * 4, p.y, k)), elastique);
  son("pose");
  return a;
}
const repartir = (c: Scene, a: Acteur) => {
  const y = a.y;
  return c.faire(380, (k) => (a.y = mix(y, H() + T() * 4, k)), entre);
};

export const CODES: Record<string, Code> = {
  /** Le Contrôleur saisit toutes les affiches. */
  async IMPOTS(c, champ) {
    const a = await visiteur(c, "controleur", champ, "colere");
    a.dire("Vous m'avez appelé ?");
    await c.attendre(1300);
    a.dire("Je commence par tout.");
    await c.attendre(900);
    for (const [i, e] of affiches().entries()) {
      const r = e.getBoundingClientRect();
      const m = c.poser(el("bi-tampon saisi", "Saisi"));
      Object.assign(m.style, { left: `${r.left + r.width / 2 - m.offsetWidth / 2}px`, top: `${r.top + r.height * 0.4}px`, rotate: `${hasard(-20, 12)}deg` });
      son("tampon");
      if (i % 2) secouer(c, r.left, r.top, 0.25);
      await c.attendre(Math.max(90, 240 - i * 20));
    }
    a.taire();
    a.dire("Montant dû : 0 Minax.");
    await demander(c, ["Payer"], a.x, a.y - T() * 0.7);
    a.humeur = "decu";
    a.dire("Ah. Bon. Très bien.");
    son("caisse");
    for (const m of tous(".saisi")) {
      m.remove();
      await c.attendre(50);
    }
    await c.attendre(900);
    a.taire();
    await repartir(c, a);
  },
  /** Il pleut des Minax. Puis il remonte des Minax. */
  async GRATUIT(c) {
    const p: { e: HTMLElement; x: number; y: number; v: number }[] = [];
    son("caisse");
    const n = ordi() ? 60 : 34;
    for (let i = 0; i < n; i++) {
      const e = c.poser(el("piece-volante"));
      p.push({ e, x: hasard(10, L() - 60), y: -60 - i * 26, v: 0 });
    }
    const terre = () => H() - (ordi() ? 60 : 140);
    const pose = (o: (typeof p)[number]) => (o.e.style.transform = `translate(${o.x}px,${o.y}px) rotate(${o.y * 1.3}deg)`);
    let tic = 0;
    const tombe = c.toujours((dt) => {
      for (const [i, o] of p.entries()) {
        const S = terre() - (i % 5) * 9;
        if (o.y >= S && Math.abs(o.v) < 40) continue;
        o.v += 1900 * dt;
        o.y += o.v * dt;
        if (o.y > S) {
          o.y = S;
          o.v *= -0.35;
          if (++tic % 5 === 0) note(hasard(1400, 2200), 0, 0.1, 0.05);
        }
        pose(o);
      }
    });
    await c.attendre(2300);
    const d = await c.figurine("durag", { taille: T() * 0.95, x: L() / 2, y: H() + T() * 4, humeur: "blase" });
    await c.faire(420, (k) => (d.y = mix(H() + T() * 4, sol(), k)), elastique);
    d.dire("Gratuit ?");
    await c.attendre(1300);
    d.humeur = "malicieux";
    d.dire("T'as lu les conditions ?");
    await c.attendre(1500);
    tombe();
    son("cloche");
    const y0 = p.map((o) => o.y);
    await c.faire(900, (k) => p.forEach((o, i) => ((o.y = mix(y0[i], -90, borne(k * 1.6 - (i % 7) * 0.09, 0, 1) ** 2)), pose(o))));
    d.taire();
    await repartir(c, d);
  },
  /** Le Chat remplace tout le monde. */
  async HABIBOO(c) {
    for (const [i, e] of affiches().entries()) {
      const r = e.getBoundingClientRect();
      const f = c.poser(el("affiche-chat", '<img src="bande/entiere/chat-2x.webp" alt=""><b>Habiboo</b>'));
      Object.assign(f.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
      habiboo(0.8 + i * 0.1, 0.2);
      aCote(c.faire(320, (k) => (f.style.transform = `rotateY(${90 * (1 - k)}deg)`), elastique));
      await c.attendre(190);
    }
    await c.attendre(2200);
    for (const f of tous(".affiche-chat")) {
      aCote(c.faire(200, (k) => (f.style.transform = `rotateY(${90 * k}deg)`)).then(() => f.remove()));
      await c.attendre(60);
    }
    await c.attendre(300);
  },
  /** Le code le plus nul du monde. */
  async "1234"(c, champ) {
    const a = await visiteur(c, "nain", champ, "sceptique");
    a.dire("« 1234 ».");
    await c.attendre(1300);
    a.humeur = "fourire";
    a.dire("C'est aussi ton mot de passe ?");
    await c.faire(2200, (k) => (a.penche = Math.sin(k * 40) * 0.05));
    a.taire();
    await repartir(c, a);
  },
  /** Il l'attendait depuis longtemps. */
  async TOUR(c, champ) {
    const a = await visiteur(c, "gobelin", champ, "emu");
    a.dire("Enfin.");
    await c.attendre(1200);
    a.dire("Quelqu'un qui en a une.");
    papiers(a.x, a.haut(), 50);
    son("gagnants");
    a.humeur = "victoire";
    await a.sauter(T() * 0.8);
    await a.sauter(T() * 0.8);
    a.humeur = "suspicieux";
    a.dire("T'en as une, hein ?");
    await c.attendre(1800);
    a.taire();
    await repartir(c, a);
  },
  /** « Ton slip sent bon ! » */
  async SLIP(c, champ) {
    const r = champ.getBoundingClientRect();
    const s = c.poser(el("chute", '<img src="images/o-slip.webp" alt="">'));
    const l = 130;
    s.style.width = `${l}px`;
    const x = r.left + r.width / 2 - l / 2;
    const y = Math.max(8 - r.height * 0.4, r.top - l * 0.62);
    await c.faire(520, (k) => (s.style.transform = `translate(${x}px,${mix(-l, y + r.height * 0.4, k)}px) rotate(${(1 - k) * 90}deg)`), entre);
    son("pose");
    const a = await visiteur(c, "coureur", champ, "emerveille");
    a.dire("Il sent bon.");
    await c.attendre(1500);
    a.humeur = "amoureux";
    a.dire("Je signe.");
    await c.attendre(1300);
    a.taire();
    await c.faire(420, (k) => (s.style.transform = `translate(${mix(x, a.x - l / 2, k)}px,${mix(y + r.height * 0.4, a.y - T() * 1.8, k) - arc(k) * 40}px) scale(${mix(1, 0.6, k)})`));
    const suit = c.toujours(() => (s.style.transform = `translate(${a.x - l / 2}px,${a.y - T() * 1.8}px) scale(.6)`));
    await a.aller(L() + 160, ordi() ? 720 : 400, 18);
    suit();
  },
};
/** Un code presque juste, ou n'importe quoi : le champ secoue la tête, comme sur le site. */
export const NON = ["Non.", "Toujours pas.", "Tu tapes au hasard, là."];

export async function code(c: Scene, mot: string) {
  const champ = trouver(".rejoindre-partie")!;
  const f = CODES[mot];
  if (f) {
    scrollTo(0, 0);
    papiers(champ.getBoundingClientRect().left + 60, champ.getBoundingClientRect().bottom, 14, 160);
    son("revele");
    await c.attendre(250);
    return f(c, champ);
  }
  son("erreur");
  c.style(champ, { translate: "0 0" });
  await c.faire(420, (k) => (champ.style.translate = `${Math.sin(k * 30) * 9 * (1 - k)}px 0`));
}
void choisir;
void grain;
