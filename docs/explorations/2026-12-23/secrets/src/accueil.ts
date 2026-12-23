/** Les secrets de l'accueil. Chacun reçoit la page entière et la rend comme il l'a trouvée. */
import {
  aCote, arc, attenuer, blocs, borne, calme, choisir, demander, direHeure, Doublure, doux, el, elastique, entre, glisse, grain, H, hasard, L, maintenant, mix, note, ordi, papiers, poussiere, secouer,
  sol, son, sort, T, trouver, type Acteur, type Id, type Scene,
} from "./noyau";
import { figurine } from "./loge";

const TOUTES: Id[] = ["gobelin", "nain", "chat", "parrain", "gorille", "randonneur", "coureur", "ours", "durag"];

// ——— Un, deux, trois, soleil ———

/** On ne touche plus à rien : trois d'entre eux sortent voler le bouton. Au moindre geste, ils se figent. */
export async function soleil(c: Scene) {
  const t = T() * 0.72;
  const d = new Doublure(c);
  const cote = d.chez.x < L() / 2 ? 1 : -1;
  const S = Math.max(d.chez.y + d.h * 0.5, sol() - (ordi() ? 0 : 0));
  const dehors = L() / 2 + cote * (L() / 2 + 90);
  const [ours, gob, rat] = await Promise.all([
    c.figurine("ours", { taille: t, y: S, x: dehors, humeur: "concentre" }),
    c.figurine("gobelin", { taille: t * 0.9, y: S, x: dehors + cote * t * 1.6, humeur: "malicieux" }),
    c.figurine("coureur", { taille: t * 0.9, y: S, x: dehors + cote * t * 3.1, humeur: "suspicieux" }),
  ]);
  const eux = [ours, gob, rat];
  const pas0 = eux.map((a) => a.x - dehors);
  // Le dernier geste : souris, doigt ou défilement.
  let geste = -9;
  let vus = 0;
  let fige = false;
  let phase = 0;
  const bouger = (e: Event) => {
    if (e instanceof PointerEvent && e.type === "pointermove" && Math.hypot(e.movementX, e.movementY) < 2) return;
    geste = maintenant();
  };
  for (const n of ["pointermove", "pointerdown", "wheel", "touchmove"] as const) c.ecouter(window, n, bouger);
  /** Avance sur la pointe des pieds jusqu'à `x`. Rend faux si on les a vus trop souvent. */
  const avancer = (x: number, vitesse: number, suite: (dx: number) => void = () => {}) =>
    c.geste<boolean>(60000, (ok) => {
      const fin = c.toujours((dt) => {
        const bouge = maintenant() - geste < 1.1;
        if (bouge && !fige) {
          fige = true;
          vus++;
          son("tic");
          eux.forEach((a, i) => {
            a.humeur = (["siffle", "choque", "siffle"] as const)[i];
            a.taire();
            a.ecrase = 0;
          });
          if (vus >= 4) {
            fin();
            return ok(false);
          }
        } else if (!bouge && fige) {
          fige = false;
          eux.forEach((a, i) => (a.humeur = (["concentre", "malicieux", "suspicieux"] as const)[i]));
          if (vus === 1) {
            gob.dire("Chut.");
            aCote(c.attendre(900).then(() => gob.taire()));
          }
        }
        if (fige) return;
        phase += dt * 7;
        const v = vitesse * Math.max(0, Math.sin(phase)) ** 0.7;
        const sens = Math.sign(x - ours.x);
        const dx = sens * v * dt;
        eux.forEach((a, i) => {
          a.x += dx;
          a.angle += (sens * 1.05 - a.angle) * Math.min(1, dt * 7);
          a.jA = Math.sin(phase * 0.5 + i) * 0.75;
          a.jB = -a.jA;
          a.ecrase = Math.sin(phase + i * 1.3) * 0.05;
        });
        suite(dx);
        if ((x - ours.x) * sens < 4) {
          fin();
          ok(true);
        }
      });
    });
  d.poser();
  let reussi = await avancer(d.chez.x + cote * (d.l * 0.5 + t * 0.55), ordi() ? 330 : 190);
  if (reussi) {
    // Trop haut pour un seul : le Gobelin monte sur l'Ours.
    const haut = d.chez.y < S - t * 2.2;
    eux.forEach((a) => (a.jA = a.jB = 0));
    if (haut) {
      const x0 = gob.x;
      gob.humeur = "effort";
      await c.faire(420, (k) => {
        gob.x = mix(x0, ours.x, k);
        gob.y = mix(S, ours.haut() + t * 0.1, k) - arc(k) * t;
      });
      son("pose");
      c.ranger3D();
      gob.humeur = "malicieux";
    }
    const y0 = d.y;
    const x0 = d.x;
    const porteur = haut ? gob : ours;
    await c.faire(420, (k) => {
      d.x = mix(x0, porteur.x, k);
      d.y = mix(y0, porteur.haut() - d.h * 0.3, k) - arc(k) * 20;
      d.poser();
    }, doux);
    note(520, 0, 0.08, 0.1, { forme: "triangle", vers: 720 });
    reussi = await avancer(dehors + cote * 150, ordi() ? 420 : 210, (dx) => {
      d.x += dx;
      d.y = porteur.haut() - d.h * 0.3 + Math.sin(phase) * 3;
      d.a = Math.sin(phase * 0.5) * 7;
      d.poser();
      if (haut) gob.x = ours.x;
    });
    if (reussi) {
      // Ils sont partis avec. Il revient tout seul, lancé par-dessus l'écran.
      await c.attendre(1700);
      d.y = H() * 0.3;
      const xa = dehors;
      son("fracas");
      await c.faire(900, (k) => {
        d.x = mix(xa, d.chez.x, k);
        d.y = mix(H() * 0.35, d.chez.y, k * k) - arc(k) * H() * 0.22;
        d.a = cote * -k * 720;
        d.poser();
      });
      poussiere(d.chez.x, d.chez.y + d.h / 2, 14);
      secouer(c, d.chez.x, d.chez.y, 0.5);
      d.montrer();
      const b = c.poser(el("bi-bulle", "« Il sert à rien. »"));
      Object.assign(b.style, { left: `${borne(d.chez.x - b.offsetWidth / 2, 10, L() - b.offsetWidth - 10)}px`, top: `${d.chez.y - d.h * 0.5 - b.offsetHeight - 10}px` });
      await c.attendre(2200);
      return;
    }
  }
  // Vus quatre fois : ils lâchent tout et détalent.
  eux.forEach((a) => (a.humeur = "peur"));
  ours.dire("On nous a vus !");
  son("cloche");
  const { x, y } = d;
  aCote(
    c.faire(500, (k) => {
      d.x = mix(x, d.chez.x, k);
      d.y = mix(y, d.chez.y, entre(k));
      d.a = (1 - k) * d.a;
      d.poser();
    }).then(() => (son("pose"), d.montrer())),
  );
  if (gob.y < S - 5) aCote(c.faire(260, (k) => (gob.y = mix(gob.y, S, k)), entre));
  await c.attendre(450);
  await Promise.all(eux.map((a, i) => a.aller(dehors + pas0[i] + cote * 60, ordi() ? 900 : 520, 24)));
}

