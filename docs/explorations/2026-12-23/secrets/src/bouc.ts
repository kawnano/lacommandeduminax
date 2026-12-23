/** Le bouc émissaire : une partie à plusieurs, perdue d'un point. Il faut un coupable, et c'est toi qui arrêtes le doigt. */
import { aCote, borne, choisir, elastique, el, L, mix, note, ordi, sol, son, T, type Acteur, type Id, type Scene } from "./noyau";
import { figurine } from "./loge";

const EQUIPE: Id[] = ["gobelin", "nain", "gorille", "parrain", "coureur"];
const EXCUSES: Partial<Record<Id, string>> = {
  gobelin: "Un roi ne perd pas.",
  nain: "J'étais trop petit pour voir.",
  gorille: "J'ai tout donné.",
  parrain: "Je n'étais pas là.",
  coureur: "J'étais en transfert.",
  chat: "Habiboo…",
};
const DEFENSES: Partial<Record<Id, string>> = {
  gobelin: "C'est la faute de la tour !",
  nain: "Moi ? J'ai même pas joué.",
  gorille: "J'ai glissé.",
  parrain: "Je veux voir mon avocat.",
  coureur: "On m'a poussé.",
  chat: "Miaou ?",
};

export async function bouc(c: Scene) {
  const t = T() * (ordi() ? 1 : 0.86);
  const S = sol();
  // Le joueur est dans l'équipe : lui aussi peut y passer.
  const moi = figurine;
  const ids = [moi, ...EQUIPE.filter((x) => x !== moi)].slice(0, ordi() ? 5 : 4);
  const eux = await Promise.all(ids.map((id, i) => c.figurine(id, { taille: t * (id === "nain" ? 1 : 0.92), x: L() * ((i + 0.5) / ids.length), y: S + t * 4.4, humeur: "decu" })));
  c.poser(el("ruban", "99 – 100"));
  note(196, 0, 0.5, 0.12, { forme: "triangle" });
  note(147, 0.5, 0.9, 0.12, { forme: "triangle" });
  await Promise.all(eux.map((a, i) => c.attendre(i * 90).then(() => c.faire(400, (k) => (a.y = mix(S + t * 4.4, S, k)), elastique))));
  await c.attendre(500);
  for (const a of eux.slice(0, 3)) {
    a.humeur = "sceptique";
    a.dire(EXCUSES[a.id] ?? "C'est pas moi.");
    await c.attendre(1150);
    a.taire();
  }

  // Tous les regards sautent de l'un à l'autre, de moins en moins vite ; un appui les arrête.
  const viser = (v: Acteur) => {
    for (const a of eux) {
      a.angle = a === v ? 0 : borne((v.x - a.x) / (t * 2), -1.15, 1.15);
      a.humeur = a === v ? "choque" : "suspicieux";
    }
  };
  let i = 0;
  let arret = false;
  let coupable: Acteur = choisir(eux);
  c.ecouter(window, "pointerdown", (e) => {
    const a = eux.find((q) => Math.abs(e.clientX - q.x) < t && e.clientY > q.haut() - 10 && e.clientY < q.y + 10);
    if (!a || arret) return;
        coupable = a;
    arret = true;
  });
  const tours = 15 + Math.floor(Math.random() * eux.length);
  for (let n = 0; n < tours && !arret; n++) {
    i = (i + 1 + (n % 3 === 2 ? 1 : 0)) % eux.length;
    viser(eux[i]);
    note(500 + (i % 5) * 70, 0, 0.06, 0.12, { forme: "square", filtre: [1800] });
    await c.attendre(130 + (n / tours) ** 2 * 420);
    if (!arret) coupable = eux[i];
  }
  viser(coupable);
  son("tampon");
  aCote(coupable.sauter(t * 0.35, 300));
  await c.attendre(350);
  const autres = eux.filter((a) => a !== coupable);
  autres[0].dire("C'est toi.", "grosse");
  await c.attendre(1100);
  autres[0].taire();
  coupable.dire(DEFENSES[coupable.id] ?? "J'ai même pas joué.");
  coupable.humeur = "inquiet";
  await c.attendre(1700);
  coupable.taire();
  // Le projecteur, et tout le monde s'écarte.
  c.voiler(`radial-gradient(ellipse ${t * 2.5}px ${t * 3.4}px at ${coupable.x}px ${S - t * 1.2}px,transparent 30%,rgb(12 12 26 / .2) 55%,rgb(12 12 26 / .72) 100%)`, 500);
  for (const a of autres) a.humeur = "blase";
  await Promise.all(autres.map((a) => a.aller(a.x < coupable.x ? -t * 2 : L() + t * 2, ordi() ? 520 : 300, 9)));
  coupable.humeur = "triste";
  await c.attendre(1000);
  // Le vrai revient sur la pointe des pieds.
  const vrai = autres.at(-1)!;
  const cote = vrai.x < coupable.x ? -1 : 1;
  const pres = borne(coupable.x + cote * t * 1.75, t, L() - t);
  vrai.humeur = "malicieux";
  await vrai.aller(pres === coupable.x ? L() / 2 : pres, ordi() ? 260 : 150, 7);
  vrai.dire("C'était moi.");
  aCote(coupable.tourner(cote * 0.9, 200));
  coupable.humeur = "choque";
  await c.attendre(1500);
  vrai.taire();
  vrai.humeur = "clin";
  coupable.humeur = "rage";
  son("erreur");
  aCote(vrai.aller(cote < 0 ? -t * 2 : L() + t * 2, ordi() ? 900 : 560, 17));
  await c.attendre(160);
  coupable.dire("Reviens là !");
  await coupable.aller(cote < 0 ? -t * 2 : L() + t * 2, ordi() ? 820 : 500, 17);
  coupable.taire();
  c.devoiler();
  await c.attendre(350);
}
