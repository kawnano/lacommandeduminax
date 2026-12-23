/**
 * Sur le profil, la figurine est vivante : on la touche, on l'attrape, on la lance. Elle a sa patience.
 * Son compagnon a son propre tour. La nuit, tout le monde dort.
 */
import { aCote, arc, borne, choisir, demander, direHeure, doux, el, elastique, entre, estNuit, finirLaNuit, glisse, grain, H, habiboo, hasard, heure, installer, L, laPage, mix, note, papiers, poussiere, son, sort, trouve, trouver, type Acteur, type Id, type Scene } from "./noyau";

type Repliques = { tete: string; ventre: string; ennui: string; colere: string; pose: string; chute: string };
/** Ce que chacune dit quand on la dérange. */
export const REPLIQUES: Record<string, Repliques> = {
  nain: { tete: "Doucement, le bonnet.", ventre: "Ça chatouille !", ennui: "T'as rien d'autre à faire ?", colere: "Je vais crier dedans.", pose: "Pose-moi.", chute: "Ça, c'est noté." },
  gobelin: { tete: "Touche pas la couronne.", ventre: "Un roi, ça se chatouille pas.", ennui: "T'as pas une tour à construire ?", colere: "Gardes !", pose: "Plus haut.", chute: "J'ai perdu un étage." },
  chat: { tete: "Habiboo", ventre: "Habiboooo", ennui: "Habiboo ?", colere: "HABIBOO.", pose: "Ha. Bi. Boo.", chute: "…boo." },
  parrain: { tete: "On touche pas le patron.", ventre: "C'est du muscle.", ennui: "Tu veux qu'on parle ?", colere: "J'ai ton adresse.", pose: "Tu fais une erreur.", chute: "Cette chute n'a jamais eu lieu." },
  randonneur: { tete: "Mes lunettes.", ventre: "C'est la gourde.", ennui: "J'ai encore douze kilomètres.", colere: "L'IA, fais quelque chose.", pose: "Belle vue.", chute: "Y a du dénivelé." },
  coureur: { tete: "Ton slip sent bon !", ventre: "Tu palpes, tu signes.", ennui: "Je coûte cher à la minute.", colere: "Je change de club.", pose: "C'est un prêt ?", chute: "Ma valeur a baissé." },
  gorille: { tete: "T'as des petites mains.", ventre: "Tape plus fort.", ennui: "C'est mon jour de repos.", colere: "Je vais me lever.", pose: "Tu forces, là.", chute: "C'est le sol qui a mal." },
  ours: { tete: "Un petit streaaam ?", ventre: "C'est l'hiver, je stocke.", ennui: "Je dormais.", colere: "Compte jusqu'à trois.", pose: "Je suis lourd, hein ?", chute: "J'ai fait un trou ?" },
  durag: { tete: "T'as rien touché.", ventre: "C'est pas à moi.", ennui: "On t'a suivi ?", colere: "T'as rien vu.", pose: "Je connais personne.", chute: "C'est tombé du camion." },
};

export let figurine: Id = "nain";
export let compagnon = "fantome";
export const choisirFigurine = (id: string) => ((figurine = id as Id), entrer());
export const choisirCompagnon = (id: string) => ((compagnon = id), entrer());
export const compagnons = () => Object.keys(TOURS);

let moteur: { c: Scene; a: Acteur; ami: Acteur; tour: () => void; visite: () => void; attraper: () => void; reveiller: () => void; toucher: () => void; bouder: () => void } | null = null;

/** Pose la figurine vivante dans la loge. */
export function entrer() {
  if (laPage() !== "profil") return;
  moteur = null;
  installer(vivre);
}

