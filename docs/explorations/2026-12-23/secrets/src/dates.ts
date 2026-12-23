/** Ce qui n'arrive qu'à certaines dates, ou à certaines heures. */
import { aCote, borne, choisir, demander, elastique, el, entre, H, hasard, L, mix, note, ordi, poussiere, sol, son, T, tous, type Acteur, type Id, type Scene } from "./noyau";

/** Le 1er avril, les affiches disent exactement le contraire. */
const ENVERS: Record<string, [string, string]> = {
  contrat: ["Le bénévolat", "Missions sans intérêt"],
  course: ["La sieste du rat", "Le fisc dort aussi"],
  lucarne: ["La touche", "Foot à petites têtes"],
  poids: ["Le poids plume", "Le premier dehors gagne"],
  bal: ["Le bal démasqué", "On sait tous qui c'est"],
  plus: ["Bof ou bof", "Compare, puis oublie"],
  neuf: ["Les huit vies", "Il en a déjà perdu une"],
  tour: ["Le rez-de-chaussée du Roi", "Pas d'étage, pas de règne"],
  balance: ["La tombe", "Personne ne dit rien"],
  etage: ["Premier sous-sol", "Une question. Facile."],
  file: ["Le troupeau", "Passez tous en même temps"],
  nain: ["Le géant et la question", "Il n'en a qu'une"],
  tierlist: ["Tout en D", "Ça va plus vite"],
};
export async function avril(c: Scene) {
  const cartes = tous(".grille-jeux .carte-jeu");
  son("disque");
  for (const e of cartes) {
    const nom = e.querySelector<HTMLElement>(".carte-jeu-nom");
    const sous = e.querySelector<HTMLElement>(".carte-jeu-accroche");
    const m = ENVERS[e.dataset.jeu ?? ""];
    if (!nom || !m) continue;
    const avant = [nom.innerHTML, sous?.innerHTML ?? ""];
    c.ensuite(() => {
      nom.innerHTML = avant[0];
      if (sous) sous.innerHTML = avant[1];
      e.classList.remove("envers");
    });
    aCote(
      c.faire(420, (k) => {
        e.style.transform = `perspective(700px) rotateY(${k < 0.5 ? k * 180 : (k - 1) * 180}deg)`;
        if (k >= 0.5 && !e.classList.contains("envers")) {
          nom.textContent = m[0];
          if (sous) sous.textContent = m[1];
          e.classList.add("envers");
        }
        if (k === 1) e.style.transform = "";
      }),
    );
    c.ensuite(() => (e.style.transform = ""));
    son("carte");
    await c.attendre(90);
  }
  await c.attendre(2600);
  const n = await c.figurine("nain", { taille: T() * 0.9, x: L() * (ordi() ? 0.86 : 0.78), y: sol() + T() * 4, angle: -0.35, humeur: "fourire" });
  await c.faire(400, (k) => (n.y = mix(sol() + T() * 4, sol(), k)), elastique);
  n.dire("On a tout refait cette nuit.");
  await c.attendre(2300);
  n.humeur = "clin";
  n.dire("T'aimes pas ?");
  await demander(c, ["C'était mieux avant"], L() / 2, ordi() ? sol() - T() * 1.6 : sol() - T() * 4.9, 15000);
  n.taire();
  await c.faire(320, (k) => (n.y = mix(sol(), sol() + T() * 4, k)), entre);
}

