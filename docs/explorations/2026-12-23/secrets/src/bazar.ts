/** Derrière le Bazar : on frappe trois coups sur l'enseigne, un judas s'ouvre, et derrière la porte Le Dealer vend ce que le Bazar refuse. */
import { aCote, arc, borne, choisir, direHeure, doux, elastique, el, entre, glisse, grain, H, habiboo, hasard, L, mix, montrerDoigt, note, ordi, papiers, secouer, son, sort, T, type Acteur, type Scene } from "./noyau";

const MOTS_JUSTES = ["habiboo", "habibo", "abiboo", "habibou"];
const REFUS = ["Non.", "Demande au Chat.", "C'est ce que dit le Chat. Tout le temps.", "Ha… bi…"];
/** Ce qu'on vient voir : le mot de passe s'écrit alors tout seul, et l'objet demandé est essayé sous nos yeux. */
export type Visite = "entrer" | "coffre" | "o-bouton" | "o-oeuf";

export async function porte(c: Scene, visite?: Visite) {
  // Le cadre de la porte : 1000 x 1500, judas en (500, 592), baie de x 189 à 811 et de y 316 à 1318.
  const k0 = Math.max(H() / 1500, Math.min(L() / 640, H() / 1180));
  const l = 1000 * k0;
  const h = 1500 * k0;
  const px = (L() - l) / 2;
  const py = Math.min(0, (H() - h) * 0.32);
  const J = { x: px + 500 * k0, y: py + 592 * k0 };
  const ruelle = c.poser(el("ruelle"), c.fond);
  const cadre = (images: string) => `<div class="cadre" style="width:${l}px;height:${h}px;left:${px}px;top:${py}px">${images}</div>`;
  // Le visage du Dealer est dessiné par la toile, entre le fond et la porte.
  const devant = c.poser(el("ruelle devant", cadre('<div class="battant"><img class="volet" src="images/volet.webp" alt=""><img src="images/porte.webp" alt=""></div><img src="images/mur.webp" alt="">')));
  const battant = devant.querySelector<HTMLElement>(".battant")!;
  const volet = devant.querySelector<HTMLElement>(".volet")!;
  const mur = devant.querySelector<HTMLElement>(".cadre")!;
  ruelle.style.background = "#120b22";
  // Un mur plus large que la porte sur ordinateur.
  devant.style.setProperty("--l", `${l}px`);
  await c.faire(420, (k) => (devant.style.opacity = ruelle.style.opacity = `${k}`));
  const td = 170 * k0;
  const dealer = await c.figurine("durag", { taille: td, x: J.x, y: J.y + td * 1.56, vu: false, humeur: "suspicieux" });
  dealer.tete = [J.x, J.y - 78 * k0];
  const glisserVolet = async (ouvert: boolean) => {
    son("carte");
    note(210, 0, 0.18, 0.2, { forme: "sawtooth", vers: 120, filtre: [900, 500] });
    if (ouvert) dealer.vu = true;
    await c.faire(260, (k) => (volet.style.translate = `${480 * k0 * (ouvert ? k : 1 - k)}px 0`), sort);
    if (!ouvert) dealer.vu = false;
  };
  await c.attendre(500);
  await glisserVolet(true);
  let mx = J.x;
  c.ecouter(window, "pointermove", (e) => (mx = e.clientX));
  const suivre = c.toujours(() => (dealer.regard = borne((mx - J.x) / 500, -0.35, 0.35)));
  dealer.dire("Mot de passe.");
  const boite = c.poser(el("mot-de-passe", '<form><input class="saisie" aria-label="Mot de passe" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="18" enterkeyhint="go"><button class="bouton" type="submit">Frapper</button></form>'));
  const champ = boite.querySelector("input")!;
  const part = c.poser(el("rond sortir", "Partir", "button"));
  part.type = "button";
  if (ordi() && !visite) champ.focus({ preventScroll: true });
  let essais = 0;
  const entree = await c.geste<boolean>(180000, (ok) => {
    part.onclick = () => ok(false);
    boite.querySelector("form")!.onsubmit = (e) => {
      e.preventDefault();
      const mot = champ.value.trim().toLowerCase().replace(/[^a-zà-ÿ]/g, "");
      if (MOTS_JUSTES.includes(mot)) return ok(true);
      son("tampon");
      aCote(c.faire(320, (k) => (mur.style.translate = `${Math.sin(k * 26) * 6 * (1 - k)}px 0`)));
      dealer.humeur = (["blase", "sceptique", "malicieux", "malicieux", "baille"] as const)[Math.min(essais, 4)];
      dealer.dire(mot ? REFUS[Math.min(essais++, REFUS.length - 1)] : "J'entends rien.");
      champ.select();
    };
    if (visite)
      aCote(
        (async () => {
          await c.attendre(900);
          for (const lettre of "HABIBOO") {
            champ.value += lettre;
            note(900 + champ.value.length * 40, 0, 0.03, 0.08, { forme: "square", filtre: [2400] });
            await c.attendre(130);
          }
          await c.attendre(450);
          ok(true);
        })(),
      );
  });
  boite.remove();
  part.remove();
  suivre();
  if (!entree) {
    dealer.dire("T'as rien vu.");
    await c.attendre(800);
    dealer.taire();
    await glisserVolet(false);
    await c.faire(300, (k) => (devant.style.opacity = ruelle.style.opacity = `${1 - k}`));
    return;
  }
  habiboo(1, 0.3);
  dealer.humeur = "emerveille";
  dealer.dire("Fallait le dire.");
  await c.attendre(1000);
  dealer.taire();
  await glisserVolet(false);
  await c.attendre(250);
  for (const f of [180, 150, 210]) {
    note(f, 0, 0.09, 0.26, { forme: "square", vers: 80, filtre: [900, 300] });
    await c.attendre(170);
  }

  // --- La pièce derrière ---
  const large = L() / H() > 0.95;
  const [iw, ih] = large ? [2200, 1300] : [1000, 1800];
  const z = Math.max(L() / iw, H() / ih);
  const [w, hh] = [iw * z, ih * z];
  const ox = (L() - w) / 2;
  const oy = large ? (H() - hh) * 0.6 : (H() - hh) * 0.5;
  const nom = large ? "-large" : "";
  const piece = c.poser(el("piece-fond", `<img src="images/arriere-boutique${nom}.webp" alt="">`), c.fond);
  const table = el("piece-fond devanture", `<img src="images/comptoir${nom}.webp" alt="">`);
  devant.before(table);
  for (const f of [piece, table]) Object.assign((f.firstElementChild as HTMLElement).style, { width: `${w}px`, height: `${hh}px`, left: `${ox}px`, top: `${oy}px` });
  table.style.visibility = "hidden";
  glisse(180, 90, 0.7, 0.08);
  // La porte s'ouvre et on avance dedans.
  battant.style.transformOrigin = `${18.9}% 50%`;
  await c.faire(700, (k) => (battant.style.transform = `perspective(${1400 * k0}px) rotateY(${-104 * k}deg)`), doux);
  mur.style.transformOrigin = `50% 54%`;
  aCote(c.faire(800, (k) => (piece.style.scale = `${1.12 - 0.12 * k}`), sort));
  await c.faire(760, (k) => {
    mur.style.scale = `${1 + k * k * 2.6}`;
    devant.style.opacity = `${1 - borne(k * 2 - 1, 0, 1)}`;
  });
  devant.remove();
  table.style.visibility = "";
  c.dessus.prepend(table);

  const planches = large ? [340, 582, 822] : [398, 642, 884];
  // Une fenêtre moins large coupe les étagères : les objets se serrent vers le milieu, et rapetissent s'il le faut.
  const bord = large ? Math.max(295, -ox / z + 128) : 240;
  const pres = Math.min(655, Math.max(565, bord + 236));
  const colonnes = large ? [bord, pres, 2200 - pres, 2200 - bord] : [240, 500, 760];
  const place = (i: number) => (large ? { x: colonnes[i % 4], y: planches[Math.floor(i / 4)] } : { x: colonnes[i % 3], y: planches[Math.floor(i / 3)] });
  const cote = (large ? Math.min(236, pres - bord) : 262) * z;
  const T0 = large ? 150 * z : 185 * z;
  const comptoir = oy + (large ? 1004 : 1500) * z;
  const x0 = L() / 2;
  dealer.partir();
  const d = await c.figurine("durag", { taille: T0, x: x0, y: comptoir + T0 * 4, humeur: "malicieux" });
  const debout = comptoir + T0 * 0.42;
  const texte = async (m: string, ms = 1900, humeur: Acteur["humeur"] = "malicieux") => {
    d.humeur = humeur;
    d.dire(m);
    const n = ++parole;
    await c.attendre(ms);
    if (n === parole) d.taire();
  };
  let parole = 0;
  const poses: HTMLButtonElement[] = [];
  OBJETS.forEach((o, i) => {
    const p = place(large ? [0, 1, 2, 3, 5, 6][i] : i);
    const b = c.poser(el("objet", `<img src="images/${o.image}.webp" alt=""><span class="prix-noir"><span class="piece">M</span>${o.prix}</span>`, "button"));
    b.type = "button";
    b.setAttribute("aria-label", o.nom);
    Object.assign(b.style, { width: `${cote}px`, left: `${ox + p.x * z - cote / 2}px`, top: `${oy + p.y * z - (o.bas / 420) * cote}px`, animationDelay: `${i * 70}ms` });
    poses.push(b);
  });
  c.dessus.append(table);
  const sortie = c.poser(el("rond sortir", "Sortir", "button"));
  sortie.type = "button";
  const coffre = c.poser(el("coffre", "", "button"));
  coffre.type = "button";
  coffre.setAttribute("aria-label", "Le coffre");
  const rc = large ? [745, 735, 220, 215] : [780, 1175, 200, 215];
  Object.assign(coffre.style, { left: `${ox + rc[0] * z}px`, top: `${oy + rc[1] * z}px`, width: `${rc[2] * z}px`, height: `${rc[3] * z}px` });
  await c.faire(420, (k) => (d.y = mix(comptoir + T0 * 4, debout, k)), elastique);
  aCote(texte("Bienvenue. Rien n'est à vendre. Tout a un prix.", 2600));
  const vie = c.toujours(() => (d.angle += (borne((mx - d.x) / 700, -0.5, 0.5) - d.angle) * 0.08));
  let occupe = false;
  let coups = 0;
  const etats: Record<string, number> = {};
  if (visite && visite !== "entrer")
    aCote(
      (async () => {
        await c.attendre(1700);
        const b = visite === "coffre" ? coffre : poses[OBJETS.findIndex((o) => o.image === visite)];
        // Le coffre se fâche au troisième essai, l'œuf se fêle au troisième.
        for (let i = 0; i < (visite === "o-bouton" ? 1 : 3); i++) {
          await montrerDoigt(c, b);
          b.click();
          await c.attendre(visite === "o-oeuf" ? 2700 : 1700);
        }
      })(),
    );
  const fin = await c.geste<"sortir" | "coffre">(600000, (ok) => {
    sortie.onclick = () => ok("sortir");
    coffre.onclick = () => {
      son("tic");
      coups++;
      if (coups === 1) return aCote(texte("Pas le coffre.", 1500, "suspicieux"));
      if (coups === 2) return aCote(texte("J'ai dit quoi ?", 1500, "colere"));
      ok("coffre");
    };
    poses.forEach((b, i) => {
      b.onclick = async () => {
        if (occupe) return;
        occupe = true;
        const o = OBJETS[i];
        const n = (etats[o.nom] = (etats[o.nom] ?? 0) + 1);
        try {
          await o.essayer({ c, b, img: b.querySelector("img")!, n, texte, d, cote });
        } catch {
          return;
        } finally {
          occupe = false;
        }
      };
    });
  });
  vie();
  if (fin === "coffre") {
    note(90, 0, 0.5, 0.2, { forme: "sawtooth", vers: 30, filtre: [300, 80] });
    c.poser(el("plombs"));
    son("fracas");
    await c.attendre(500);
    const b = c.poser(el("bi-bulle grosse", "Dehors."));
    Object.assign(b.style, { left: `${(L() - b.offsetWidth) / 2}px`, top: `${H() * 0.4}px` });
    await c.attendre(900);
    secouer(c, L() / 2, H() / 2, 1);
    son("tampon");
    return;
  }
  await texte("On s'est jamais vus.", 1100, "clin");
  await c.faire(350, (k) => {
    for (const e of [...c.dessus.children] as HTMLElement[]) e.style.opacity = `${1 - k}`;
    piece.style.opacity = ruelle.style.opacity = `${1 - k}`;
    d.y = mix(debout, comptoir + T0 * 4, k);
  });
}