async function vivre(c: Scene) {
  const estrade = trouver(".loge-estrade .scene")!;
  const socle = trouver(".scene-socle", estrade)!;
  const image = trouver(".pf-figurine", estrade)!;
  const ami2d = estrade.querySelector<HTMLElement>(".scene-ami");
  // Les places se mesurent quand la page bouge et deux fois par seconde, pas à chaque image : c'est ce qui coûte le plus à un téléphone.
  const mesurer = () => {
    const s = socle.getBoundingClientRect();
    const f = image.getBoundingClientRect();
    const r = ami2d?.getBoundingClientRect();
    return { la: performance.now(), x: s.left + s.width / 2, y: s.top + s.height * 0.55, taille: f.height / 3.15, ami: r?.width ? r : null };
  };
  let places = mesurer();
  const lire = () => (performance.now() - places.la > 500 ? (places = mesurer()) : places);
  c.ecouter(window, "scroll", () => (places.la = -1e9), true);
  c.ecouter(window, "resize", () => (places.la = -1e9));
  const ou = () => {
    const { x, y, taille } = lire();
    return { x, y, taille };
  };
  const p = ou();
  // Le compagnon garde sa place et sa taille du site.
  const chezAmi = () => {
    const r = lire().ami;
    return r ? { x: Math.min(r.left + r.width / 2, L() - r.width * 0.5), y: r.bottom - r.height * 0.03 } : { x: ou().x + p.taille * 1.3, y: ou().y };
  };
  const petit = (lire().ami?.height || p.taille) / 2.95;
  const [a, ami] = await Promise.all([c.figurine(figurine, { ...p, angle: 0.18 }), c.figurine(`c-${compagnon}`, { ...chezAmi(), taille: petit, angle: -0.35 })]);
  // Une figurine à grosse tête est plus haute que le Nain : on la ramène à la même place.
  const ajuste = figurine === "nain" ? 1 : 2.32 / a.stature;
  a.taille = p.taille * ajuste;
  c.absent(image);
  if (ami2d) c.absent(ami2d);
  const mots = REPLIQUES[figurine] ?? REPLIQUES.nain;

  let etat: "pose" | "tenu" | "vol" | "occupe" | "boude" = "pose";
  let agace = 0;
  let ailleurs = false; // le compagnon a quitté sa place
  let sommeil = estNuit();
  let vx = 0;
  let vy = 0;
  let px = 0;
  let py = 0;
  let mx = p.x;
  let depuis = 0;
  let temps = 0;
  let rire: Promise<void> | null = null;
  let quitte = 0;
  const milieu = () => a.taille * a.stature * 0.5;

  const parler = (texte: string, ms = 1500) => {
    a.dire(texte);
    const n = ++quitte;
    aCote(c.attendre(ms).then(() => n === quitte && a.taire()));
  };
  const humeur = (nom: Acteur["humeur"], ms: number) => {
    a.humeur = nom;
    const n = quitte;
    aCote(c.attendre(ms).then(() => n === quitte && etat === "pose" && !sommeil && (a.humeur = "neutre")));
  };

  c.toujours((dt) => {
    temps += dt;
    agace = Math.max(0, agace - dt * 0.55);
    // Elle respire, et suit le doigt de la tête.
    if (!ailleurs) ami.y = chezAmi().y - (compagnon === "fantome" || compagnon === "fee" ? 8 + Math.sin(temps * 2) * 6 : 0);
    if (etat === "pose") {
      const m = ou();
      if (!rire) a.x = m.x;
      a.y = m.y;
      a.regard += (borne((mx - a.x) / 900, -0.24, 0.24) * (sommeil ? 0 : 1) - a.regard) * Math.min(1, dt * 6);
      if (sommeil) {
        a.humeur = "dort";
        a.penche = Math.sin(temps * 1.1) * 0.035;
        a.ecrase = Math.sin(temps * 1.1) * 0.012;
      }
    } else if (etat === "tenu") {
      depuis += dt;
      const cx = px;
      const cy = py + a.taille * a.stature * 0.9;
      vx += ((cx - a.x) / Math.max(dt, 0.008) - vx) * 0.25;
      vy += ((cy - a.y) / Math.max(dt, 0.008) - vy) * 0.25;
      a.x = mix(a.x, cx, Math.min(1, dt * 22));
      a.y = mix(a.y, cy, Math.min(1, dt * 22));
      a.penche += (borne(-vx * 0.0007, -0.9, 0.9) - a.penche) * Math.min(1, dt * 9);
      a.jA = Math.sin(temps * 17) * 0.8;
      a.jB = -a.jA;
      a.humeur = Math.hypot(vx, vy) > 900 ? "crie" : depuis > 1.4 ? "blase" : "peur";
    }
  });

  const attraper = () => {
    etat = "tenu";
    depuis = 0;
    vx = vy = 0;
    trouve("attraper");
    sommeil = false;
    glisse(300, 620, 0.16, 0.08);
    parler(mots.pose, 1600);
  };

  /** Lâchée : elle vole, rebondit, retombe, se relève et rentre chez elle. */
  const lacher = async () => {
    etat = "vol";
    a.taire();
    const g = milieu();
    // On suit son ventre : elle tourne autour.
    let cx = a.x - g * Math.sin(a.penche);
    let cy = a.y - g * Math.cos(a.penche);
    let v = borne(vx, -1900, 1900);
    let w = borne(vy, -2300, 1400);
    let tourne = borne(-v * 0.006, -11, 11);
    const terre = () => ou().y - g;
    const fort = Math.hypot(v, w);
    if (fort > 700) glisse(700, 200, 0.5, 0.06);
    let rebonds = 0;
    a.humeur = fort > 700 ? "crie" : "surpris";
    await c.geste<true>(9000, (ok) => {
      const fin = c.toujours((dt) => {
        w += 2600 * dt;
        cx += v * dt;
        cy += w * dt;
        a.penche += tourne * dt;
        const bord = a.taille * 0.7;
        if ((cx < bord && v < 0) || (cx > L() - bord && v > 0)) {
          v *= -0.62;
          tourne *= -0.8;
          son("pose");
          poussiere(cx < L() / 2 ? 6 : L() - 6, cy, 8);
        }
        a.jA = Math.sin(temps * 22) * 0.9;
        a.jB = -a.jA;
        if (cy > terre() && w > 0) {
          cy = terre();
          rebonds++;
          if (w > 420 && rebonds < 4) {
            w *= -0.38;
            v *= 0.6;
            tourne *= 0.5;
            son(rebonds === 1 && fort > 900 ? "fracas" : "pose");
            poussiere(cx, terre() + g, 14, 260);
            a.humeur = "ko";
          } else {
            fin();
            ok(true);
          }
        }
        a.x = cx + g * Math.sin(a.penche);
        a.y = cy + g * Math.cos(a.penche);
      });
    });
    a.jA = a.jB = 0;
    son("pose");
    poussiere(cx, terre() + g, 10);
    // Par terre un instant, puis debout.
    const p0 = Math.atan2(Math.sin(a.penche), Math.cos(a.penche));
    if (Math.abs(p0) > 0.5) {
      a.humeur = "ko";
      const couche = Math.sign(p0) * Math.PI * 0.48;
      await c.faire(160, (k) => {
        a.penche = mix(p0, couche, k);
        a.x = cx + g * Math.sin(a.penche);
        a.y = terre() + g * 0.55 + g * Math.cos(a.penche);
      });
      await c.attendre(750);
      await c.faire(420, (k) => {
        a.penche = mix(couche, 0, k);
        a.x = cx + g * Math.sin(a.penche);
        a.y = mix(terre() + g * 0.55, terre(), k) + g * Math.cos(a.penche);
      }, elastique);
    } else await c.faire(220, (k) => ((a.penche = mix(p0, 0, k)), (a.x = cx + g * Math.sin(a.penche)), (a.y = terre() + g * Math.cos(a.penche)), (a.ecrase = -0.2 * arc(k))));
    a.penche = a.ecrase = 0;
    a.y = ou().y;
    if (fort > 500 || rebonds > 1) {
      a.humeur = "colere";
      await a.tourner(0, 160);
      a.dire(mots.chute);
      await c.attendre(1300);
      a.taire();
    }
    if (Math.abs(a.x - ou().x) > 24) await a.aller(ou().x, 300, 13);
    await a.tourner(0.18, 200);
    a.humeur = "neutre";
    agace += 2;
    etat = "pose";
  };

  const reveiller = async () => {
    trouve("nuit");
    finirLaNuit();
    etat = "occupe";
    a.humeur = "surpris";
    a.penche = 0;
    son("tampon");
    aCote(a.sauter(a.taille * 0.35, 320));
    await c.attendre(500);
    a.humeur = "fatigue";
    a.dire(`Il est ${direHeure()}.`);
    await c.attendre(1700);
    a.humeur = "baille";
    a.dire("Va dormir.");
    await c.attendre(1700);
    a.taire();
    etat = "pose";
  };

  /** Trop, c'est trop : elle s'en va et laisse une pancarte. */
  const bouder = async () => {
    etat = "boude";
    trouve("bouder");
    a.humeur = "rage";
    parler(mots.colere, 1300);
    await c.attendre(1300);
    a.humeur = "boude";
    const sort2 = a.aller(-a.taille * 1.6, 420, 13);
    await sort2;
    a.vu = false;
    const m = ou();
    const l = m.taille * 1.7;
    const pancarte = c.poser(el("pancarte", "<span>Fermé</span>", "button"));
    pancarte.type = "button";
    pancarte.setAttribute("aria-label", "Une pancarte : fermé");
    Object.assign(pancarte.style, { width: `${l}px`, fontSize: `${l * 0.16}px`, left: `${m.x - l / 2}px`, top: `${m.y - l * 0.75}px` });
    son("tampon");
    poussiere(m.x, m.y, 10);
    await c.geste<true>(9000, (ok) => (pancarte.onclick = () => ok(true)));
    // Elle passe la tête.
    a.vu = true;
    a.angle = 0.7;
    a.x = -a.taille * 0.9;
    a.penche = -0.28;
    a.humeur = "suspicieux";
    await c.faire(300, (k) => (a.x = mix(-a.taille * 1.6, a.taille * 0.25, k)), sort);
    a.dire("J'attends.");
    const r = await demander(c, ["Pardon", "Jamais"], Math.max(120, a.x + 60), a.y - a.taille * 0.6);
    a.taire();
    if (r === "Jamais") {
      a.humeur = "choque";
      await c.attendre(700);
      await c.faire(220, (k) => (a.x = mix(a.taille * 0.25, -a.taille * 1.7, k)));
      await c.attendre(1600);
      a.penche = 0;
      a.humeur = "boude";
      await a.aller(a.taille * 0.6, 260, 11);
      a.dire("Bon. J'avais froid.");
      await c.attendre(1300);
      a.taire();
    } else {
      a.humeur = "sourire";
      a.penche = 0;
    }
    pancarte.classList.add("part");
    aCote(c.attendre(300).then(() => pancarte.remove()));
    await a.aller(ou().x, 340, 13);
    await a.tourner(0.18);
    agace = 0;
    a.humeur = "neutre";
    etat = "pose";
  };

  const toucher = (enHaut: boolean) => {
    if (sommeil) {
      sommeil = false;
      return aCote(reveiller());
    }
    agace += 1;
    trouve("toucher");
    if (agace > 11) return aCote(bouder());
    if (agace > 7) {
      son("erreur");
      humeur("colere", 1400);
      parler(mots.colere);
      return;
    }
    if (agace > 4) {
      son("pose");
      humeur("blase", 1500);
      parler(mots.ennui);
      return;
    }
    if (enHaut) {
      note(520, 0, 0.12, 0.12, { forme: "triangle", vers: 700 });
      humeur("content", 1300);
      if (figurine === "chat") habiboo(1.2, 0.2);
      if (agace < 2 || Math.random() < 0.4) parler(mots.tete);
      aCote(c.faire(260, (k) => (a.ecrase = -0.1 * arc(k))));
    } else {
      for (let i = 0; i < 4; i++) note(600 + i * 90, i * 0.07, 0.06, 0.1, { forme: "triangle", vers: 900 });
      humeur("fourire", 1500);
      if (agace < 2.6 || Math.random() < 0.4) parler(mots.ventre);
      const x0 = ou().x;
      rire = c.faire(620, (k) => {
        a.penche = Math.sin(k * 26) * 0.09 * (1 - k);
        a.x = x0 + Math.sin(k * 32) * 5 * (1 - k);
      });
      aCote(rire.finally(() => (rire = null)));
    }
  };

  const tour = async () => {
    if (etat !== "pose") return;
    if (sommeil) {
      sommeil = false;
      return reveiller();
    }
    etat = "occupe";
    trouve("compagnon");
    a.taire();
    await (TOURS[compagnon] ?? TOURS.fantome)(c, a, ami);
    Object.assign(ami, chezAmi(), { taille: petit, penche: 0, angle: -0.35, vu: true, ecrase: 0 });
    Object.assign(a, { x: ou().x, y: ou().y, penche: 0, taille: p.taille * ajuste, teinte: undefined, angle: 0.18, jA: 0, jB: 0, vu: true });
    a.humeur = "neutre";
    etat = "pose";
  };

  /** Un ami passe avec son compagnon : les deux se jaugent, jouent à chat autour de la figurine, et finissent perchés. */
  const visite = async () => {
    if (etat !== "pose") return;
    sommeil = false;
    etat = "occupe";
    trouve("visite");
    a.taire();
    const autre = compagnon === "pirate" ? "dragon" : "pirate";
    const v = await c.figurine(`c-${autre}`, { taille: petit, x: -petit * 3, y: ou().y + petit * 0.2, angle: 1.1 });
    ami.humeur = "neutre";
    v.dire("Toc toc.");
    a.humeur = "surpris";
    const rayon = Math.min(a.taille * 1.5, L() * 0.36, a.x - (trouver("main")?.getBoundingClientRect().left ?? 0) - petit * 1.6);
    await Promise.all([v.aller(a.x - rayon, 190, 12), a.tourner(-0.5, 300)]);
    v.taire();
    await ami.tourner(-1.1);
    // Ils se jaugent.
    a.humeur = "sceptique";
    for (const [q, mot] of [[ami, "…"], [v, "…"], [ami, "Chat !"]] as const) {
      q.dire(mot);
      aCote(q.sauter(petit * (mot === "…" ? 0.12 : 0.6), 260));
      note(mot === "…" ? 220 : 880, 0, 0.12, 0.12, { forme: "triangle" });
      await c.attendre(mot === "…" ? 750 : 600);
      q.taire();
    }
    // La course, devant puis derrière elle.
    ailleurs = true;
    aCote(a.tourner(0, 300));
    const pied = ou().y;
    a.humeur = "surpris";
    let tours = 0;
    await c.faire(5200, (k) => {
      const w = 17.5 * (k * 0.5 + k * k * 0.5);
      for (const [q, avance] of [[v, 0], [ami, 0.95 - 0.55 * k]] as const) {
        const o = Math.PI - w + avance * -1;
        q.x = a.x + Math.cos(o) * rayon;
        q.y = pied + petit * 0.25 + Math.sin(o) * petit * 0.55;
        q.angle = Math.sin(o) > 0 ? 1.15 : -1.15;
        q.taille = petit * (1 + 0.12 * Math.sin(o));
        q.marche = 16;
        if (Math.random() < 0.12) grain({ x: q.x, y: q.y, vx: hasard(-30, 30), vy: -30, r: hasard(4, 9), vie: 0.4 });
      }
      c.ranger3D();
      // La tête seule étirerait ce qu'elle porte contre la joue (le porte-voix du Nain) : tout le corps suit.
      a.regard = Math.sin(w) * 0.07;
      a.angle = Math.sin(w) * 0.42;
      a.penche = Math.sin(w) * 0.08 * k;
      if (Math.floor(w / 6.283) > tours) {
        tours++;
        a.humeur = tours > 1 ? "ko" : "inquiet";
        note(400 + tours * 120, 0, 0.1, 0.1, { forme: "triangle", vers: 700 });
      }
    });
    v.marche = ami.marche = v.jA = v.jB = ami.jA = ami.jB = 0;
    a.penche = a.regard = 0;
    aCote(a.tourner(0.18, 200));
    c.ranger3D();
    // Perchés : on ne peut plus les toucher.
    const tete = (dx: number) => a.haut() + a.taille * (dx < 0 ? 0.3 : 0.14);
    a.humeur = "choque";
    for (const [q, dx] of [[ami, 0.42], [v, -0.42]] as const) {
      const [x0, y0, t0] = [q.x, q.y, q.taille];
      q.y = pied + 1; // devant elle
      c.ranger3D();
      q.y = y0;
      note(500, 0, 0.18, 0.12, { forme: "triangle", vers: 1100 });
      await c.faire(460, (k) => {
        q.x = mix(x0, a.x + dx * petit * 2.1, k);
        q.y = mix(y0, tete(dx), k) - arc(k) * a.taille * 0.9;
        q.taille = mix(t0, petit * 0.85, k);
        q.angle = mix(q.angle, 0.1, k);
      });
      son("pose");
      await c.faire(160, (k) => (a.ecrase = -0.16 * arc(k)));
    }
    ami.dire("Perché.");
    await c.attendre(1100);
    ami.taire();
    v.dire("Perché aussi.");
    await c.attendre(1300);
    v.taire();
    a.humeur = "blase";
    a.dire("Ça va, là-haut ?");
    await c.attendre(1500);
    a.taire();
    // Elle se secoue : tout le monde descend, et la visite est finie.
    a.humeur = "rage";
    const [xa, xv, ya] = [ami.x, v.x, ami.y];
    const chez = chezAmi();
    son("fracas");
    await c.faire(620, (k) => {
      a.angle = 0.18 + Math.sin(k * 34) * 0.7 * (1 - k);
      ami.x = mix(xa, chez.x, k);
      ami.y = mix(ya, chez.y, k * k) - arc(k) * 60;
      v.x = mix(xv, a.x - rayon, k);
      v.y = mix(ya, pied + petit * 0.2, k * k) - arc(k) * 60;
      ami.penche = -k * 6.283;
      v.penche = k * 6.283;
    });
    ami.penche = v.penche = 0;
    poussiere(v.x, v.y, 10);
    v.taille = petit;
    v.dire("On remet ça.");
    await c.attendre(1100);
    v.taire();
    await v.aller(-petit * 3, 260, 14);
    v.partir();
    ailleurs = false;
    Object.assign(ami, chezAmi(), { taille: petit, angle: -0.35, ecrase: 0 });
    Object.assign(a, { angle: 0.18, penche: 0, regard: 0, ecrase: 0 });
    a.humeur = "neutre";
    etat = "pose";
  };

  // --- Les gestes ---
  const dessus = (b: Acteur, e: PointerEvent) => Math.abs(e.clientX - b.x) < b.taille * 0.95 && e.clientY < b.y + 6 && e.clientY > b.haut();
  let appui: { x: number; y: number; angle: number; tourne: boolean } | null = null;
  c.ecouter(window, "pointermove", (e) => {
    mx = px = e.clientX;
    py = e.clientY;
    if (!appui || etat !== "pose") return;
    const dx = e.clientX - appui.x;
    // De côté, elle tourne, comme sur le site. Vers le haut, ou en la tenant un instant, on la soulève.
    if (!appui.tourne && e.clientY - appui.y < -12 && appui.y - e.clientY > Math.abs(dx)) return attraper();
    if (Math.abs(dx) > 12) appui.tourne = true;
    if (appui.tourne) a.angle = appui.angle + dx * 0.012;
  });
  c.ecouter(estrade, "touchmove", (e) => etat === "tenu" && e.preventDefault());
  c.ecouter(window, "pointerdown", (e) => {
    mx = px = e.clientX;
    py = e.clientY;
    if ((e.target as Element).closest("a,button,dialog") || etat !== "pose") return;
    if (dessus(ami, e)) return aCote(tour());
    if (!dessus(a, e)) return;
    const cet = (appui = { x: e.clientX, y: e.clientY, angle: a.angle, tourne: false });
    aCote(c.attendre(350).then(() => appui === cet && !cet.tourne && etat === "pose" && attraper()));
  });
  const finir = () => {
    if (etat === "tenu") aCote(lacher());
    else if (appui?.tourne) aCote(a.tourner(0.18, 500));
    else if (appui && etat === "pose") toucher(appui.y < a.y - a.taille * a.stature * 0.48);
    appui = null;
  };
  c.ecouter(window, "pointerup", finir);
  c.ecouter(window, "pointercancel", finir);
  if (!sommeil && heure() < 9.5) {
    a.humeur = "baille";
    aCote(c.attendre(1500).then(() => parler("Un café, d'abord.")));
  }
  moteur = {
    c,
    a,
    ami,
    tour: () => aCote(tour()),
    visite: () => aCote(visite()),
    reveiller: () => aCote(reveiller()),
    bouder: () => aCote(bouder()),
    // La tête, le ventre, puis trop.
    toucher: () =>
      aCote(
        (async () => {
          sommeil = false;
          for (const [haut, ms] of [[true, 1500], [false, 1500], [true, 350], [false, 350], [true, 350], [false, 1500], [true, 300], [false, 300], [true, 300], [true, 1500]] as const) {
            if (etat !== "pose") return;
            toucher(haut);
            await c.attendre(ms);
          }
        })(),
      ),
    attraper: () => {
      // La maquette la lance elle-même.
      px = a.x;
      py = a.haut() - 10;
      attraper();
      aCote(
        c.faire(900, (k) => {
          px = mix(a.x, L() * 0.62, k * 0.2);
          py = mix(py, H() * 0.12, 0.12);
        }).then(() => {
          vx = 900;
          vy = -900;
          return lacher();
        }),
      );
    },
  };
}

