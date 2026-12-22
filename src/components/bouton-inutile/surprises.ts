import { jouerEffet as son } from "@/components/son/effets";
import { attenuer } from "@/components/son/moteur";
import type { IdAnimable } from "@/lib/figurines-animees";
import { portraitFigurine } from "@/lib/figurines";
import { habitDeSaison } from "@/components/site/periode";
import { blocs, borne, bulleA, DESSIN, Doublure, doux, elastique, el, entre, grain, grandBloc, H, hasard, L, maintenant, mix, ordi, papiers, poussiere, Scene, secouer, sol, sort, surLeBouton, T, tous, trouver } from "./scene";
import { disco, glisse, habiboo, note } from "./sons";
import type { Surprise } from "./tirage";

/** Un accompagnement que la surprise n'attend pas : coupé avec elle, sans bruit. */
const aCote = (p: Promise<unknown>) => void p.catch(() => {});
const arc = (k: number) => Math.sin(k * Math.PI);

/** Le Gorille tombe du ciel, l'affiche pend, il s'excuse, la recloue et repart d'un bond. */
async function atterrissage(c: Scene) {
  const g = await c.figurine("gorille", { taille: T() * 1.15, x: L() * 0.42, y: -40, angle: 0.25, jA: 0.5, jB: -0.5, humeur: "crie" });
  const a = grandBloc();
  const r = a?.getBoundingClientRect();
  if (r && ordi()) g.x = r.left + r.width * 0.42;
  const S = ordi() || !r ? sol() : borne(r.bottom + T() * 1.6, H() * 0.5, sol());
  glisse(900, 160, 0.55, 0.08);
  await c.faire(
    520,
    (k) => {
      g.y = mix(-40, S, k);
      g.ecrase = 0.12;
    },
    entre,
  );
  son("fracas");
  g.jA = g.jB = 0;
  g.humeur = "ko";
  poussiere(g.x, S, 26, 420);
  if (a) c.style(a, { transformOrigin: "0 0", rotate: "0deg" });
  secouer(c, g.x, S, 1.5, a ?? undefined);
  let t = 0;
  const pendule = c.toujours((dt) => {
    t += dt;
    if (a) a.style.rotate = `${(ordi() ? 6 : 9) * (1 - Math.exp(-t * 1.6) * Math.cos(t * 5.2))}deg`;
  });
  await c.faire(420, (k) => (g.ecrase = -0.42 * (1 - k)), elastique);
  await c.attendre(700);
  await g.tourner(-0.5);
  await c.attendre(350);
  g.humeur = "gene";
  g.dire("Pardon.");
  await c.attendre(1100);
  g.taire();
  await g.sauter(T() * 1.3, 430);
  pendule();
  son("tampon");
  poussiere(g.x, S, 12);
  if (a) {
    const r0 = parseFloat(a.style.rotate) || 0;
    await c.faire(480, (k) => (a.style.rotate = `${mix(r0, 0, k)}deg`), elastique);
  }
  g.humeur = "fier";
  await g.tourner(0.2);
  await c.attendre(350);
  await c.faire(140, (k) => (g.ecrase = -0.25 * k));
  glisse(220, 1100, 0.4, 0.07);
  await c.faire(
    480,
    (k) => {
      g.y = mix(S, -H() * 0.2 - 60, k);
      g.ecrase = 0.15;
    },
    entre,
  );
}

/** Des têtes du Chat sortent de tous les bords, puis lui, en énorme. */
async function habibooPartout(c: Scene) {
  const grand = await c.figurine("chat", { taille: T() * (ordi() ? 2.3 : 2), y: H() * 1.75, humeur: "rire" });
  const n = ordi() ? 16 : 12;
  const l = L();
  const h = H();
  for (let i = 0; i < n; i++) {
    const t = hasard(ordi() ? 120 : 84, ordi() ? 210 : 132);
    const u = hasard(0.06, 0.94);
    // Bas, droite, haut, gauche : où est la tête, sa rotation, et d'où elle sort.
    const [x, y, a, dx, dy] = [
      [u * l - t / 2, h - t * 0.84, 0, 0, t],
      [l - t * 0.84, u * h - t / 2, -90, t, 0],
      [u * l - t / 2, -t * 0.12, 180, 0, -t],
      [-t * 0.12, u * h - t / 2, 90, -t, 0],
    ][i % 4];
    const im = c.poser(el("bi-tete", "", "img"));
    im.src = portraitFigurine("chat", 256, habitDeSaison());
    im.alt = "";
    Object.assign(im.style, { width: `${t}px`, left: `${x}px`, top: `${y}px` });
    const p = hasard(-14, 14);
    habiboo(hasard(0.8, 1.7), 0.22);
    aCote(c.faire(340, (k) => (im.style.transform = `translate(${dx * (1 - k)}px,${dy * (1 - k)}px) rotate(${a + p * k}deg)`), elastique));
    const b = c.poser(el("bi-bulle", "Habiboo"));
    b.style.left = `${borne(x + t / 2 - b.offsetWidth / 2 - Math.sign(dx) * t * 0.75, 6, l - b.offsetWidth - 6)}px`;
    b.style.top = `${borne(y + t / 2 - 20 - Math.sign(dy) * t * 0.72, 6, h - 46)}px`;
    b.style.rotate = `${hasard(-8, 8)}deg`;
    await c.attendre(Math.max(110, 330 - i * 22));
  }
  await c.attendre(500);
  c.dessus.replaceChildren();
  const fin = h * (ordi() ? 1.22 : 1.06);
  await c.attendre(250);
  habiboo(0.62, 0.5);
  await c.faire(520, (k) => (grand.y = mix(h * 1.75, fin, k)), elastique);
  grand.dire("Habiboo", "grosse");
  secouer(c, l / 2, h, 0.7);
  await c.faire(1500, (k) => (grand.penche = Math.sin(k * 12) * 0.06));
  grand.taire();
  await c.faire(300, (k) => (grand.y = mix(fin, h * 1.8, k)), entre);
}