// ——— La guirlande est un piano ———

const GAMME = [261.6, 293.7, 329.6, 349.2, 392, 440, 493.9, 523.3];
/** « Vive le vent » : mi mi mi, mi mi mi, mi sol do ré mi. */
const AIR = [2, 2, 2, 2, 2, 2, 2, 4, 0, 1, 2];
const LAMPES = ["#e23b2e", "#f5b92f", "#3aa860", "#3f86e0"];

/** On tire sur une ampoule : la guirlande tombe, et chaque ampoule est une note. L'air joué en entier fait venir quelqu'un. */
export async function guirlande(c: Scene) {
  attenuer("secrets", true);
  c.ensuite(() => attenuer("secrets", false));
  const t = Math.min(T() * 0.8, L() / 5.4);
  const [chat, gorille, rando] = await Promise.all([
    c.figurine("chat", { taille: t, x: L() * 0.2, y: sol() + t * 4 }),
    c.figurine("gorille", { taille: t * 1.05, x: L() * 0.5, y: sol() + t * 4 }),
    c.figurine("randonneur", { taille: t, x: L() * 0.8, y: sol() + t * 4 }),
  ]);
  const public_ = [chat, gorille, rando];
  c.voiler("rgb(14 18 38 / .62)", 500);
  const large = Math.min(L() * 1.02, 980);
  const pas = large / 8.6;
  const fil = (creux: number) => {
    const p = [];
    for (let i = 0; i < 8; i++) p.push([(i + 0.8) * pas, 26 + Math.sin(((i + 0.8) / 8.6) * Math.PI) * creux]);
    return p;
  };
  const creux = Math.min(90, H() * 0.1);
  const points = fil(creux);
  const h = creux + pas * 1.7;
  const boite = c.poser(el("piano"));
  boite.style.width = `${large}px`;
  boite.innerHTML = `<svg width="${large}" height="${h}" aria-hidden="true"><path d="M-40 6 Q ${large / 2} ${26 + creux * 1.9} ${large + 40} 6" fill="none" stroke="#1f5a37" stroke-width="5" stroke-linecap="round"/></svg>`;
  const s = pas * 0.72;
  const lampes = points.map(([x, y], i) => {
    const b = el("lampe", `<img src="images/ampoule-${["rouge", "or", "vert", "bleu"][i % 4]}.webp" alt="" draggable="false">`, "button");
    b.type = "button";
    b.dataset.son = "aucun";
    b.setAttribute("aria-label", `Ampoule ${i + 1}`);
    b.style.cssText = `left:${x - s / 2}px;top:${y - 4}px;width:${s}px;--c:${LAMPES[i % 4]};--p:${(i % 3) * 5 - 5}deg`;
    boite.append(b);
    return b;
  });
  glisse(260, 900, 0.3, 0.07);
  await Promise.all([
    c.faire(800, (k) => (boite.style.translate = `-50% ${mix(-h - 60, H() * 0.24, k)}px`), elastique),
    ...public_.map((a, i) => c.attendre(300 + i * 130).then(() => c.faire(420, (k) => (a.y = mix(sol() + t * 4, sol(), k)), elastique))),
  ]);
  let rang = 0;
  let dernier = maintenant();
  let faux = 0;
  const suivante = c.toujours(() => {
    const aide = maintenant() - dernier > 2.2;
    lampes.forEach((l, i) => l.classList.toggle("appelle", aide && i === AIR[rang]));
  });
  const fini = await c.geste<true>(60000, (ok) => {
    lampes.forEach((l, i) => {
      l.addEventListener("pointerdown", (e) => (e.preventDefault(), jouer()));
      l.addEventListener("click", (e) => e.detail === 0 && jouer());
      const jouer = () => {
        if (rang >= AIR.length) return;
        dernier = maintenant();
        note(GAMME[i] * 2, 0, 0.9, 0.16);
        note(GAMME[i] * 4, 0, 0.5, 0.05);
        l.classList.remove("sonne");
        void l.offsetWidth;
        l.classList.add("sonne");
        const juste = i === AIR[rang];
        if (juste) {
          rang++;
          if (rang > 2)
            public_.forEach((a, j) => {
              a.humeur = rang > 6 ? "victoire" : "content";
              aCote(c.faire(240, (k) => (a.penche = (rang % 2 ? 1 : -1) * 0.12 * arc(k) * (j % 2 ? -1 : 1))));
            });
          if (rang === AIR.length) aCote(c.attendre(500).then(() => ok(true)));
        } else {
          faux++;
          const a = public_[faux % 3];
          a.humeur = "degoute";
          if (faux === 1) a.dire("Hmm.");
          if (faux === 5) a.dire("C'est pas ça.");
          if (faux === 12) a.dire("Suis celle qui clignote.");
          aCote(c.attendre(1300).then(() => (a.taire(), (a.humeur = "neutre"))));
          if (rang > 0 && rang < AIR.length) rang = i === AIR[0] ? 1 : rang;
        }
      };
    });
  });
  suivante();
  if (!fini) return;
  son("gagnants");
  for (let i = 0; i < 12; i++) aCote(c.attendre(i * 90).then(() => (lampes[i % 8].classList.remove("sonne"), void lampes[i % 8].offsetWidth, lampes[i % 8].classList.add("sonne"))));
  await c.attendre(1000);
  public_.forEach((a) => (a.humeur = "surpris"));
  await c.faire(500, (k) => (boite.style.translate = `-50% ${mix(H() * 0.24, -h - 80, k)}px`), entre);
  boite.remove();
  await pereNoel(c, public_);
}