/** Attend que la figurine soit là (elle se charge), puis lance la démonstration. */
async function avec(f: (m: NonNullable<typeof moteur>) => void) {
  for (let i = 0; i < 80 && !moteur; i++) await new Promise((ok) => setTimeout(ok, 100));
  if (moteur) f(moteur);
}
export const montrerVisite = () => avec((m) => m.visite());
export const montrerTour = () => avec((m) => m.tour());
export const montrerLancer = () => avec((m) => m.attraper());
export const montrerPatience = () => avec((m) => m.toucher());
export const montrerBouderie = () => avec((m) => m.bouder());
export const montrerReveil = () => avec((m) => m.reveiller());

// --- Le tour de chaque compagnon : il fait toujours quelque chose à la figurine ---

type Tour = (c: Scene, a: Acteur, ami: Acteur) => Promise<void>;
const fumee = (x: number, y: number, n = 22) => {
  for (let i = 0; i < n; i++) grain({ x: x + hasard(-26, 26), y: y + hasard(-40, 30), vx: hasard(-90, 90), vy: hasard(-110, 10), r: hasard(12, 26), vie: hasard(0.5, 1), c: "rgb(236 238 246 / .92)" });
};

const TOURS: Record<string, Tour> = {
  /** Il disparaît, passe derrière, et fait peur. */
  async fantome(c, a, ami) {
    const x0 = ami.x;
    const y0 = ami.y;
    ami.dire("Regarde ailleurs.");
    await c.attendre(900);
    ami.taire();
    glisse(700, 180, 0.4, 0.05);
    for (let i = 0; i < 7; i++) {
      ami.vu = i % 2 === 0;
      await c.attendre(60);
    }
    ami.vu = false;
    a.humeur = "inquiet";
    await c.faire(900, (k) => (a.regard = Math.sin(k * 12) * 0.6));
    ami.vu = true;
    ami.x = a.x - a.taille * 0.95;
    ami.angle = 0.5;
    const t = ami.taille;
    await c.faire(200, (k) => {
      ami.y = mix(a.y - a.taille * 0.6, a.y - a.taille * 1.5, k);
      ami.taille = mix(t, t * 1.9, k);
    }, elastique);
    ami.dire("Bouh.", "grosse");
    son("fracas");
    a.humeur = "choque";
    a.angle = -0.6;
    await a.sauter(a.taille * 0.9, 480);
    await c.attendre(500);
    ami.taire();
    a.humeur = "boude";
    await c.faire(500, (k) => {
      ami.x = mix(a.x - a.taille * 0.95, x0, k);
      ami.y = mix(a.y - a.taille * 1.5, y0, k) - arc(k) * 60;
      ami.taille = mix(t * 1.9, t, k);
    }, doux);
  },
  /** Il éternue : la figurine sort rouge comme un fer, et elle fume. */
  async dragon(c, a, ami) {
    await ami.tourner(-1.15);
    ami.dire("A… a…");
    await c.faire(900, (k) => (ami.ecrase = 0.16 * k + Math.sin(k * 40) * 0.015));
    ami.taire();
    ami.ecrase = -0.12;
    ami.dire("TCHOUM", "grosse");
    son("fracas");
    note(140, 0, 0.5, 0.25, { forme: "sawtooth", vers: 50, filtre: [900, 200] });
    a.humeur = "choque";
    await c.faire(620, (k) => {
      for (let i = 0; i < 5; i++) grain({ x: ami.x - ami.taille * 0.7, y: ami.y - ami.taille * 1.25 + hasard(-8, 8), vx: hasard(-620, -300), vy: hasard(-130, 60), g: -120, r: hasard(9, 22), vie: hasard(0.35, 0.7), c: choisir(["#ff8a1f", "#ffcf3d", "#ff5a1a", "#fff2a8"]) });
      const q = Math.min(1, k * 1.5);
      a.teinte = [mix(1, 1.5, q), mix(1, 0.5, q), mix(1, 0.34, q)];
    });
    ami.ecrase = 0;
    ami.taire();
    a.humeur = "blase";
    await c.attendre(700);
    a.dire("On est bien.");
    for (let i = 0; i < 4; i++) {
      fumee(a.x, a.haut(), 4);
      await c.attendre(330);
    }
    a.taire();
    ami.humeur = "neutre";
    ami.dire("Pardon.");
    await c.faire(800, (k) => {
      a.angle = 0.18 + Math.sin(k * 40) * 0.5 * (1 - k);
      a.teinte = [mix(1.5, 1, k), mix(0.5, 1, k), mix(0.34, 1, k)];
      if (Math.random() < 0.6) grain({ x: a.x + hasard(-40, 40), y: a.y - hasard(10, a.taille * 2.4), vx: hasard(-160, 160), vy: hasard(-60, 40), g: 300, r: hasard(3, 8), vie: 0.7, c: "#ff9a3c" });
    });
    await c.attendre(400);
    ami.taire();
  },
  /** Elle change la figurine en une autre, qui ne comprend pas. */
  async sorciere(c, a, ami) {
    const autre: Id = a.id === "chat" ? "gorille" : "chat";
    const double = await c.figurine(autre, { vu: false });
    ami.dire("Abracadabra.");
    await c.faire(700, (k) => {
      ami.penche = Math.sin(k * 20) * 0.1;
      const p = k * 9;
      grain({ x: a.x + Math.cos(p) * a.taille, y: a.y - a.taille * 1.2 + Math.sin(p) * a.taille * 0.7, r: hasard(4, 9), vie: 0.6, c: choisir(["#a35bff", "#7ee08c", "#ffd35c"]) });
    });
    ami.taire();
    const change = async () => {
      fumee(a.x, a.y - a.taille * 1.1, 30);
      glisse(300, 1200, 0.3, 0.08);
      a.devenir(double);
      a.taille *= autre === "gorille" ? 0.95 : 1;
      await c.faire(220, (k) => (a.ecrase = -0.3 * (1 - k)));
    };
    const t = a.taille;
    await change();
    a.taille = t * 0.82;
    a.humeur = "surpris";
    await c.attendre(500);
    a.dire(autre === "chat" ? "Habiboo ?" : "C'est lourd, ici.");
    if (autre === "chat") habiboo(1, 0.25);
    await c.faire(1500, (k) => (a.regard = Math.sin(k * 9) * 0.6));
    a.taire();
    ami.dire("Mauvais livre.");
    await c.attendre(1200);
    ami.taire();
    await change();
    a.taille = t;
    double.partir();
    a.humeur = "sceptique";
    await c.attendre(700);
  },
  /** Plus de gravité, pour eux deux seulement. */
  async astronaute(c, a, ami) {
    ami.dire("Accroche-toi.");
    await c.attendre(800);
    ami.taire();
    glisse(120, 480, 1.4, 0.08);
    const ya = a.y;
    const yb = ami.y;
    const ga = a.taille * a.stature * 0.5;
    const xa = a.x;
    a.humeur = "emerveille";
    await c.faire(4200, (k) => {
      const m = Math.min(1, k * 2.2) * Math.min(1, (1 - k) * 7);
      a.penche = -k * Math.PI * 2 * 1.0;
      const cy = ya - ga - doux(m) * Math.min(a.taille * 0.9, 110);
      a.x = xa + ga * Math.sin(a.penche) + Math.sin(k * 7) * 20 * m;
      a.y = cy + ga * Math.cos(a.penche);
      ami.y = yb - doux(m) * 90 - Math.sin(k * 12) * 6;
      ami.penche = Math.sin(k * 6) * 0.4 * m;
      a.jA = Math.sin(k * 26) * 0.4;
      a.jB = -a.jA;
    });
    a.penche = 0;
    a.x = xa;
    a.y = ya;
    son("fracas");
    poussiere(xa, ya, 18);
    await c.faire(260, (k) => (a.ecrase = -0.3 * (1 - k)));
    a.humeur = "langue";
    a.dire("Encore.");
    await c.attendre(1000);
    a.taire();
  },
  /** Un nuage, et ils ont échangé leur place. */
  async ninja(c, a, ami) {
    const xa = a.x;
    const xb = ami.x;
    const ta = a.taille;
    const tb = ami.taille;
    ami.dire("Substitution.");
    await c.attendre(700);
    ami.taire();
    for (let i = 0; i < 5; i++) {
      fumee(a.x, a.y - a.taille, 16);
      fumee(ami.x, ami.y - ami.taille, 12);
      son("carte");
      const inverse = i % 2 === 0;
      a.x = inverse ? xb : xa;
      a.taille = inverse ? tb * 0.95 : ta;
      ami.x = inverse ? xa : xb;
      ami.taille = inverse ? ta * 0.92 : tb;
      a.humeur = "surpris";
      await c.attendre(i === 4 ? 200 : 170);
    }
    a.humeur = "inquiet";
    a.dire("C'est haut, là-haut.");
    ami.angle = 0.1;
    await c.attendre(1900);
    a.taire();
    fumee(a.x, a.y - 30, 16);
    fumee(ami.x, ami.y - 60, 20);
    son("carte");
    a.x = xa;
    a.taille = ta;
    ami.x = xb;
    ami.taille = tb;
    await c.attendre(300);
  },
  /** Le duel : l'un grandit, l'autre rapetisse. */
  async cowboy(c, a, ami) {
    const ta = a.taille;
    const tb = ami.taille;
    ami.dire("Cette loge est trop petite pour nous deux.");
    await c.attendre(1700);
    ami.taire();
    a.humeur = "defi";
    await c.attendre(500);
    note(1800, 0, 0.12, 0.3, { forme: "square", vers: 200, filtre: [1800, 500] });
    son("tampon");
    fumee(ami.x - 20, ami.y - ami.taille * 1.2, 8);
    a.humeur = "surpris";
    await c.faire(420, (k) => {
      a.taille = mix(ta, ta * 0.4, k);
      ami.taille = mix(tb, tb * 1.7, k);
    }, elastique);
    glisse(900, 1600, 0.2, 0.06);
    a.dire("Et maintenant ?");
    await c.attendre(1300);
    a.taire();
    ami.dire("Là, ça va.");
    await c.attendre(1300);
    ami.taire();
    await c.faire(420, (k) => {
      a.taille = mix(ta * 0.4, ta, k);
      ami.taille = mix(tb * 1.7, tb, k);
    }, elastique);
  },
  /** Elle creuse, trouve une pièce, et la garde. */
  async pirate(c, a, ami) {
    ami.dire("C'est ici.");
    for (let i = 0; i < 5; i++) {
      son("pose");
      poussiere(ami.x - 20, ami.y, 8, 200);
      await c.faire(200, (k) => (ami.penche = Math.sin(k * Math.PI) * 0.3));
    }
    ami.taire();
    son("caisse");
    let py = ami.y;
    const x = (a.x + ami.x) / 2;
    const p = c.poser(el("piece-volante"));
    p.style.left = `${x - 26}px`;
    a.humeur = "emerveille";
    await c.faire(700, (k) => {
      py = ami.y - arc(k) * 130;
      p.style.top = `${py - 52}px`;
      p.style.rotate = `${k * 360}deg`;
    });
    a.dire("Un Minax !");
    await c.attendre(900);
    a.taire();
    a.humeur = "decu";
    ami.dire("Mon Minax.");
    await c.faire(300, (k) => {
      p.style.left = `${mix(x - 26, ami.x - 26, k)}px`;
      p.style.scale = `${1 - k}`;
    });
    p.remove();
    await c.attendre(1300);
    ami.taire();
  },
  /** Elle chante : la figurine se croit sous l'eau. */
  async sirene(c, a, ami) {
    for (const [i, f] of [523, 659, 784, 1046].entries()) note(f, i * 0.18, 0.5, 0.1);
    ami.dire("La la laaa");
    a.humeur = "amoureux";
    await c.attendre(1000);
    ami.taire();
    a.dire("Blub.");
    await c.faire(2600, (k) => {
      a.penche = Math.sin(k * 14) * 0.12;
      a.angle = 0.18 + Math.sin(k * 7) * 0.5;
      if (Math.random() < 0.35) grain({ x: a.x + hasard(-60, 60), y: a.y - hasard(0, a.taille * 2), vx: hasard(-10, 10), vy: hasard(-170, -80), r: hasard(5, 13), vie: hasard(0.8, 1.5), c: "rgb(170 226 244 / .75)" });
    });
    a.taire();
    a.humeur = "gene";
    papiers(a.x, a.haut(), 0);
    a.dire("J'ai rien dit.");
    await c.attendre(1200);
    a.taire();
  },
};
void entre;