/** Le Rat vole la pièce du compte, le Contrôleur lui court après, la pièce revient en roulant. */
async function casse(c: Scene) {
  const s = trouver(".solde");
  const piece0 = s && trouver(".piece", s);
  const texte = s?.lastChild;
  if (!s || !piece0 || !texte) return rien(c);
  const t = T() * (ordi() ? 0.72 : 0.8);
  const bord = L() + 120;
  const [rat, ctl] = await Promise.all([c.figurine("rat", { taille: t, x: bord, angle: -1.1, humeur: "malicieux" }), c.figurine("controleur", { taille: t * 1.08, x: bord + 60, angle: -1.1, humeur: "colere" })]);
  const r = s.getBoundingClientRect();
  const rp = piece0.getBoundingClientRect();
  const y = ordi() ? r.bottom + 30 : r.bottom + t * 2.1;
  rat.y = ctl.y = y;
  const x0 = rp.left + rp.width / 2;
  const y0 = rp.top + rp.height / 2;

  // Le montant affiché : on ne remet l'ancien que si le site n'en a pas écrit un nouveau entre-temps.
  const montant = texte.textContent ?? "";
  let ecrit = montant;
  const ecrire = (m: string) => {
    if (texte.textContent === ecrit) texte.textContent = ecrit = m;
  };
  c.ensuite(() => ecrire(montant));

  await rat.aller(x0 + t * 1.25, ordi() ? 620 : 360, 17);
  await rat.tourner(-0.4, 120);
  const piece = c.poser(el("piece", "M", "span"));
  Object.assign(piece.style, { position: "absolute", left: "0", top: "0", fontSize: `${t * 0.42}px` });
  const poser = (x: number, yy: number, a = 0) => (piece.style.transform = `translate(${x - t * 0.35}px,${yy - t * 0.35}px) rotate(${a}deg)`);
  const enMain = () => [rat.x + Math.sign(rat.angle) * t * 0.55, rat.y - t * 1.05] as const;
  son("pose");
  const revoir = c.absent(piece0);
  aCote(rat.sauter(t * 0.4, 300));
  await c.faire(260, (k) => {
    const [x, yy] = enMain();
    poser(mix(x0, x, k), mix(y0, yy, k) - arc(k) * 30);
  });
  const total = Number(montant.replace(/\D/g, ""));
  for (let i = 0; i <= 8; i++) {
    ecrire(String(Math.round(total * (1 - i / 8))));
    son("tic");
    await c.attendre(45);
  }
  const porte = c.toujours(() => poser(...enMain()));
  rat.humeur = "rire";
  rat.dire("Merci.");
  await c.attendre(500);
  rat.taire();
  rat.humeur = "peur";
  const fuite = rat.aller(bord, ordi() ? 640 : 330, 18);
  aCote(fuite);
  await c.attendre(ordi() ? 500 : 250);
  ctl.dire("Contrôle.");
  son("cloche");
  await Promise.all([fuite, ctl.aller(L() * (ordi() ? 0.62 : 0.5), ordi() ? 520 : 300, 15)]);
  await ctl.tourner(0.9, 150);
  ctl.taire();
  await ctl.aller(bord + 60, ordi() ? 620 : 340, 17);
  await c.attendre(250);
  son("fracas");
  await c.attendre(500);
  porte();
  rat.vu = ctl.vu = false;
  let a = 0;
  await c.faire(
    ordi() ? 1500 : 1100,
    (k) => {
      a -= 14;
      poser(mix(bord, x0, k), mix(y - t * 0.35, y0, Math.max(0, (k - 0.8) * 5)) - Math.abs(Math.sin(k * 14)) * 34 * (1 - k), a);
    },
    sort,
  );
  piece.remove();
  revoir();
  ecrire(montant);
  son("valider");
  await c.faire(300, (k) => c.style(s, { scale: `${1 + 0.16 * arc(k)}` }));
}

const RATES = ["Raté.", "Trop lent.", "Presque.", "Non plus."];

