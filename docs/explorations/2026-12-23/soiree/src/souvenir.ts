/** Les images à garder : la photo quand il n'y a pas de 3D, et la carte souvenir (la photo, le classement, les trophées). */
import { portraitFigurine } from "@/lib/figurines";
import type { VueCommune } from "./commun";
import { fichier } from "./communs";

const charger = async (src: string) => {
  const i = new Image();
  i.src = src;
  await i.decode();
  return i;
};
const polices = () => Promise.allSettled([document.fonts.load("400 40px 'Bowlby One'"), document.fonts.load("600 40px Geologica")]);

/** Sans 3D : les têtes en deux rangs, avec la pose de chacun. */
export async function photoAPlat(v: VueCommune): Promise<string> {
  const c = Object.assign(document.createElement("canvas"), { width: 1280, height: 720 });
  const g = c.getContext("2d")!;
  g.fillStyle = "#2447b8";
  g.fillRect(0, 0, 1280, 720);
  for (let i = 0; i < 24; i += 2) {
    g.fillStyle = "#2f5fd8";
    g.beginPath();
    g.moveTo(640, 400);
    g.arc(640, 400, 1200, (i / 24) * 6.283, ((i + 1) / 24) * 6.283);
    g.fill();
  }
  g.fillStyle = "#f2d9a4";
  g.fillRect(0, 610, 1280, 110);
  const n = v.joueurs.length;
  await Promise.all(
    v.joueurs.map(async (j, i) => {
      const arriere = i % 2;
      const t = Math.min(300, 1900 / n);
      const x = 640 + (i - (n - 1) / 2) * Math.min(230, 1040 / n);
      const y = arriere ? 300 : 440;
      const img = await charger(j.pose ? fichier(`/soiree/tetes/${j.figurine}-${j.pose}.webp`) : fichier(portraitFigurine(j.figurine, 512))).catch(() => charger(fichier(portraitFigurine(j.figurine, 512))));
      g.drawImage(img, x - t / 2, y - t / 2, t, t);
    }),
  );
  return c.toDataURL("image/jpeg", 0.9);
}

/** La carte souvenir, en 1080 sur 1350 : à enregistrer ou à envoyer. */
export async function carteSouvenir(v: VueCommune, photo: string | null, date = new Date()): Promise<string> {
  await polices();
  const L = 1080;
  const H = 1350;
  const c = Object.assign(document.createElement("canvas"), { width: L, height: H });
  const g = c.getContext("2d")!;
  g.fillStyle = "#2447b8";
  g.fillRect(0, 0, L, H);
  for (let i = 0; i < 36; i += 2) {
    g.fillStyle = "#2c54cc";
    g.beginPath();
    g.moveTo(540, 470);
    g.arc(540, 470, 1500, (i / 36) * 6.283, ((i + 1) / 36) * 6.283);
    g.fill();
  }
  const texte = (t: string, x: number, y: number, police: string, couleur: string, aligne: CanvasTextAlign = "left", large?: number) => {
    g.font = police;
    g.fillStyle = couleur;
    g.textAlign = aligne;
    g.textBaseline = "middle";
    g.fillText(t, x, y, large);
  };
  texte("La grande soirée", 540, 92, "400 76px 'Bowlby One'", "#ffc526", "center");
  texte(date.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }), 540, 156, "600 30px Geologica", "#fff1d0", "center");
  if (photo) {
    const i = await charger(photo);
    g.save();
    g.translate(540, 500);
    g.rotate(-0.018);
    g.shadowColor = "rgb(5 15 60 / .5)";
    g.shadowBlur = 40;
    g.shadowOffsetY = 18;
    g.fillStyle = "#fffaf0";
    g.fillRect(-470, -300, 940, 620);
    g.shadowColor = "transparent";
    g.drawImage(i, -444, -276, 888, 562);
    g.restore();
  }
  const ordre = [...v.joueurs].sort((a, b) => a.place - b.place);
  const colonnes = ordre.length > 5 ? 2 : 1;
  const lignes = Math.ceil(ordre.length / colonnes);
  const pas = Math.min(84, 420 / lignes);
  await Promise.all(
    ordre.map(async (j, i) => {
      const col = Math.floor(i / lignes);
      const x = colonnes === 1 ? 260 : 74 + col * 480;
      const l = colonnes === 1 ? 560 : 452;
      const y = 880 + (i % lignes) * pas;
      const h = pas - 12;
      g.fillStyle = i ? "#142a72" : "#ffc526";
      g.beginPath();
      g.roundRect(x, y, l, h, 18);
      g.fill();
      const encre = i ? "#fff1d0" : "#142a72";
      texte(String(j.place), x + 34, y + h / 2 + 2, "400 32px 'Bowlby One'", encre, "center");
      g.fillStyle = j.couleur;
      g.beginPath();
      g.arc(x + 62 + h / 2, y + h / 2, h / 2 - 5, 0, 7);
      g.fill();
      const img = await charger(fichier(portraitFigurine(j.figurine, 128))).catch(() => null);
      if (img) g.drawImage(img, x + 67, y + 5, h - 10, h - 10);
      texte(j.nom, x + 80 + h, y + h / 2 + 2, "600 32px Geologica", encre, "left", l - h - 200);
      texte(String(j.points ?? ""), x + l - 24, y + h / 2 + 2, "400 32px 'Bowlby One'", encre, "right");
    }),
  );
  return c.toDataURL("image/png");
}