/** Il tombe devant tout le monde et pose sa question. Il n'y a pas de bonne réponse. */
async function pereNoel(c: Scene, autres: Acteur[]) {
  const t = T() * 1.05;
  const p = await c.figurine("pere-noel", { taille: t, x: L() / 2, y: -30, angle: 0.1 });
  const S = sol();
  // Les autres s'écartent.
  autres.forEach((a, i) => aCote(c.faire(300, (k) => (a.x = mix(a.x, L() * [0.12, 1.3, 0.88][i], k * 0.5)))));
  glisse(1200, 200, 0.5, 0.08);
  await c.faire(560, (k) => (p.y = mix(-30, S, k)), entre);
  son("fracas");
  poussiere(p.x, S, 30, 420);
  secouer(c, p.x, S, 1);
  await c.faire(320, (k) => (p.ecrase = -0.4 * (1 - k)), elastique);
  p.dire("Qui a sonné ?");
  await c.attendre(1500);
  p.dire("T'as été sage ?");
  const r = await demander(c, ["Oui", "Non"], p.x, S - t * 0.9);
  p.taire();
  await c.attendre(250);
  if (r === "Non") {
    p.dire("Au moins, t'es honnête.");
    await c.attendre(1500);
    p.dire("Tiens.");
    const g = c.poser(el("cadeau", '<img src="decor/noel/cadeaux.webp" alt="">'));
    Object.assign(g.style, { left: `${p.x - 60}px` });
    son("entree");
    await c.faire(600, (k) => (g.style.top = `${mix(p.y - t * 1.6, S - 104, k) - arc(k) * 90}px`), doux);
    await c.attendre(700);
    son("couvercle");
    papiers(p.x, S - 60, 40);
    await c.faire(260, (k) => (g.style.scale = `${1 + 0.2 * arc(k)}`));
    p.dire("Il est vide.");
    await c.attendre(1500);
    p.dire("C'est l'intention qui compte.");
    await c.attendre(1900);
  } else {
    p.dire(r === "Oui" ? "Menteur." : "Ton silence parle.");
    await c.attendre(1300);
    const b = c.poser(el("cadeau", '<img src="images/o-brique.webp" alt="">'));
    Object.assign(b.style, { left: `${p.x - 60}px` });
    await c.faire(620, (k) => (b.style.top = `${mix(p.y - t * 1.6, S - 100, k) - arc(k) * 90}px`), entre);
    son("fracas");
    secouer(c, p.x, S, 0.5);
    p.dire("Une brique.");
    await c.attendre(1700);
  }
  p.taire();
  for (const a of autres) a.humeur = "rire";
  await c.attendre(500);
  await c.faire(130, (k) => (p.ecrase = -0.25 * k));
  glisse(220, 1200, 0.4, 0.07);
  await c.faire(480, (k) => ((p.y = mix(S, -H() * 0.3, k)), (p.ecrase = 0.14)), entre);
  await Promise.all(autres.map((a) => c.faire(420, (k) => (a.y = mix(S, S + t * 4, k)), entre)));
}

// ——— La bataille de neige ———