/** Le bouton prend vie et s'enfuit quand on veut l'attraper ; il se laisse faire au cinquième essai. */
async function fuite(c: Scene) {
  const d = new Doublure(c, true);
  let essais = 0;
  let vole = false;
  let gagne = false;
  let mot: HTMLElement | null = null;
  let souris: { x: number; y: number } | null = null;
  const dire = (texte: string) => {
    mot?.remove();
    mot = bulleA(c, d.x, d.y - d.h / 2, texte);
  };
  // Il suit le doigt des yeux.
  c.toujours(() => {
    const dx = souris ? souris.x - d.x : 0;
    const dy = souris ? souris.y - d.y : 0;
    const n = Math.hypot(dx, dy) || 1;
    d.e.style.setProperty("--ox", `${dx / n}`);
    d.e.style.setProperty("--oy", `${dy / n}`);
  });
  const partir = async () => {
    vole = true;
    d.e.classList.add("court");
    mot?.remove();
    const loin = d.l * 0.7;
    let x = 0;
    let y = 0;
    for (let i = 0; i < 30; i++) {
      x = hasard(loin, L() - loin);
      y = hasard(loin + 60, H() - loin - 90);
      if (Math.hypot(x - d.x, y - d.y) > Math.min(L(), H()) * 0.42) break;
    }
    const { x: x0, y: y0 } = d;
    glisse(420, 980, 0.22, 0.07);
    await c.faire(
      340,
      (k) => {
        d.x = mix(x0, x, k);
        d.y = mix(y0, y, k) - arc(k) * 70;
        d.a = Math.sin(k * 20) * 9;
        d.poser();
      },
      doux,
    );
    d.a = 0;
    d.poser();
    d.e.classList.remove("court");
    son("pose");
    vole = false;
  };
  const esquiver = async () => {
    if (vole || gagne || essais >= RATES.length) return;
    const texte = RATES[essais++];
    await partir();
    dire(texte);
    if (essais < RATES.length) return;
    await c.attendre(700);
    if (!gagne) dire("Bon. Vas-y.");
  };
  await partir();
  await c.geste<true>(16000, (ok) => {
    c.ecouter(window, "pointermove", (e) => {
      souris = { x: e.clientX, y: e.clientY };
      if (e.pointerType === "mouse" && Math.hypot(e.clientX - d.x, e.clientY - d.y) < d.l * 0.95) aCote(esquiver());
    });
    c.ecouter(window, "pointerdown", (e) => (souris = { x: e.clientX, y: e.clientY }));
    d.e.onclick = () => {
      if (vole) return;
      if (essais < RATES.length) return aCote(esquiver());
      gagne = true;
      ok(true);
    };
  });
  essais = RATES.length;
  if (gagne) {
    (mot as HTMLElement | null)?.remove();
    d.e.classList.add("presse");
    son("sonnette");
    papiers(d.x, d.y, 44);
    await c.attendre(350);
    d.e.classList.remove("presse");
    dire("Content ?");
    await c.attendre(1100);
  }
  (mot as HTMLElement | null)?.remove();
  d.e.classList.add("court");
  const { x: x0, y: y0 } = d;
  await c.faire(
    700,
    (k) => {
      d.x = mix(x0, d.chez.x, k);
      d.y = mix(y0, d.chez.y, k) - arc(k) * 50;
      d.a = Math.sin(k * 26) * 7;
      d.poser();
    },
    doux,
  );
  son("pose");
  d.montrer();
}

/** Tout flotte, on peut pousser les morceaux du doigt ; L'IA passe en vrille. */
async function gravite(c: Scene) {
  const ia = await c.figurine("fee", { x: -90, y: H() * 0.55, taille: T() * 0.9, humeur: "surpris" });
  glisse(120, 520, 1.2, 0.1);
  const l = blocs().map((e) => {
    const r = e.getBoundingClientRect();
    const gros = Math.max(r.width, r.height) > 400;
    const depart = { x: 0, y: 0, a: 0, vx: hasard(-34, 34), vy: hasard(-70, -26) * (gros ? 0.5 : 1), va: hasard(-14, 14) * (gros ? 0.35 : 1.6) };
    return { e, l: r.width, cx: r.left + r.width / 2, cy: r.top + r.height / 2, ...depart };
  });
  for (const b of l) c.style(b.e, { translate: "0 0", rotate: "0deg" });
  const pousser = (e: PointerEvent, force = 1) => {
    for (const b of l) {
      const dx = b.cx + b.x - e.clientX;
      const dy = b.cy + b.y - e.clientY;
      const d = Math.hypot(dx, dy) || 1;
      const zone = 150 + b.l / 2;
      if (d > zone) continue;
      const elan = (60 * force * (1 - d / zone)) / d;
      b.vx += dx * elan;
      b.vy += dy * elan;
      b.va += (dx > 0 ? 6 : -6) * force;
    }
  };
  c.ecouter(window, "pointermove", (e) => pousser(e));
  c.ecouter(window, "pointerdown", (e) => pousser(e, 3));
  let force = 0;
  const flotte = c.toujours((dt) => {
    force = Math.min(1, force + dt);
    for (const b of l) {
      b.x += b.vx * dt * force;
      b.y += b.vy * dt * force;
      b.a += b.va * dt * force;
      b.vx *= 1 - 0.12 * dt;
      b.vy *= 1 - 0.12 * dt;
      const x = b.cx + b.x;
      const y = b.cy + b.y;
      if ((x < 30 && b.vx < 0) || (x > L() - 30 && b.vx > 0)) b.vx *= -0.8;
      if ((y < 40 && b.vy < 0) || (y > H() - 40 && b.vy > 0)) b.vy *= -0.8;
      b.e.style.translate = `${b.x}px ${b.y}px`;
      b.e.style.rotate = `${b.a}deg`;
    }
  });
  aCote(
    (async () => {
      await c.attendre(1800);
      ia.humeur = "gene";
      ia.dire("Oups.");
      await c.attendre(1300);
      ia.taire();
    })(),
  );
  const g = ia.taille * 1.5;
  await c.faire(6200, (k) => {
    // Elle tourne autour de son ventre.
    const p = -k * 2 * Math.PI;
    const x = mix(-100, L() + 110, k);
    const y = H() * 0.5 - Math.sin(k * 5) * H() * 0.1;
    ia.penche = p;
    ia.x = x + g * Math.sin(p);
    ia.y = y + g * Math.cos(p);
    ia.tete = [x, y - g * 1.1];
    ia.angle = 0.5 + Math.sin(k * 9) * 0.5;
    ia.jA = Math.sin(k * 30) * 0.4;
    ia.jB = -ia.jA;
  });
  flotte();
  glisse(500, 90, 0.4, 0.1);
  await c.faire(
    420,
    (k) => {
      for (const b of l) {
        b.e.style.translate = `${b.x * (1 - k)}px ${b.y * (1 - k)}px`;
        b.e.style.rotate = `${b.a * (1 - k)}deg`;
      }
    },
    entre,
  );
  son("fracas");
  poussiere(L() * 0.3, sol(), 14, 360);
  poussiere(L() * 0.7, sol(), 14, 360);
  secouer(c, L() / 2, H(), 0.8);
  await c.attendre(1100);
}