/** Le jour de la déclaration, le Contrôleur s'installe sur le site et compte tout. */
export async function impots(c: Scene) {
  const t = T() * 0.9;
  const S = sol();
  const a = await c.figurine("controleur", { taille: t, x: L() * (ordi() ? 0.9 : 0.8), y: S + t * 4, angle: -0.4, humeur: "suspicieux" });
  await c.faire(520, (k) => (a.y = mix(S + t * 4, S, k)), elastique);
  a.dire("Faites comme si j'étais pas là.");
  let mx = L() / 2;
  c.ecouter(window, "pointermove", (e) => (mx = e.clientX));
  const suivre = c.toujours(() => (a.regard = borne((mx - a.x) / 420, -0.7, 0.4)));
  const carnet = c.poser(el("carnet", "<small>Relevé du jour</small>"));
  const LIGNES = ["Un clic", "Un regard", "Un clic, encore", "Hésitation", "Usage du pouce", "Bonne humeur"];
  let n = 0;
  aCote(c.attendre(2000).then(() => a.taire()));
  await c.geste<true>(40000, (ok) =>
    c.ecouter(window, "pointerdown", () => {
      if (n >= LIGNES.length) return;
      const l = el("releve-ligne", `<span>${LIGNES[n]}</span><b>${(0.1 * (n + 1)).toFixed(1).replace(".", ",")}</b>`);
      carnet.append(l);
      note(1500, 0, 0.04, 0.08, { forme: "square", filtre: [2400] });
      a.humeur = "concentre";
      n++;
      if (n === 2) a.dire("Noté.");
      if (n === 4) a.dire("Continuez, continuez.");
      if (n === LIGNES.length) aCote(c.attendre(500).then(() => ok(true)));
    }),
  );
  carnet.append(el("releve-ligne total", "<span>Total</span><b>2,1</b>"));
  son("caisse");
  a.humeur = "content";
  a.dire("Ça fera 2,1 Minax.");
  const r = await demander(c, ["Contester", "Pleurer"], L() / 2, H() * 0.6);
  if (r === "Pleurer") {
    a.humeur = "gene";
    a.dire("Oh non. Pas ça.");
    await c.attendre(1500);
    carnet.classList.add("dechire");
    son("fracas");
    a.dire("C'est bon pour cette fois. Je repasse demain.");
  } else {
    a.humeur = "blase";
    a.dire("Reçu. Réponse sous quatorze mois.");
    son("tampon");
  }
  await c.attendre(2200);
  a.taire();
  suivre();
  a.regard = 0;
  await a.aller(L() + 160, ordi() ? 380 : 240, 10);
}

const REVES: [Id, string, string][] = [
  ["gobelin", "…encore un étage…", "Elle était finie. Elle était si belle."],
  ["ours", "…un petit… streaaam…", "Y avait du monde dans le chat."],
  ["parrain", "…pas de témoins…", "J'ai parlé ?"],
  ["coureur", "…je signe…", "J'ai signé où ?"],
  ["chat", "…habi…boo…", "Habiboo ?!"],
];
/** La nuit, l'un d'eux traverse la page en dormant. On peut le laisser faire, ou pas. */
export async function somnambule(c: Scene) {
  const t = T();
  const [id, reve, mot] = choisir(REVES);
  const S = sol();
  const a = await c.figurine(id, { taille: t, x: -t * 1.4, y: S, angle: 1, humeur: "dort" });
  note(330, 0, 0.9, 0.05);
  note(247, 0.5, 1.2, 0.05);
  let reveille = false;
  const marche = c.toujours((dt) => {
    a.x += (ordi() ? 74 : 42) * dt;
    a.marche = 3.4;
    a.penche = Math.sin(a.x / 34) * 0.07;
  });
  aCote(
    (async () => {
      for (;;) {
        await c.attendre(1500);
        if (reveille) return;
        a.dire(reve);
        await c.attendre(1900);
        if (reveille) return;
        a.taire();
      }
    })(),
  );
  const touche = await c.geste<true>(ordi() ? 22000 : 13000, (ok) => {
    c.ecouter(window, "pointerdown", (e) => Math.abs(e.clientX - a.x) < t && e.clientY > a.haut() && e.clientY < a.y && ok(true));
    c.toujours(() => a.x > L() + t * 1.4 && ok(undefined as never));
  });
  reveille = true;
  if (!touche) return;
  marche();
  a.marche = a.jA = a.jB = a.penche = 0;
  a.taire();
  son("tampon");
  a.humeur = "choque";
  await a.sauter(t * 0.7);
  poussiere(a.x, S, 10);
  await a.tourner(0);
  a.dire(id === "chat" ? "HA ?!" : "Où je suis ?");
  await c.attendre(1500);
  a.humeur = "gene";
  a.dire(mot);
  await c.attendre(2000);
  a.taire();
  await a.aller(-t * 1.6, ordi() ? 620 : 380, 17);
}
void hasard;
export type { Acteur };
