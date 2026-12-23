/** Sous le plancher : on tire la page plus loin que le bas, elle se soulève. Le Rat fait tourner le site. */
import { aCote, calme, borne, doux, elastique, el, entre, glisse, grain, H, hasard, L, maintenant, mix, note, ordi, papiers, sol, son, type Scene } from "./noyau";

export async function sousSol(c: Scene) {
  // Un téléphone couché : presque tout l'écran, sinon on ne verrait que le plafond.
  const couche = !ordi() && L() > H() * 1.4;
  const h = Math.round(ordi() ? Math.min(H() * 0.72, L() * 0.4375) : couche ? Math.min(H() * 0.92, L() * 0.4375) : Math.min(H() * 0.56, 470));
  const e = h / 1050; // l'image fait 2400 x 1050, l'axe de la roue est en (1200, 532)
  const larg = Math.max(2400 * e, L());
  const ech = larg / 2400;
  const haut = 1050 * ech;
  const boite = c.poser(el("dessous"), c.fond);
  boite.innerHTML = `<div class="dessous-image" style="width:${larg}px;height:${haut}px"><img src="images/sous-sol.webp" alt=""><img class="roue" src="images/roue.webp" alt=""></div>`;
  boite.style.height = `${h + 90}px`; // un peu plus : elle rebondit en montant
  const image = boite.firstElementChild as HTMLElement;
  const roue = boite.querySelector<HTMLElement>(".roue")!;
  // Devant le Rat : le cercle avant de la roue, dans une boîte de même place.
  const avant = c.poser(el("dessous devant"));
  avant.innerHTML = `<div class="dessous-image" style="width:${larg}px;height:${haut}px"><img class="roue" src="images/roue-devant.webp" alt=""></div>`;
  avant.style.height = `${h}px`;
  const roue2 = avant.querySelector<HTMLElement>(".roue")!;
  const t = 128 * ech * 1.28;
  const X = L() / 2;
  const [rat, ctl] = await Promise.all([
    c.figurine("rat", { taille: t, x: X, y: H() * 2, angle: 1.05, humeur: "effort" }),
    c.figurine("controleur", { taille: t * (ordi() || couche ? 1.12 : 0.8), x: ordi() || couche ? X + 640 * ech : L() * 0.86, y: H() * 2, angle: -0.7, humeur: "blase" }),
  ]);
  // Au téléphone, le menu est fixé dans l'en-tête : on déplace ses morceaux un par un, sinon il quitterait le bas de l'écran.
  const eclater = (x: Element): HTMLElement[] => (getComputedStyle(x).display === "contents" ? [...x.children].flatMap(eclater) : x instanceof HTMLElement ? [x] : []);
  const morceaux = [...document.querySelectorAll<HTMLElement>(`${ordi() ? "header.haut" : "header.haut>*"},main:not([hidden]),.scene-saison`)].flatMap(eclater);
  // Chacun garde le décalage que lui donne déjà la feuille de style.
  const page = morceaux.map((p) => {
    const [x, y] = getComputedStyle(p).translate.replace("none", "0px").split(" ");
    c.style(p, { translate: `${x} ${y ?? "0px"}` });
    return { p, x, y: y ?? "0px" };
  });
  const root = document.documentElement;
  c.ensuite(() => root.style.removeProperty("--courant"));
  root.dataset.courant = "";
  c.ensuite(() => delete root.dataset.courant);

  let leve = 0;
  let angle = 0;
  let v = 1; // la vitesse du Rat : 1, il assure ; 0, il n'en peut plus
  let casse = false;
  let tours = 4312;
  let ferme = false;
  const poser = () => {
    const y = H() - h * leve;
    boite.style.top = avant.style.top = `${y}px`;
    for (const { p, x, y: y0 } of page) p.style.translate = `${x} calc(${y0} - ${h * leve}px)`;
    rat.y = y + 852 * ech - (haut - h) * 0;
    ctl.y = y + 926 * ech;
  };
  const vie = c.toujours((dt) => {
    if (!casse) {
      v = Math.max(0.12, v - dt * 0.13);
      angle += v * 330 * dt;
      const avant_ = Math.floor(angle / 360);
      if (Math.floor((angle + v * 330 * dt) / 360) > avant_) {
        tours--;
        compteur.textContent = `${tours.toLocaleString("fr")} tours`;
        note(120 + v * 60, 0, 0.05, 0.05, { forme: "triangle" });
      }
      rat.marche = 4 + v * 13;
      rat.humeur = v > 1.7 ? "crie" : v > 0.85 ? "effort" : v > 0.4 ? "fatigue" : "ko";
      rat.penche = -0.06 * v;
      const g = v < 0.35 && !calme() ? 0.86 + 0.14 * Math.sign(Math.sin(maintenant() * 14) + 0.3) : 1; // deux battements par seconde
      root.style.setProperty("--courant", (borne(0.3 + v * 0.75, 0.3, 1.45) * g).toFixed(3));
    }
    roue.style.rotate = roue2.style.rotate = `${angle}deg`;
    poser();
  });
  const compteur = c.poser(el("compteur", `${tours.toLocaleString("fr")} tours`));
  const suit = c.toujours(() => {
    const y = H() - h * leve;
    compteur.style.transform = `translate(${ctl.x}px,${y + 926 * ech - ctl.taille * 3.5 - 46}px) translate(-50%,0)`;
    compteur.style.opacity = ctl.taireSi ? "0" : "1";
  });
  glisse(90, 220, 0.6, 0.12);
  await c.faire(760, (k) => (leve = k), elastique);
  son("couvercle");
  await c.attendre(500);
  const dit = async (a: typeof ctl, m: string, ms: number) => {
    ctl.taireSi = a === ctl;
    a.dire(m);
    await c.attendre(ms);
    a.taire();
    ctl.taireSi = false;
  };
  aCote(
    (async () => {
      await dit(ctl, "Il rembourse.", 1700);
      await c.attendre(900);
      if (!casse) await dit(rat, "Chatouille-moi, je ralentis.", 2300);
      await c.attendre(4200);
      if (!casse && !ferme) await dit(ctl, "Sans lui, plus de site.", 2000);
    })(),
  );
  const MOTS = ["Hé !", "Oui, oui !", "J'accélère !", "Pitié !"];
  let n = 0;
  const fin = await c.geste<"casse" | "ferme">(60000, (ok) => {
    c.ecouter(window, "pointerdown", (ev) => {
      const y = H() - h * leve;
      if (ev.clientY < y - 6) {
        ferme = true;
        return ok("ferme");
      }
      const dx = ev.clientX - X;
      const dy = ev.clientY - (y + 532 * ech);
      if (Math.hypot(dx, dy) > 400 * ech) return;
      v += 0.42;
      n++;
      note(400 + v * 220, 0, 0.08, 0.14, { forme: "triangle", vers: 500 + v * 320 });
      aCote(c.faire(160, (k) => (rat.ecrase = 0.18 * (1 - k))));
      if (n % 3 === 1 && v < 2.2) {
        rat.dire(MOTS[(n / 3) % MOTS.length | 0]);
        aCote(c.attendre(700).then(() => rat.taire()));
      }
      if (v > 2.9) ok("casse");
    });
  });
  if (fin === "casse") {
    casse = true;
    rat.taire();
    ctl.taire();
    rat.marche = 0;
    rat.humeur = "crie";
    ctl.humeur = "choque";
    // Trop de courant : le site brille, les plombs sautent, le Rat s'envole.
    root.style.setProperty("--courant", "2.4");
    glisse(400, 2600, 0.7, 0.12);
    const x0 = rat.x;
    const y0 = rat.y;
    const g = t * 1.5;
    await c.faire(620, (k) => {
      angle += 40 + k * 20;
      const p = k * 14;
      rat.penche = -p;
      rat.x = x0 + Math.sin(p) * 200 * ech - g * Math.sin(p);
      rat.y = y0 - (1 - Math.cos(p)) * 200 * ech;
    });
    son("fracas");
    papiers(X, H() - h * 0.5, 30);
    for (let i = 0; i < 30; i++) grain({ x: X, y: H() - h * 0.5, vx: hasard(-500, 500), vy: hasard(-600, 100), g: 900, r: hasard(2, 6), vie: hasard(0.4, 1), c: "#ffe27a" });
    vie();
    const noir = c.poser(el("plombs"));
    root.style.setProperty("--courant", ".05");
    const xr = rat.x;
    aCote(
      c.faire(700, (k) => {
        rat.x = mix(xr, -200, k);
        rat.y = y0 - Math.sin(k * 2.6) * H() * 0.5;
        rat.penche = -k * 12;
      }),
    );
    await c.attendre(1500);
    ctl.humeur = "blase";
    ctl.dire("Ça, c'est pour toi.");
    noir.append(el("facture", "<small>Avis</small><b>Une roue</b><span>4 312 tours</span>"));
    son("tic");
    await c.attendre(2300);
    ctl.taire();
    noir.remove();
    son("sonnette");
  }
  suit();
  compteur.remove();
  if (fin !== "casse") vie();
  const c0 = parseFloat(root.style.getPropertyValue("--courant")) || 1;
  const yr = rat.y;
  const yc = ctl.y;
  await c.faire(420, (k) => {
    leve = 1 - doux(k);
    root.style.setProperty("--courant", String(mix(c0, 1, k)));
    const y = H() - h * leve;
    boite.style.top = avant.style.top = `${y}px`;
    for (const { p, x, y: y0 } of page) p.style.translate = `${x} calc(${y0} - ${h * leve}px)`;
    rat.y = yr + h * k;
    ctl.y = yc + h * k;
  });
  son("tampon");
}
void entre;
void sol;
declare module "./scene" {
  interface Acteur {
    taireSi?: boolean;
  }
}