/** « Est-ce que t'as une tour ? » Oui : menteur. Non : il en monte une avec les icônes du menu, qui s'écroule. */
async function tour(c: Scene) {
  const t = T();
  const S = sol();
  const g = await c.figurine("gobelin", { x: ordi() ? L() * 0.46 : L() * 0.28, y: S + t * 4, angle: 0.15, humeur: "malicieux" });
  await c.faire(520, (k) => (g.y = mix(S + t * 4, S, k)), elastique);
  son("pose");
  g.dire("Est-ce que t'as une tour ?");
  glisse(150, 210, 0.3, 0.12);
  const choix = c.poser(el("bi-choix"));
  Object.assign(choix.style, { left: `${ordi() ? g.x : L() / 2}px`, top: `${S - t * 0.95}px` });
  const oui = await c.geste<boolean>(9000, (ok) => {
    for (const mot of ["Oui", "Non"]) {
      const b = c.poser(el("bouton second", mot, "button"), choix);
      b.type = "button";
      b.onclick = () => ok(mot === "Oui");
    }
    if (c.clavier) choix.querySelector("button")!.focus();
  });
  choix.remove();
  g.taire();
  await c.attendre(250);
  if (oui) await menteur(c, g);
  else await monterUneTour(c, g, S);
  await c.faire(420, (k) => (g.y = mix(S, S + t * 4, k)), entre);
}

type Gobelin = Awaited<ReturnType<Scene["figurine"]>>;

async function menteur(c: Scene, g: Gobelin) {
  g.humeur = "sceptique";
  g.dire("Elle est où ?");
  await g.tourner(-0.9, 300);
  await c.attendre(500);
  await g.tourner(0.9, 500);
  await c.attendre(600);
  g.taire();
  g.humeur = "colere";
  await g.tourner(0, 200);
  await c.attendre(250);
  const m = c.poser(el("bi-tampon", "Menteur"));
  Object.assign(m.style, { left: `${(L() - m.offsetWidth) / 2}px`, top: `${H() * 0.3}px` });
  await c.attendre(200);
  son("tampon");
  secouer(c, L() / 2, H() * 0.35, 0.8);
  g.humeur = "crie";
  aCote(g.sauter(T() * 0.5));
  await c.attendre(1500);
}