type Essai = { c: Scene; b: HTMLElement; img: HTMLImageElement; /** la combientième fois */ n: number; texte: (m: string, ms?: number, h?: Acteur["humeur"]) => Promise<void>; d: Acteur; cote: number };
type Objet = { nom: string; image: string; bas: number; prix: number; essayer: (e: Essai) => Promise<void> };
const secoue = (e: Essai, ms = 420, force = 8) => e.c.faire(ms, (k) => (e.img.style.rotate = `${Math.sin(k * 26) * force * (1 - k)}deg`));

const OBJETS: Objet[] = [
  {
    nom: "Une brique de la tour",
    image: "o-brique",
    bas: 348,
    prix: 40,
    async essayer(e) {
      son("pose");
      aCote(secoue(e));
      await e.texte(["Elle vient de la tour. Elle est tombée toute seule.", "Le Roi gobelin la cherche partout.", "Tu l'as touchée. C'est complicité."][(e.n - 1) % 3], 2200, e.n % 3 === 2 ? "suspicieux" : "malicieux");
    },
  },
  {
    nom: "Le slip",
    image: "o-slip",
    bas: 382,
    prix: 300,
    async essayer(e) {
      for (const [i, f] of [660, 880, 1100].entries()) note(f, i * 0.07, 0.4, 0.07);
      const r = e.b.getBoundingClientRect();
      for (let i = 0; i < 14; i++) grain({ x: r.left + hasard(0, r.width), y: r.top + hasard(0, r.height * 0.7), vy: -30, r: hasard(2, 5), vie: hasard(0.5, 1.2), c: "#ffe9a0" });
      await e.texte(["Il sent bon.", "Porté une fois. En finale.", "Le Roi du mercato a fait une offre."][(e.n - 1) % 3], 2000, "emerveille");
    },
  },
  {
    nom: "Le bocal",
    image: "o-bocal",
    bas: 382,
    prix: 12,
    async essayer(e) {
      if (e.n === 1) {
        aCote(secoue(e, 300, 4));
        return e.texte("L'air du vestiaire. N'ouvre pas.", 1900, "inquiet");
      }
      son("couvercle");
      const r = e.b.getBoundingClientRect();
      const v = e.c.poser(el("odeur"));
      void v.offsetWidth;
      v.style.opacity = "1";
      e.c.toujours(() => {
        if (v.isConnected && Math.random() < 0.5) grain({ x: r.left + r.width / 2, y: r.top + 12, vx: hasard(-60, 60), vy: hasard(-90, -30), r: hasard(10, 24), vie: 1.2, c: "rgb(150 190 70 / .5)" });
      });
      await e.texte("J'avais dit quoi ?", 1300, "degoute");
      e.d.humeur = "ko";
      await e.c.faire(900, (k) => (e.d.penche = -0.5 * Math.min(1, k * 1.4)));
      await e.c.attendre(900);
      v.style.opacity = "0";
      await e.c.faire(500, (k) => (e.d.penche = -0.5 * (1 - k)), elastique);
      v.remove();
      await e.texte("On respire par la bouche.", 1500, "fatigue");
    },
  },
  {
    nom: "La boîte mystère",
    image: "o-boite",
    bas: 385,
    prix: 2,
    async essayer(e) {
      if (e.n > 1) return e.texte("Tu connais la fin.", 1500, "blase");
      await e.texte("Une boîte. Avec quelque chose dedans.", 1500);
      // Une boîte, dans une boîte, dans une boîte…
      let r = e.b.getBoundingClientRect();
      let x = r.left;
      let y = r.top;
      let l = e.cote;
      const boites: HTMLElement[] = [];
      for (let i = 0; i < 4; i++) {
        const o = e.c.poser(el("chute", '<img src="images/o-boite-ouverte.webp" alt="">'));
        o.style.width = `${l * 1.28}px`;
        o.style.transform = `translate(${x - l * 0.14}px,${y - l * 0.16}px)`;
        boites.push(o);
        if (!i) e.img.style.visibility = "hidden";
        son("couvercle");
        note(500 + i * 160, 0, 0.12, 0.12, { forme: "triangle" });
        const p = e.c.poser(el("chute", '<img src="images/o-boite.webp" alt="">'));
        const l2 = l * 0.72;
        p.style.width = `${l2}px`;
        const [xa, ya] = [x + l * 0.14, y + l * 0.1];
        const [xb, yb] = [x + (i % 2 ? -1 : 1) * l * 0.5, y + l * 0.2 + (i === 0 ? l * 0.25 : 0)];
        await e.c.faire(430, (k) => (p.style.transform = `translate(${mix(xa, xb, k)}px,${mix(ya, yb, k) - arc(k) * l * 0.6}px) scale(${mix(0.4, 1, k)})`), doux);
        x = xb;
        y = yb;
        l = l2;
        await e.c.attendre(180);
        p.remove();
      }
      r = boites[3].getBoundingClientRect();
      const m = e.c.poser(el("piece-volante"));
      son("caisse");
      await e.c.faire(700, (k) => {
        m.style.left = `${r.left + r.width / 2 - 26}px`;
        m.style.top = `${r.top - arc(k) * 90 - 10}px`;
        m.style.rotate = `${k * 720}deg`;
      });
      await e.texte("Un Minax ! La boîte en coûte deux.", 2200, "rire");
      m.remove();
      for (const b of boites) b.remove();
      e.img.style.visibility = "";
    },
  },
  {
    nom: "Le bouton utile",
    image: "o-bouton",
    bas: 360,
    prix: 999,
    async essayer(e) {
      note(170, 0, 0.07, 0.3, { forme: "triangle", vers: 90 });
      await e.c.faire(160, (k) => (e.img.style.scale = `1 ${1 - 0.16 * arc(k)}`));
      if (e.n === 1) await e.texte("Le bouton utile.", 1300);
      son("sonnette");
      await e.texte(`Il est ${direHeure()}.`, 1700, "fier");
      if (e.n === 2) await e.texte("Voilà. C'est tout ce qu'il fait.", 1700);
    },
  },
  {
    nom: "L'œuf",
    image: "o-oeuf",
    bas: 388,
    prix: 77,
    async essayer(e) {
      note(300 + e.n * 60, 0, 0.1, 0.18, { forme: "triangle", vers: 200 });
      await secoue(e, 380, 6 + e.n * 2);
      if (e.n < 3) return e.texte(["Je l'ai trouvé comme ça.", "Il est chaud. C'est normal ?"][e.n - 1], 1800, e.n === 1 ? "malicieux" : "inquiet");
      e.img.src = "images/o-oeuf-fele.webp";
      if (e.n === 3) {
        son("revele");
        const r = e.b.getBoundingClientRect();
        for (let i = 0; i < 20; i++) grain({ x: r.left + r.width / 2, y: r.top + r.height * 0.4, vx: hasard(-160, 160), vy: hasard(-200, 0), g: 300, r: hasard(3, 7), vie: hasard(0.4, 1), c: choisir(["#ffe27a", "#7fe3d2"]) });
        return e.texte("Arrête. Arrête. Repose ça.", 2000, "choque");
      }
      habiboo(2.4, 0.12);
      await e.texte(["Il a parlé ?", "Reviens dans trente jours."][e.n % 2], 1900, "peur");
    },
  },
];
void entre;
void papiers;
void T;