const NEIGEUX: Id[] = ["ours", "nain", "gobelin", "chat", "parrain", "coureur"];
/** On ramasse la neige posée sur l'affiche : quelqu'un répond. */
export async function neige(c: Scene) {
  const t = T() * (ordi() ? 1 : 0.95);
  const S = H() + (ordi() ? 10 : -34);
  c.voiler("linear-gradient(rgb(70 92 130 / .1),rgb(70 92 130 / .5))", 400);
  const eux = await Promise.all(NEIGEUX.map((id) => c.figurine(id, { taille: t, y: S + t * 4, vu: false })));
  const banc = c.poser(el("banc", '<svg viewBox="0 0 1200 160" preserveAspectRatio="none" aria-hidden="true"><path d="M0 74Q120 20 260 60T540 44T820 62T1060 34T1200 66V160H0z" fill="#fff"/><path d="M0 104Q160 60 330 94T700 82T1200 100V160H0z" fill="#dfe9f6"/></svg>'));
  const score = c.poser(el("score", "<b>0</b><span>touché</span>"));
  await c.faire(400, (k) => (banc.style.translate = `0 ${100 * (1 - k)}%`), elastique);
  let touches = 0;
  let recues = 0;
  const debut = maintenant();
  const DUREE = 20;
  const places = ordi() ? [0.2, 0.35, 0.5, 0.65, 0.8, 0.92] : [0.18, 0.4, 0.62, 0.84];
  const prises = new Map<number, Acteur>();
  const sonnes = new Set<Acteur>();
  const boule = (taille: number) => {
    const b = c.poser(el("boule", "", "img"));
    b.src = "images/boule-de-neige.webp";
    b.alt = "";
    b.style.width = `${taille}px`;
    b.style.transform = "translate(-999px,0)"; // pas encore lancée
    return b;
  };
  const poser = (b: HTMLElement, x: number, y: number, s: number, a: number) => (b.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) rotate(${a}deg) scale(${s})`);

  /** Une boule sur la vitre : elle coule, et le doigt l'essuie. */
  const ecraser = (x: number, y: number, l = ordi() ? hasard(170, 270) : hasard(120, 180)) => {
    const e = c.poser(el("eclat", `<img src="images/eclat-${choisir([1, 2])}.webp" alt="" style="rotate:${hasard(-40, 40)}deg">`));
    e.style.cssText = `left:${x - l / 2}px;top:${y - l / 2}px;width:${l}px;height:${l}px`;
    son("pose");
    note(180, 0, 0.14, 0.24, { forme: "sawtooth", vers: 60, filtre: [700, 200] });
    recues++;
    let v = 0;
    aCote(
      c.faire(5200, (k, dt) => {
        v += 26 * dt;
        e.style.translate = `0 ${(v * k * 9).toFixed(1)}px`;
        e.style.opacity = `${Math.min(1, (1 - k) * 2.6)}`;
      }).then(() => e.remove()),
    );
    return e;
  };
  c.ecouter(window, "pointermove", (e) => {
    for (const x of document.querySelectorAll<HTMLElement>(".eclat")) {
      const r = x.getBoundingClientRect();
      if (Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) < r.width * 0.42) {
        for (let i = 0; i < 5; i++) grain({ x: e.clientX, y: e.clientY, vx: hasard(-140, 140), vy: hasard(-80, 80), g: 400, r: hasard(3, 8), vie: 0.5 });
        x.remove();
      }
    }
  });
  // Lancer : une boule part du bas de l'écran vers le doigt, et rapetisse en s'éloignant.
  let feu = 0;
  c.ecouter(window, "pointerdown", (e) => {
    if ((e.target as Element).closest(".bi-choix")) return;
    if (maintenant() - feu < 0.16 || maintenant() - debut > DUREE) return;
    feu = maintenant();
    const b = boule(120);
    const { clientX: x, clientY: y } = e;
    const x0 = mix(L() / 2, x, 0.4);
    glisse(500, 260, 0.2, 0.05);
    aCote(
      c.faire(270, (k) => poser(b, mix(x0, x, k), mix(H() + 60, y, k) - arc(k) * 70, mix(1.2, 0.42, k), k * 300)).then(() => {
        b.remove();
        for (let i = 0; i < 12; i++) grain({ x, y, vx: hasard(-220, 220), vy: hasard(-240, 60), g: 700, r: hasard(4, 11), vie: hasard(0.3, 0.7) });
        const a = [...prises.values()].find((q) => !sonnes.has(q) && Math.abs(q.x - x) < t * 0.95 && y > q.haut() - 14 && y < S);
        if (!a) return son("tic");
        touches++;
        sonnes.add(a);
        score.innerHTML = `<b>${touches}</b><span>${touches > 1 ? "touchés" : "touché"}</span>`;
        score.classList.remove("saute");
        void score.offsetWidth;
        score.classList.add("saute");
        a.taire();
        a.humeur = "ko";
        son("tampon");
        note(700, 0, 0.1, 0.16, { forme: "triangle", vers: 1100 });
        aCote(c.faire(300, (k) => ((a.flash = 0.8 * (1 - k)), (a.ecrase = -0.3 * arc(k)), (a.penche = 0.25 * arc(k)))));
      }),
    );
  });
  // Une boule ratée ne doit pas ouvrir ce qu'il y a derrière. Le menu, lui, marche toujours.
  c.ecouter(
    window,
    "click",
    (e) => {
      if ((e.target as Element).closest("nav,header.haut,.bi-dessus")) return;
      e.preventDefault();
      e.stopPropagation();
    },
    true,
  );
  const MOTS = ["Raté.", "Dans ta tête.", "Trop lent.", "T'as froid ?", "Prends ça."];
  /** Un tour : il sort de la neige, vise, lance, se cache. */
  const sortir = async (a: Acteur) => {
    const libres = places.map((_, i) => i).filter((i) => !prises.has(i));
    if (!libres.length) return;
    const i = choisir(libres);
    prises.set(i, a);
    a.x = L() * places[i];
    a.angle = (0.5 - places[i]) * 0.5;
    a.vu = true;
    a.humeur = "malicieux";
    const cache = S + t * 1.2;
    const sorti = S - t * (ordi() ? 0.2 : 0.1);
    try {
      await c.faire(240, (k) => (a.y = mix(cache + t * 2.4, sorti, k)), elastique);
      await c.attendre((ordi() ? hasard(420, 900) : hasard(750, 1300)) - Math.min(300, (maintenant() - debut) * 14));
      if (!sonnes.has(a)) {
        a.humeur = "effort";
        await c.faire(130, (k) => (a.ecrase = -0.14 * k));
        a.ecrase = 0;
        const b = boule(90);
        const x = hasard(L() * 0.15, L() * 0.85);
        const y = hasard(H() * 0.12, H() * 0.6);
        const x0 = a.x;
        const y0 = a.haut();
        aCote(c.faire(430, (k) => poser(b, mix(x0, x, k), mix(y0, y, k) - arc(k) * 90, mix(0.4, 2.1, entre(k)), k * 400)).then(() => (b.remove(), ecraser(x, y))));
        a.humeur = "rire";
        if (Math.random() < 0.4) a.dire(choisir(MOTS));
        await c.attendre(520);
      } else await c.attendre(500);
      a.taire();
      const y = a.y;
      await c.faire(220, (k) => (a.y = mix(y, cache + t * 2.4, k)), entre);
    } finally {
      prises.delete(i);
      sonnes.delete(a);
      a.vu = false;
    }
  };
  const boucles = eux.slice(0, ordi() ? 5 : 4).map(async (a, i) => {
    await c.attendre(i * 420);
    while (maintenant() - debut < DUREE - 1) {
      await sortir(a);
      await c.attendre(hasard(150, 700));
    }
  });
  await Promise.all(boucles);
  // La fin : toute la neige du toit d'un coup.
  const tout = c.poser(el("avalanche", '<svg viewBox="0 0 1200 120" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0H1200V66Q1100 120 980 74T720 86T470 70T220 92T0 60z" fill="#fff"/></svg>'));
  note(70, 0, 1, 0.3, { forme: "sawtooth", vers: 40, filtre: [160, 90] });
  await c.faire(620, (k) => (tout.style.translate = `0 ${-112 * (1 - k)}%`), entre);
  son("fracas");
  tout.append(el("bilan", `<b>${touches}</b><span>touchés</span><b>${recues}</b><span>reçues</span>`));
  await c.attendre(700);
  const o = eux[0];
  Object.assign(o, { vu: true, x: L() / 2, y: H() + t * 4, angle: 0, humeur: touches > recues ? "boude" : "rire", penche: 0, ecrase: 0, taille: t * 1.15 });
  banc.remove();
  const pied = H() + t * 0.35;
  await c.faire(420, (k) => (o.y = mix(H() + t * 4, pied, k)), elastique);
  o.dire(touches > recues ? "On n'avait pas dit « commencé »." : "Encore ?");
  await c.attendre(2400);
  o.taire();
  await c.faire(500, (k) => ((tout.style.translate = `0 ${112 * k}%`), (o.y = mix(pied, H() * 1.7, k))), entre);
}

// ——— Après trois défaites ———

type Mot = [Id, string, Acteur["humeur"]];
const CONDOLEANCES: Mot[] = [
  ["ours", "Un petit streaaam ? Ça va passer.", "attendri"],
  ["parrain", "Donne-moi un nom.", "colere"],
  ["controleur", "Les défaites ne sont pas déductibles.", "blase"],
  ["coureur", "On a eu une offre pour toi. Un sandwich.", "gene"],
  ["gobelin", "T'as essayé d'avoir une tour ?", "malicieux"],
  ["nain", "Le pire, c'est qu'on a tout vu.", "fourire"],
];
/** Tout le monde défile devant la figurine qui vient de perdre. */
export async function condoleances(c: Scene) {
  const t = T() * 0.86;
  const S = sol();
  const moi = await c.figurine(figurine, { taille: t, x: L() * (ordi() ? 0.62 : 0.68), y: S + t * 4, angle: -0.5, humeur: "larmes" });
  await c.faire(420, (k) => (moi.y = mix(S + t * 4, S, k)), elastique);
  const ruban = c.poser(el("ruban", "0 – 3"));
  void ruban;
  note(196, 0, 0.7, 0.12, { forme: "triangle" });
  note(185, 0.7, 0.7, 0.12, { forme: "triangle" });
  note(174.6, 1.4, 1.1, 0.12, { forme: "triangle" });
  await c.attendre(900);
  const place = moi.x - t * 2.1;
  const liste = CONDOLEANCES.filter(([id]) => id !== figurine);
  // Le suivant se met en route pendant que l'autre parle.
  const file = await Promise.all(liste.slice(0, 5).map(([id], i) => c.figurine(id, { taille: t, x: -t * 1.6 * (i + 1), y: S })));
  for (const [i, a] of file.entries()) {
    const [, mot, tete] = liste[i];
    a.humeur = "triste";
    const reste = file.slice(i + 1);
    await Promise.all([a.aller(place, ordi() ? 520 : 300, 10), ...reste.map((b, j) => b.aller(place - t * 2.1 * (j + 1) - (ordi() ? 0 : t), ordi() ? 520 : 300, 10))]);
    aCote(a.tourner(0.5, 160));
    a.humeur = tete;
    a.dire(mot);
    moi.humeur = i < 2 ? "larmes" : i < 4 ? "decu" : "sceptique";
    await c.attendre(900 + mot.length * 34);
    a.taire();
    // Il passe derrière et s'en va.
    c.ranger3D();
    aCote(a.aller(L() + t * 2, ordi() ? 720 : 420, 13).then(() => a.partir()));
    await c.attendre(180);
  }
  await c.attendre(700);
  moi.humeur = "defi";
  await moi.tourner(0, 200);
  moi.dire("Encore une.");
  son("valider");
  const b = trouver(".ticket a.bouton");
  if (b) {
    c.style(b, { scale: "1" });
    await c.faire(1700, (k) => (b.style.scale = `${1 + 0.14 * Math.abs(Math.sin(k * 9.4))}`));
  } else await c.attendre(1500);
  moi.taire();
  await c.faire(380, (k) => (moi.y = mix(S, S + t * 4, k)), entre);
}

/** Cinq victoires de suite : le tapis rouge, avec des fans plus ou moins sincères. */
export async function tapis(c: Scene) {
  const t = T() * 0.8;
  const S = sol() - (ordi() ? 6 : 4);
  c.voiler("radial-gradient(ellipse at 50% 88%,rgb(24 10 34 / .28),rgb(16 8 28 / .72))", 500);
  const h = t * 0.95;
  const haut = S - t * 0.52;
  const rouge = c.poser(el("tapis"), c.fond);
  Object.assign(rouge.style, { top: `${haut}px`, height: `${h}px` });
  const rouleau = c.poser(el("rouleau", '<img src="images/rouleau.webp" alt="">'), c.fond);
  Object.assign(rouleau.style, { top: `${haut - h * 0.79}px`, width: `${h * 1.55}px` });
  const ids = TOUTES.filter((x) => x !== figurine).slice(0, ordi() ? 8 : 5);
  const fans = await Promise.all(ids.map((id, i) => c.figurine(id, { taille: t * 0.84, x: L() * ((i + 0.5) / ids.length), y: S - t * 0.52 + t * 4 + 300, humeur: "boude", angle: -0.2 })));
  const moi = await c.figurine(figurine, { taille: t * 1.05, x: -t * 1.5, y: S + t * 0.12, angle: 1, humeur: "fier" });
  await Promise.all([c.faire(1300, (k) => {
    const x = k * (L() + h);
    rouge.style.clipPath = `inset(0 ${Math.max(0, L() - x)}px 0 0)`;
    // Le rouleau maigrit en se déroulant.
    rouleau.style.transform = `translateX(${x - h * 0.78}px) scale(${1 - k * 0.35})`;
  }, doux), ...fans.map((a, i) => c.attendre(200 + i * 80).then(() => c.faire(380, (k) => (a.y = mix(S + t * 4, S - t * 0.52, k)), elastique)))]);
  c.ranger3D();
  const MOTS: Partial<Record<Id, string>> = { gobelin: "C'est ma couronne.", parrain: "C'était acheté.", ours: "Un petit streaaam ?", gorille: "Respect.", coureur: "Je l'avais repéré.", nain: "Contrôle antidopage !", chat: "Habibooo", durag: "J'avais parié sur lui." };
  let flash = 0;
  const flashs = c.toujours((dt) => {
    flash -= dt;
    if (flash > 0 || calme()) return;
    flash = hasard(0.36, 0.8); // moins de trois éclairs par seconde
    const f = c.poser(el("flash"));
    Object.assign(f.style, { left: `${hasard(0, L())}px`, top: `${S - hasard(t, t * 3)}px` });
    note(5200, 0, 0.03, 0.05, { forme: "square", filtre: [6000] });
    aCote(c.attendre(180).then(() => f.remove()));
  });
  son("gagnants");
  const dits = new Set<Acteur>();
  const suivre = c.toujours(() => {
    for (const a of fans) {
      a.angle = borne((moi.x - a.x) / 300, -0.9, 0.9);
      if (!dits.has(a) && Math.abs(moi.x - a.x) < t * 0.5) {
        dits.add(a);
        a.humeur = a.id === "gobelin" ? "colere" : a.id === "parrain" ? "suspicieux" : "emerveille";
        for (const b of fans) b.taire();
        if (ordi() ? dits.size % 2 : true) a.dire(MOTS[a.id] ?? "Bravo.");
        aCote(a.sauter(t * 0.3, 260));
      }
    }
  });
  await moi.aller(L() * 0.5, ordi() ? 210 : 88, 7);
  await moi.tourner(0, 200);
  moi.humeur = "clin";
  papiers(L() * 0.2, S - t * 2.6, 40);
  papiers(L() * 0.8, S - t * 2.6, 40);
  moi.dire("Cinq.");
  son("victoire");
  await c.attendre(1800);
  moi.taire();
  moi.humeur = "fier";
  await moi.aller(L() + t * 1.6, ordi() ? 300 : 130, 8);
  suivre();
  flashs();
  await Promise.all(fans.map((a) => c.faire(380, (k) => (a.y = mix(S - t * 0.52, S + t * 4, k)), entre)));
}

// ——— L'apparition ———

/** Une fois sur mille : quelque chose d'énorme passe derrière la page. Personne ne sait ce que c'est, et le site non plus. */
export async function apparition(c: Scene) {
  attenuer("secrets", true);
  c.ensuite(() => attenuer("secrets", false));
  const root = document.documentElement;
  root.dataset.ombre = "";
  c.ensuite(() => delete root.dataset.ombre);
  await c.attendre(1400);
  const m = el("bete", '<svg viewBox="0 0 900 900" aria-hidden="true"><path d="M150 900C120 700 90 560 150 420C190 320 170 250 215 170C240 125 268 160 292 205C360 150 540 150 610 205C634 160 664 125 688 170C735 250 712 320 752 420C812 560 780 700 752 900Z"/></svg><b></b><b></b>');
  document.body.append(m);
  c.ensuite(() => m.remove());
  const l = Math.max(L() * 0.95, H() * 0.85);
  m.style.width = `${l}px`;
  const pasN = ordi() ? 7 : 5;
  let p = 0;
  for (let i = 0; i < pasN; i++) {
    const de = p;
    p = (i + 1) / pasN;
    await c.faire(900, (k) => {
      const x = mix(L() + 40, -l - 40, mix(de, p, doux(k)));
      m.style.transform = `translate(${x}px,${-arc(k) * 34}px) rotate(${Math.sin((i + k) * Math.PI) * 1.6}deg)`;
    });
    note(52, 0, 0.7, 0.55, { vers: 26 });
    note(90, 0, 0.3, 0.2, { forme: "triangle", vers: 40 });
    secouer(c, mix(L(), 0, p), H(), 0.55);
    if (i === Math.floor(pasN / 2)) {
      // Il s'arrête, et regarde.
      await c.attendre(500);
      m.classList.add("regarde");
      await c.attendre(1700);
      m.classList.remove("regarde");
      await c.attendre(350);
    } else await c.attendre(330);
  }
  delete root.dataset.ombre;
  m.remove();
  await c.attendre(700);
  const t = T() * 0.9;
  const S = sol();
  const [a, b] = await Promise.all([c.figurine("nain", { taille: t, x: L() * (ordi() ? 0.42 : 0.27), y: S + t * 4, angle: 0.4, humeur: "choque" }), c.figurine("durag", { taille: t, x: L() * (ordi() ? 0.58 : 0.74), y: S + t * 4, angle: -0.4, humeur: "suspicieux" })]);
  await Promise.all([a, b].map((q) => c.faire(380, (k) => (q.y = mix(S + t * 4, S, k)), elastique)));
  a.dire("T'as vu ?");
  await c.attendre(1300);
  a.taire();
  b.dire("Vu quoi ?");
  await c.attendre(1400);
  b.taire();
  await b.tourner(0, 160);
  b.dire("Et toi ?");
  const r = await demander(c, ["J'ai vu", "J'ai rien vu"], L() / 2, S - t * 0.8);
  b.taire();
  a.humeur = r === "J'ai vu" ? "emerveille" : "decu";
  b.humeur = r === "J'ai vu" ? "blase" : "clin";
  const f = c.poser(el("temoin", `<small>Témoignage · ${direHeure()}</small><p>${r === "J'ai vu" ? "« C'était grand. Ça regardait. »" : "« Il ne s'est rien passé. »"}</p><b>${r === "J'ai vu" ? "Peu crédible" : "Complice"}</b>`));
  son("carte");
  await c.faire(300, (k) => (f.style.scale = `${0.6 + 0.4 * k}`), elastique);
  await c.attendre(500);
  f.classList.add("tamponne");
  son("tampon");
  await c.attendre(2300);
  f.remove();
  await Promise.all([a, b].map((q) => c.faire(380, (k) => (q.y = mix(S, S + t * 4, k)), entre)));
}

// ——— Le panier de têtes ———

/** On secoue la tête du logo : elle tombe, et les autres avec. Elles roulent, on les lance. */
export async function tetes(c: Scene) {
  const logo = trouver(".logo .logo-bande") ?? trouver(".logo")!;
  const r = logo.getBoundingClientRect();
  c.absent(logo);
  const R = ordi() ? 58 : 38;
  type Balle = { e: HTMLElement; x: number; y: number; vx: number; vy: number; a: number; va: number; tenue: boolean; lancee: boolean; dedans: boolean; id: string };
  const balles: Balle[] = [];
  const naitre = (id: string, x: number, y: number, vx: number) => {
    const e = c.poser(el("tete-balle", "", "img"));
    e.src = `bande/tetes/${id}-2x.webp`;
    e.alt = "";
    e.draggable = false;
    e.style.width = `${R * 2.3}px`;
    const b: Balle = { e, x, y, vx, vy: -160, a: 0, va: vx * 0.02, tenue: false, lancee: false, dedans: false, id };
    e.addEventListener("pointerdown", (ev) => {
      ev.preventDefault();
      e.setPointerCapture(ev.pointerId);
      b.tenue = b.lancee = true;
      doigt = { x: ev.clientX, y: ev.clientY, vx: 0, vy: 0, t: ev.timeStamp };
      note(500 + balles.indexOf(b) * 60, 0, 0.08, 0.1, { forme: "triangle", vers: 800 });
    });
    e.addEventListener("pointermove", (ev) => {
      if (!b.tenue) return;
      const dt = Math.max(1, ev.timeStamp - doigt.t) / 1000;
      doigt = { x: ev.clientX, y: ev.clientY, vx: mix(doigt.vx, (ev.clientX - doigt.x) / dt, 0.4), vy: mix(doigt.vy, (ev.clientY - doigt.y) / dt, 0.4), t: ev.timeStamp };
    });
    const lacher = () => {
      if (!b.tenue) return;
      b.tenue = false;
      b.vx = borne(doigt.vx, -2200, 2200);
      b.vy = borne(doigt.vy, -2400, 2400);
      b.va = b.vx * 0.02;
      derniere = maintenant();
    };
    e.addEventListener("pointerup", lacher);
    e.addEventListener("pointercancel", lacher);
    balles.push(b);
  };
  let doigt = { x: 0, y: 0, vx: 0, vy: 0, t: 0 };
  let derniere = maintenant();
  // Le panier, en deux couches : une tête qui rentre passe entre les deux.
  const bl = R * 4.6;
  const bh = (bl * 440) / 480;
  const bx = L() * (ordi() ? 0.8 : 0.74);
  const by = H() * 0.36;
  for (const n of ["panier", "panier-devant"]) {
    const but = c.poser(el(n, `<img src="images/${n}.webp" alt="">`));
    Object.assign(but.style, { left: `${bx - bl / 2}px`, top: `${by - bh * 0.29}px`, width: `${bl}px` });
  }
  const score = c.poser(el("score", "<b>0</b><span>panier</span>"));
  let paniers = 0;
  const terre = () => (ordi() ? H() - 8 : H() - 92);
  const secoue = c.toujours((dt) => {
    for (let s = 0; s < 2; s++) {
      const d = dt / 2;
      for (const b of balles) {
        if (b.tenue) {
          b.vx = (doigt.x - b.x) * 18;
          b.vy = (doigt.y - b.y) * 18;
        } else b.vy += 2100 * d;
        const y0 = b.y;
        b.x += b.vx * d;
        b.y += b.vy * d;
        b.a += b.va * d;
        // Le filet la retient au passage.
        if (b.dedans) {
          b.vy = Math.min(b.vy, 520);
          b.x += (bx - b.x) * 6 * d;
          if (b.tenue || b.y > by + bh * 0.75) b.dedans = false;
        }
        if (b.lancee && !b.tenue && y0 < by && b.y >= by && b.vy > 0 && Math.abs(b.x - bx) < bl * 0.3) {
          paniers++;
          score.innerHTML = `<b>${paniers}</b><span>${paniers > 1 ? "paniers" : "panier"}</span>`;
          b.dedans = true;
          son("revele");
          papiers(bx, by + 20, 26, 260);
          b.vx = (bx - b.x) * 3;
          b.vy *= 0.45;
        }
        if (b.x < R || b.x > L() - R) {
          b.vx *= -0.7;
          b.x = borne(b.x, R, L() - R);
        }
        if (b.y < R && b.vy < 0) b.vy *= -0.6;
        const S = terre() - R;
        if (b.y > S) {
          if (b.vy > 260) {
            son("pose");
            poussiere(b.x, S + R, 4, 90);
          }
          b.y = S;
          b.vy *= -0.55;
          if (Math.abs(b.vy) < 50) b.vy = 0;
          b.vx *= 1 - 1.6 * d;
          b.va = (b.vx / R) * 57;
        }
      }
      for (let i = 0; i < balles.length; i++)
        for (let j = i + 1; j < balles.length; j++) {
          const a = balles[i];
          const b = balles[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const n = Math.hypot(dx, dy) || 1;
          if (n > R * 2) continue;
          const ux = dx / n;
          const uy = dy / n;
          const e = (R * 2 - n) / 2;
          a.x -= ux * e;
          a.y -= uy * e;
          b.x += ux * e;
          b.y += uy * e;
          const v = (b.vx - a.vx) * ux + (b.vy - a.vy) * uy;
          if (v < 0) {
            a.vx += ux * v * 0.9;
            a.vy += uy * v * 0.9;
            b.vx -= ux * v * 0.9;
            b.vy -= uy * v * 0.9;
          }
        }
    }
    for (const b of balles) b.e.style.transform = `translate(${b.x - R * 1.15}px,${b.y - R * 1.15}px) rotate(${b.a}deg)`;
    for (const b of balles) b.e.style.zIndex = b.dedans ? "1" : "3";
  });
  const x0 = r.left + r.width / 2;
  const y0 = r.top + r.height / 2;
  for (const [i, id] of ["nain", ...TOUTES.filter((x) => x !== "nain")].entries()) {
    naitre(id, x0 + i, y0, ordi() ? hasard(140, 900) : hasard(30, 170));
    note(400 + i * 70, 0, 0.1, 0.1, { forme: "triangle", vers: 250 });
    await c.attendre(i ? 170 : 700);
  }
  derniere = maintenant();
  // On joue tant qu'on veut ; sans rien toucher pendant sept secondes, elles rentrent.
  await c.geste<true>(90000, (ok) => {
    c.toujours(() => {
      if (balles.some((b) => b.tenue)) derniere = maintenant();
      if (maintenant() - derniere > 7) ok(true);
    });
  });
  secoue();
  const de = balles.map((b) => ({ x: b.x, y: b.y, a: b.a }));
  for (const [i, b] of balles.entries()) {
    aCote(
      c.attendre((balles.length - 1 - i) * 90).then(() =>
        c.faire(420, (k) => {
          const s = mix(1, 0.4, k);
          b.e.style.transform = `translate(${mix(de[i].x, x0, k) - R * 1.15}px,${mix(de[i].y, y0, k) - arc(k) * 120 - R * 1.15}px) rotate(${mix(de[i].a, Math.round(de[i].a / 360) * 360, k)}deg) scale(${s})`;
          if (k === 1) {
            b.e.remove();
            note(700, 0, 0.06, 0.1, { forme: "triangle", vers: 500 });
          }
        }, doux),
      ),
    );
  }
  await c.attendre(balles.length * 90 + 500);
}

// ——— Le Chat et la souris (ordinateur) ———

/** On secoue la souris : le Chat la prend pour une vraie. */
export async function souris(c: Scene) {
  const t = T() * 0.9;
  const S = sol();
  let mx = L() * 0.6;
  let my = H() * 0.4;
  let geste = maintenant();
  c.ecouter(window, "pointermove", (e) => {
    if (Math.hypot(e.clientX - mx, e.clientY - my) > 3) geste = maintenant();
    mx = e.clientX;
    my = e.clientY;
  });
  const chat = await c.figurine("chat", { taille: t, x: L() * 0.35, y: S + t * 4, humeur: "malicieux" });
  await c.faire(300, (k) => (chat.y = mix(S + t * 4, S - 0, k)), elastique);
  let saute = false;
  const guette = c.toujours(() => {
    if (saute) return;
    chat.angle += (borne((mx - chat.x) / 260, -1.1, 1.1) - chat.angle) * 0.15;
    // Il se tapit et remue avant de bondir.
    const attente = maintenant() - geste;
    chat.ecrase = attente > 0.25 ? -0.18 + Math.sin(maintenant() * 26) * 0.02 : 0;
    chat.penche = attente > 0.25 ? Math.sin(maintenant() * 26) * 0.05 : 0;
    chat.humeur = attente > 0.25 ? "concentre" : "malicieux";
  });
  const RATES = ["Habiboo ?", "Habiboo !", "…boo."];
  for (let essai = 0; essai < 6; essai++) {
    await c.geste<true>(2600, (ok) => c.toujours(() => maintenant() - geste > 0.75 && ok(true)));
    saute = true;
    const x0 = chat.x;
    const vx = mx;
    const vy = my;
    chat.humeur = "victoire";
    chat.angle = Math.sign(vx - x0) * 0.9;
    glisse(400, 1100, 0.25, 0.07);
    const haut = Math.max(60, S - vy - t * 1.6);
    await c.faire(520, (k) => {
      chat.x = mix(x0, vx, Math.min(1, k * 1.05));
      chat.y = S - Math.sin(Math.min(1, k) * Math.PI * 0.5) * haut;
      chat.ecrase = 0.12;
      chat.jA = 0.7;
      chat.jB = -0.7;
    }, sort);
    const pris = Math.hypot(mx - chat.x, my - (chat.y - t * 1.6)) < t * 1.15;
    if (pris) {
      guette();
      son("carte");
      document.documentElement.dataset.sansSouris = "";
      c.ensuite(() => delete document.documentElement.dataset.sansSouris);
      const f = c.poser(el("fleche", '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 2l15 12-7 1 4 7-3 1.6-4-7-5 5z" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/></svg>'));
      const porte = c.toujours(() => (f.style.transform = `translate(${chat.x + Math.sin(chat.angle) * t * 0.5 - 14}px,${chat.y - t * 1.75}px) rotate(80deg)`));
      const y0 = chat.y;
      await c.faire(320, (k) => (chat.y = mix(y0, S, k)), entre);
      chat.jA = chat.jB = chat.ecrase = 0;
      poussiere(chat.x, S, 10);
      await chat.tourner(0, 160);
      chat.humeur = "fier";
      chat.dire("Habiboo.");
      await c.attendre(1300);
      chat.taire();
      await chat.aller(chat.x + (chat.x > L() / 2 ? -260 : 260), 380, 12);
      await chat.tourner(0, 160);
      chat.humeur = "attendri";
      chat.dire("Tu la veux ?");
      const r = await demander(c, ["Oui", "Garde-la"], chat.x, S - t * 0.8, 8000);
      void r;
      // On répond avec une souris qu'on ne voit plus : il la rend de toute façon.
      chat.taire();
      porte();
      const [fx, fy] = [chat.x, chat.y - t * 1.75];
      son("entree");
      await c.faire(420, (k) => (f.style.transform = `translate(${mix(fx, mx, k)}px,${mix(fy, my, k) - arc(k) * 120}px) rotate(${80 * (1 - k)}deg)`), doux);
      f.remove();
      delete document.documentElement.dataset.sansSouris;
      chat.humeur = "clin";
      await c.attendre(700);
      break;
    }
    const y1 = chat.y;
    await c.faire(340, (k) => (chat.y = mix(y1, S, k)), entre);
    chat.jA = chat.jB = 0;
    son("pose");
    poussiere(chat.x, S, 10);
    chat.humeur = "decu";
    chat.dire(RATES[essai % 3]);
    await c.attendre(800);
    chat.taire();
    chat.ecrase = 0;
    saute = false;
    geste = maintenant();
  }
  await chat.aller(chat.x > L() / 2 ? L() + 160 : -160, 520, 15);
}

// ——— Ne pas toucher ———

/** Un deuxième bouton, rouge, avec une pancarte. Y toucher ne déclenche rien. Tout le monde regarde, c'est pire. */
export async function rouge(c: Scene) {
  const bi = trouver(".bi")!;
  const r = bi.getBoundingClientRect();
  const l = r.width * (ordi() ? 0.86 : 0.95);
  const x = ordi() ? r.right + l * 0.75 : Math.max(l * 0.6, r.left - l * 0.95);
  const y = ordi() ? r.top + r.height * 0.75 : r.top + r.height * 0.4;
  const b = c.poser(el("interdit", '<img class="leve" src="images/bouton-rouge.webp" alt=""><img class="bas" src="images/bouton-rouge-bas.webp" alt=""><span class="pancarte mini"><span>Ne pas toucher</span></span>', "button"));
  b.type = "button";
  b.dataset.son = "aucun";
  b.setAttribute("aria-label", "Ne pas toucher");
  Object.assign(b.style, { width: `${l}px`, left: `${x - l / 2}px`, top: `${y - l * 0.42}px` });
  son("tampon");
  poussiere(x, y + l * 0.3, 14);
  await c.faire(340, (k) => (b.style.scale = `${k}`), elastique);
  const presse = await c.geste<true>(14000, (ok) => {
    b.onpointerdown = () => b.classList.add("presse");
    b.onclick = () => ok(true);
  });
  b.classList.remove("presse");
  if (!presse) {
    // On a obéi. C'est rare : il est vexé.
    const p = b.querySelector(".pancarte span")!;
    p.textContent = "Vraiment ?";
    son("tic");
    await c.attendre(2500);
    await c.faire(300, (k) => (b.style.scale = `${1 - k}`), entre);
    return;
  }
  note(120, 0, 0.1, 0.3, { forme: "triangle", vers: 70 });
  attenuer("secrets", true);
  c.ensuite(() => attenuer("secrets", false));
  await c.attendre(700);
  c.voiler("rgb(12 14 24 / .5)", 1600);
  const n = ordi() ? 9 : 5;
  const rangs = ordi() ? [TOUTES] : [TOUTES.slice(5), TOUTES.slice(0, 5)];
  const t = ordi() ? Math.min(T() * 1.05, L() / 13.5) : Math.min(L() / 5.9, H() * 0.105);
  const pied = (j: number) => H() + t * (ordi() ? 0.85 : 1.05) - (rangs.length - 1 - j) * t * 2.05;
  const eux = await Promise.all(
    rangs.flatMap((rg, j) => rg.map((id, i) => c.figurine(id, { taille: t * (rangs.length > 1 && !j ? 0.94 : 1), x: L() * ((i + 0.5) / rg.length) * (ordi() ? 0.9 : 1) + (ordi() ? L() * 0.05 : 0), y: pied(j) + H() * 0.55, humeur: (["decu", "blase", "sceptique"] as const)[i % 3] }))),
  );
  void n;
  c.ranger3D();
  const la = eux.map((a) => a.y - H() * 0.55);
  let mx = L() / 2;
  c.ecouter(window, "pointermove", (e) => (mx = e.clientX));
  c.ecouter(window, "pointerdown", (e) => (mx = e.clientX));
  const suivre = c.toujours((dt) => {
    for (const a of eux) a.angle += (borne((mx - a.x) / 380, -0.75, 0.75) - a.angle) * Math.min(1, dt * 5);
  });
  await c.faire(2200, (k) => eux.forEach((a, i) => (a.y = la[i] + H() * 0.55 * (1 - doux(borne(k * 1.5 - (i % 5) * 0.08, 0, 1))))));
  await c.attendre(3600);
  // Le silence dure. Quelqu'un tousse.
  note(300, 0, 0.08, 0.16, { forme: "sawtooth", vers: 180, filtre: [900, 500] });
  note(280, 0.14, 0.1, 0.16, { forme: "sawtooth", vers: 160, filtre: [800, 400] });
  await c.attendre(1500);
  const chef = eux.find((a) => a.id === "parrain") ?? eux[0];
  chef.dire("C'était écrit.");
  await c.attendre(2200);
  chef.taire();
  const ordre = eux.map((_, i) => i).sort(() => Math.random() - 0.5);
  const dernier = eux.findIndex((a) => a.id === "gobelin");
  for (const i of ordre.filter((x) => x !== dernier)) {
    aCote(c.faire(700, (k) => (eux[i].y = mix(la[i], la[i] + H() * 0.6, k)), entre));
    await c.attendre(170);
  }
  await c.attendre(1500);
  const g = eux[dernier];
  g.humeur = "malicieux";
  g.dire("Il fait quoi, sinon ?");
  await c.attendre(1700);
  g.taire();
  await c.faire(400, (k) => (g.y = mix(la[dernier], la[dernier] + H() * 0.6, k)), entre);
  suivre();
  b.querySelector(".pancarte span")!.textContent = "Bravo";
  await c.attendre(1300);
  await c.faire(300, (k) => (b.style.scale = `${1 - k}`), entre);
}

// ——— Pile ou face ———

let manies = 0;
/** On garde le doigt sur ses Minax : la pièce saute. De quoi trancher n'importe quel débat. */
export async function piece(c: Scene) {
  const s = trouver(".solde")!;
  const p0 = trouver(".piece", s) ?? s;
  const r = p0.getBoundingClientRect();
  const x0 = r.left + r.width / 2;
  const y0 = r.top + r.height / 2;
  c.absent(p0);
  const l = Math.min(L() * 0.5, 250);
  const e = c.poser(el("jeton", '<img src="images/piece.webp" alt=""><img src="images/piece-pile.webp" alt=""><i></i>'));
  e.style.width = e.style.height = `${l}px`;
  c.voiler("rgb(20 22 34 / .45)", 300);
  const poser = (x: number, y: number, k: number, rx: number, rz = 0) => (e.style.transform = `translate(${x - l / 2}px,${y - l / 2}px) scale(${k}) perspective(900px) rotateX(${rx}deg) rotateZ(${rz}deg)`);
  const X = L() / 2;
  const Y = H() * 0.46;
  son("entree");
  // La troisième fois dans la maquette (une fois sur deux cents sur le site), elle reste sur la tranche.
  const tranche = ++manies % 3 === 0;
  const face = Math.random() < 0.5;
  const tours = 360 * 5 + (tranche ? 90 : face ? 0 : 180);
  await c.faire(1500, (k) => poser(mix(x0, X, Math.min(1, k * 1.3)), mix(y0, Y, k) - arc(k) * H() * 0.3, mix(r.width / l, 1, Math.min(1, k * 1.6)), tours * k));
  son(tranche ? "tic" : "tampon");
  if (tranche) {
    await c.faire(900, (k) => poser(X, Y, 1, tours + Math.sin(k * 22) * 14 * (1 - k)));
    e.classList.add("tranche");
  } else await c.faire(260, (k) => poser(X, Y - arc(k) * 18, 1, tours));
  const mot = c.poser(el("sentence", tranche ? "Sur la tranche" : face ? "Face" : "Pile"));
  mot.style.top = `${Y + (tranche ? 60 : l * 0.62)}px`;
  if (tranche) {
    son("gagnants");
    papiers(X, Y, 40);
    const n = c.poser(el("sentence petite", "Débat annulé"));
    n.style.top = `${Y + 122}px`;
    await c.attendre(900);
  }
  await c.attendre(1500);
  mot.remove();
  c.devoiler();
  e.classList.remove("tranche");
  await c.faire(500, (k) => poser(mix(X, x0, k), mix(Y, y0, k) - arc(k) * 60, mix(1, r.width / l, k), mix(tours, 360 * 7, k)), doux);
  son("valider");
}

void blocs;