async function monterUneTour(c: Scene, g: Gobelin, S: number) {
  const t = T();
  g.humeur = "content";
  g.dire("Tiens.");
  await c.attendre(500);
  const icones = tous(".menu .jouet,.barre.fixe .jouet,.bouton-inviter .jouet,.bouton-reglages .jouet,.ticket .jouet,.ticket .vignette-defi img")
    .filter((e): e is HTMLImageElement => e instanceof HTMLImageElement)
    .slice(0, 8);
  const z = ordi() ? 92 : Math.min(72, H() * 0.083);
  const X = g.x + t * (ordi() ? 2.7 : 2.45);
  const p = icones.map((e) => {
    const r = e.getBoundingClientRect();
    const n = c.poser(el("bi-etage", "", "img"));
    n.src = e.currentSrc || e.src;
    n.alt = "";
    Object.assign(n.style, { width: `${z}px`, height: `${z}px`, display: "none" });
    const chez = { x: r.left + r.width / 2, y: r.top + r.height / 2, s: r.width / z };
    return { n, chez, revoir: () => {}, source: e, ...chez, a: 0, pose: false, vx: 0, vy: 0, va: 0 };
  });
  const placer = (q: (typeof p)[number]) => (q.n.style.transform = `translate(${q.x - z / 2}px,${q.y - z / 2}px) rotate(${q.a}deg) scale(${q.s})`);
  let temps = 0;
  const vent = c.toujours((dt) => {
    temps += dt;
    p.forEach((q, i) => {
      if (!q.pose) return;
      const f = Math.sin(temps * 2.3) * i * i * (0.35 + temps * 0.09);
      q.x = X + f;
      q.a = f * 0.35;
      placer(q);
    });
  });
  for (const [i, q] of p.entries()) {
    q.n.style.display = "";
    q.revoir = c.absent(q.source);
    const etage = S - z * 0.5 - i * z * 0.8;
    g.jA = -0.4;
    await c.faire(
      Math.max(150, 300 - i * 18),
      (k) => {
        q.x = mix(q.chez.x, X, k);
        q.y = mix(q.chez.y, etage, k) - arc(k) * 90;
        q.s = mix(q.chez.s, 1, k);
        q.a = k * 360;
        placer(q);
      },
      doux,
    );
    g.jA = 0;
    q.a = 0;
    q.pose = true;
    note(260 * 1.12 ** i, 0, 0.14, 0.16, { forme: "triangle" });
    son("pose");
    if (i === 1) g.taire();
  }
  g.humeur = "fier";
  g.dire("Une tour.");
  g.regard = 0.5;
  await c.attendre(1700);
  vent();
  g.humeur = "choque";
  g.taire();
  son("fracas");
  p.forEach((q, i) => {
    q.vx = hasard(60, 330) * (Math.random() < 0.3 ? -1 : 1) * (0.4 + i * 0.2);
    q.vy = hasard(-220, 0);
    q.va = hasard(-500, 500);
  });
  const terre = S - z * 0.4;
  await c.faire(1050, (_, dt) => {
    for (const q of p) {
      q.vy += 1700 * dt;
      q.x = borne(q.x + q.vx * dt, z / 2, L() - z / 2);
      q.y += q.vy * dt;
      q.a += q.va * dt;
      if (q.y > terre) {
        if (q.vy > 160) son("pose");
        q.y = terre;
        q.vy *= -0.4;
        q.vx *= 0.7;
        q.va *= 0.5;
      }
      placer(q);
    }
  });
  g.regard = 0;
  await c.attendre(250);
  g.humeur = "larmes";
  g.dire("C'était une tour.");
  await c.attendre(1200);
  g.taire();
  const depart = p.map(({ x, y, a }) => ({ x, y, a }));
  await c.faire(
    520,
    (k) =>
      p.forEach((q, i) => {
        const d = depart[i];
        q.x = mix(d.x, q.chez.x, k);
        q.y = mix(d.y, q.chez.y, k) - arc(k) * 60;
        q.a = mix(d.a, Math.round(d.a / 360) * 360, k);
        q.s = mix(1, q.chez.s, k);
        placer(q);
      }),
    doux,
  );
  for (const q of p) {
    q.revoir();
    q.n.remove();
  }
  son("valider");
}

/** Le bouton se dédouble jusqu'à couvrir la page ; en toucher un les fait tous éclater. */
async function multiplication(c: Scene) {
  const d = new Doublure(c);
  d.e.remove();
  type Copie = { e: HTMLElement; x: number; y: number };
  const copies: Copie[] = [];
  const l = ordi() ? 96 : 62;
  const max = Math.round(borne((L() * H()) / (l * l * 1.05), 40, 150));
  let touchee: Copie | null = null;
  let toucher = (o: Copie) => {
    touchee = o;
  };
  const naitre = (de: { x: number; y: number }, x: number, y: number) => {
    const e = c.poser(el("bi-double", DESSIN, "button"));
    e.type = "button";
    e.tabIndex = copies.length ? -1 : 0;
    e.dataset.son = "aucun";
    e.setAttribute("aria-label", "Un autre bouton");
    e.style.width = `${l}px`;
    const o = { e, x, y };
    e.onclick = () => toucher(o);
    if (!copies.length && c.clavier) e.focus();
    copies.push(o);
    const a = hasard(-12, 12);
    aCote(c.faire(300, (k) => (e.style.transform = `translate(${mix(de.x, x, k) - l / 2}px,${mix(de.y, y, k) - l * 0.42}px) rotate(${a * k}deg) scale(${0.4 + 0.6 * k})`), elastique));
  };
  /** L'endroit le plus vide parmi quelques-uns au hasard. */
  const vide = () => {
    let mieux = { x: 0, y: 0 };
    let ecart = -1;
    for (let i = 0; i < 14; i++) {
      const x = hasard(l * 0.4, L() - l * 0.4);
      const y = hasard(l * 0.4, H() - l * 0.4);
      const e = Math.min(...copies.map((o) => Math.hypot(o.x - x, o.y - y)));
      if (e > ecart) {
        ecart = e;
        mieux = { x, y };
      }
    }
    return mieux;
  };
  naitre(d.chez, d.chez.x, d.chez.y);
  await c.attendre(350);
  for (let tourDe = 0; copies.length < max; tourDe++) {
    son("pose");
    note(300 * 1.18 ** tourDe, 0, 0.16, 0.14, { forme: "triangle" });
    for (const parent of copies.slice(0, max - copies.length)) {
      const { x, y } = vide();
      naitre(parent, x, y);
    }
    await c.attendre(Math.max(170, 620 - tourDe * 80));
  }
  const de: Copie = touchee ?? (await c.geste<Copie>(5000, (ok) => (toucher = ok))) ?? copies[copies.length >> 1];
  const ordre = copies.map((o) => ({ ...o, d: Math.hypot(o.x - de.x, o.y - de.y) })).sort((a, b) => a.d - b.d);
  const loin = ordre[ordre.length - 1].d;
  let i = 0;
  let sonne = 0;
  await c.faire(1500, (k) => {
    for (; i < ordre.length && ordre[i].d <= k * loin; i++) {
      const { e, x, y } = ordre[i];
      e.remove();
      for (const couleur of ["#8f3ff0", "#c59bff", "#f3b72e", "#2c2738"])
        grain({ sorte: "papier", x, y, vx: hasard(-190, 190), vy: hasard(-260, -30), g: 700, va: hasard(-6, 6), r: hasard(4, 7), vie: hasard(0.5, 1), c: couleur });
      if (maintenant() - sonne < 0.05) continue;
      sonne = maintenant();
      note(hasard(500, 1300), 0, 0.07, 0.12, { forme: "triangle", vers: 200 });
    }
  });
  await c.attendre(500);
  d.montrer();
  son("pose");
}

/** Plus de lumière : le doigt éclaire, des yeux brillent, il faut trouver Le Dealer. */
async function panne(c: Scene) {
  const t = T() * 0.85;
  const g = await c.figurine("durag", { taille: t, x: hasard(L() * (ordi() ? 0.3 : 0.2), L() * 0.82), y: hasard(H() * 0.42, sol()), angle: -0.1, humeur: "surpris" });
  son("tampon");
  note(90, 0, 0.5, 0.2, { forme: "sawtooth", vers: 30, filtre: [300, 80] });
  const R = ordi() ? 190 : 118;
  const noir = c.poser(el("bi-noir"));
  noir.style.setProperty("--r", `${R}px`);
  const points = [{ x: g.x, y: g.y - t * 2.05 }];
  for (let i = 0; points.length < (ordi() ? 11 : 8) && i < 300; i++) {
    const o = { x: hasard(36, L() - 36), y: hasard(60, H() - 60) };
    if (points.every((q) => Math.hypot(q.x - o.x, q.y - o.y) > R * 1.1)) points.push(o);
  }
  const yeux = points.map((o) => {
    const e = c.poser(el("bi-yeux"));
    Object.assign(e.style, { left: `${o.x}px`, top: `${o.y}px` });
    e.style.setProperty("--d", `${-hasard(0, 3.4)}s`);
    return { ...o, e };
  });
  const eclairer = (x: number, y: number) => {
    noir.style.setProperty("--x", `${x}px`);
    noir.style.setProperty("--y", `${y}px`);
    for (const o of yeux) o.e.style.opacity = Math.hypot(o.x - x, o.y - y) < R * 0.82 ? "0" : "1";
  };
  const b = c.poser(el("bi-bulle", "Qui a éteint ?"));
  Object.assign(b.style, { left: `${(L() - b.offsetWidth) / 2}px`, top: "24px" });
  aCote(c.attendre(2600).then(() => b.remove()));
  // Tant que personne ne tient la lampe, elle se promène.
  let temps = 0;
  let tenue = false;
  const auto = c.toujours((dt) => {
    temps += dt;
    if (!tenue) eclairer(L() * (0.5 + 0.36 * Math.sin(temps * 0.9)), H() * (0.5 + 0.3 * Math.sin(temps * 1.37)));
  });
  await c.geste<true>(22000, (ok) => {
    const suivre = (e: PointerEvent) => {
      tenue = true;
      eclairer(e.clientX, e.clientY);
      const dessus = Math.abs(e.clientX - g.x) < t * 0.9 && e.clientY > g.haut() && e.clientY < g.y;
      // À la souris, il faut cliquer ; au doigt, passer dessus suffit.
      if (dessus && (e.type === "pointerdown" || e.pointerType !== "mouse" || e.buttons)) ok(true);
    };
    c.ecouter(noir, "pointermove", suivre);
    c.ecouter(noir, "pointerdown", suivre);
  });
  auto();
  b.remove();
  eclairer(points[0].x, points[0].y + t * 0.4);
  g.humeur = "malicieux";
  g.dire("T'as rien vu.");
  son("entree");
  await c.attendre(1300);
  son("tampon");
  noir.remove();
  for (const o of yeux) o.e.remove();
  await c.attendre(450);
  g.taire();
  await g.aller(g.x > L() / 2 ? L() + 130 : -130, ordi() ? 760 : 420, 18);
}

const DANSEURS: IdAnimable[] = ["gobelin", "nain", "chat", "parrain", "gorille", "randonneur", "coureur", "ours", "durag"];

/** Dix secondes de disco : les neuf dansent, la page bat la mesure. */
async function danse(c: Scene) {
  const rangs = ordi() ? [DANSEURS] : [DANSEURS.slice(0, 4), DANSEURS.slice(4)];
  const t = ordi() ? Math.min(T(), L() / 14.5) : Math.min(L() / 7, 62);
  const dehors = H() * 0.6;
  const danseurs = await Promise.all(
    rangs.flatMap((r, j) =>
      r.map((id, i) =>
        c.figurine(id, { taille: t * (j ? 1 : 0.92), x: L() * (((i + 0.5) / r.length) * 0.94 + 0.03), y: sol() + (ordi() ? 0 : 40) - (rangs.length - 1 - j) * t * 2.6 + dehors, humeur: (["content", "rire", "sourire"] as const)[i % 3] }),
      ),
    ),
  );
  c.ranger3D();
  const sols = danseurs.map((d) => d.y - dehors);
  attenuer("bouton-inutile", true);
  c.ensuite(() => attenuer("bouton-inutile", false));
  c.voiler("linear-gradient(#0b0b1ee0,#1c0f3ce0)", 500);
  const boule = c.poser(el("bi-boule", "<b></b><i></i>"));
  const faisceaux = ["#ff4fa0", "#38d6ff", "#ffd23f", "#8f5bff"].map((couleur) => {
    const f = c.poser(el("bi-faisceau"), c.voile);
    f.style.setProperty("--c", couleur);
    return f;
  });
  aCote(c.faire(700, (k) => (boule.style.translate = `-50% ${mix(-110, ordi() ? 34 : 74, k)}%`), elastique));
  await c.faire(700, (k) => danseurs.forEach((d, i) => (d.y = sols[i] + dehors * (1 - k))), elastique);

  const N = 20;
  const B = 0.5;
  c.ensuite(disco(N, B));
  const page = blocs();
  for (const e of page) c.style(e, { scale: "1", rotate: "0deg" });
  let temps = 0;
  await c.faire(N * B * 1000, (_, dt) => {
    temps += dt;
    const q = temps / B;
    const i = Math.floor(q);
    const f = q - i;
    const coup = Math.exp(-f * 5);
    const sens = i % 2 ? 1 : -1;
    const pas = (i >> 2) % 4;
    const cote = (j: number) => (j % 2 ? 1 : -1);
    danseurs.forEach((d, j) => {
      const saut = pas === 2 ? ((j + i) % 3 === 0 ? 1.1 : 0.12) : 0.22;
      d.ecrase = -0.13 * coup;
      d.penche = sens * 0.13 * arc(f) * cote(j);
      d.angle = pas === 1 ? (q * Math.PI) / 2 : pas === 3 ? Math.sin(q * Math.PI) * 0.9 : sens * 0.35;
      d.y = sols[j] - Math.abs(Math.sin(q * Math.PI)) * t * saut;
      d.jA = Math.sin(q * Math.PI) * 0.5;
      d.jB = -d.jA;
    });
    page.forEach((e, j) => {
      e.style.scale = `${1 + 0.022 * coup}`;
      e.style.rotate = `${cote(j) * sens * 0.7 * coup}deg`;
    });
    faisceaux.forEach((e, j) => (e.style.rotate = `${Math.sin(temps * (1 + j * 0.21) + j * 1.7) * 52}deg`));
    if (i % 4 === 0 && f < dt / B) papiers(hasard(0, L()), H() * 0.2, 12, 200);
  });
  son("victoire");
  papiers(L() * 0.25, H() * 0.4, 30);
  papiers(L() * 0.75, H() * 0.4, 30);
  for (const d of danseurs) d.humeur = "victoire";
  await c.attendre(700);
  c.devoiler();
  await c.faire(
    420,
    (k) => {
      boule.style.translate = `-50% ${mix(ordi() ? 34 : 74, -120, k)}%`;
      danseurs.forEach((d, i) => (d.y = sols[i] + H() * 0.7 * k));
    },
    entre,
  );
}

/** Le Parrain emporte le bouton, l'essaie, et le renvoie : « Il ne sert à rien. » */
async function saisie(c: Scene) {
  const t = T();
  const p = await c.figurine("parrain", { x: L() + 100, taille: t, angle: -1.1, humeur: "colere" });
  const d = new Doublure(c);
  const S = ordi() ? Math.min(sol(), d.y + t * 1.25) : sol() + 26;
  p.y = S;
  c.voiler(`radial-gradient(circle ${t * 3.4}px at ${d.x + t * 0.6}px ${S - t * 1.3}px,transparent 55%,rgb(10 9 16/.72))`, 700);
  for (const [i, f] of [110, 0, 110, 0, 131, 0, 104].entries()) if (f) note(f, i * 0.28, 0.26, 0.16, { forme: "triangle" });
  const X = d.x + t * 1.35;
  await p.aller(ordi() ? X : Math.min(X, L() - t), ordi() ? 640 : 210, 9);
  await p.tourner(-0.45);
  p.humeur = "fier";
  p.dire("Ce bouton est à moi.");
  await c.attendre(1500);
  p.taire();
  son("carte");
  const { x: x0, y: y0 } = d;
  const enMain = () => [p.x + Math.sin(p.angle) * t * 0.5, p.y - t * 1.05] as const;
  await c.faire(
    380,
    (k) => {
      const [x, y] = enMain();
      d.x = mix(x0, x, k);
      d.y = mix(y0, y, k) - arc(k) * 50;
      d.s = mix(1, ordi() ? 0.8 : 0.95, k);
      d.poser();
    },
    doux,
  );
  const porte = c.toujours(() => {
    [d.x, d.y] = enMain();
    d.poser();
  });
  await c.attendre(250);
  await p.aller(L() + 160, ordi() ? 560 : 230, 9);
  c.devoiler();
  porte();
  d.e.style.display = "none";
  await c.attendre(1300);
  const b = c.poser(el("bi-bulle", "Il ne sert à rien.<i></i>"));
  Object.assign(b.style, { left: `${L() - b.offsetWidth - 14}px`, top: `${S - t * 2}px` });
  b.style.setProperty("--pointe", "88%");
  son("erreur");
  await c.attendre(1100);
  b.remove();
  d.e.style.display = "";
  d.s = 1;
  glisse(300, 900, 0.5, 0.07);
  await c.faire(850, (k) => {
    d.x = mix(L() + 60, d.chez.x, k);
    d.y = mix(S - t, d.chez.y, k) - arc(k) * H() * 0.35;
    d.a = k * -720;
    d.poser();
  });
  son("pose");
  poussiere(d.chez.x, d.chez.y + d.h / 2, 10, 150);
  d.montrer();
  await c.attendre(350);
}

export async function rien(c: Scene) {
  await c.attendre(900);
  surLeBouton(c, "Rien.");
  son("toucher");
  await c.attendre(1500);
}

/** La rare : la page devient or, il pleut des pièces, la figurine d'or descend en tournant. */
async function or(c: Scene) {
  const t = T() * 1.25;
  const y = H() * 0.5 + t * 1.75;
  const g = await c.figurine("dore", { taille: t, y: -20, angle: -2 * Math.PI, humeur: "emerveille" });
  c.bouton.dataset.or = "";
  c.ensuite(() => delete c.bouton.dataset.or);
  [523, 659, 784, 1046, 1318].forEach((f, i) => note(f, i * 0.12, 0.9, 0.09, { forme: "triangle" }));
  c.voiler("#e9ab22", 900, "color");
  const rayons = c.poser(el("bi-rayons"), c.fond);
  let temps = 0;
  c.toujours((dt) => {
    temps += dt;
    g.angle = -2 * Math.PI * (1 - sort(Math.min(1, temps / 1.7))) + 0.3 * Math.sin(temps * 1.8);
    if (Math.random() < dt * (ordi() ? 26 : 14)) grain({ sorte: "piece", x: hasard(0, L()), y: -20, vy: hasard(120, 260), g: 240, va: hasard(-1, 1), r: hasard(9, 17), vie: 3 });
  });
  await c.faire(
    1500,
    (k) => {
      g.y = mix(-20, y, k);
      rayons.style.opacity = `${k}`;
    },
    sort,
  );
  son("victoire");
  const m = c.poser(el("bi-titre-or", "La figurine d'or<small>1 chance sur 100</small>"));
  m.style.top = `${y}px`;
  await c.attendre(3400);
  m.remove();
  c.devoiler();
  await c.faire(
    700,
    (k) => {
      g.y = mix(y, -30, k);
      rayons.style.opacity = `${1 - k}`;
    },
    entre,
  );
}

export const JOUER: Record<Surprise, (c: Scene) => Promise<void>> = { atterrissage, habiboo: habibooPartout, casse, fuite, gravite, tour, multiplication, panne, danse, saisie, rien, or };

/** Mouvements réduits : une figurine et sa phrase, sans rien qui bouge. */
const CALME: Record<Surprise, [IdAnimable | null, string]> = {
  atterrissage: ["gorille", "Pardon."],
  habiboo: ["chat", "Habiboo"],
  casse: ["rat", "Merci."],
  fuite: ["coureur", "Raté."],
  gravite: ["fee", "Oups."],
  tour: ["gobelin", "Est-ce que t'as une tour ?"],
  multiplication: ["nain", "Encore ?"],
  panne: ["durag", "T'as rien vu."],
  danse: ["ours", "Pas ce soir."],
  saisie: ["parrain", "Il ne sert à rien."],
  rien: [null, "Rien."],
  or: ["dore", "1 chance sur 100"],
};

export async function tranquille(c: Scene, s: Surprise) {
  const [id, mot] = CALME[s];
  // Sans carte graphique, ou si la figurine ne se charge pas, c'est le bouton qui parle.
  const g =
    id && c.en3D
      ? await c.figurine(id, { y: Math.min(sol(), H() * 0.5 + T() * 1.8) }).catch((e: unknown) => {
          if (!c.vivant) throw e;
          return null;
        })
      : null;
  if (g) g.dire(mot);
  else surLeBouton(c, mot);
  await c.attendre(2600);
}
