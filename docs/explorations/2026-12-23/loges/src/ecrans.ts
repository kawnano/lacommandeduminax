/** Les images vivantes d'une loge : les affiches des jeux, la télé, la borne d'arcade, l'ardoise, les portraits. */
import { lien } from "./adresses";
import type { Ecran } from "./format";
import type { Moteur } from "./moteur";

/** Les affiches que l'on peut accrocher, dans l'ordre des versions de l'objet « affiche-jeu ». */
export const AFFICHES = [
  ["course", "La course du rat"], ["lucarne", "La lucarne"], ["neuf", "Les neuf vies"], ["poids", "Le poids lourd"], ["bal", "Le bal masqué"], ["plus", "Plus ou moins"],
  ["tour", "La tour du Roi gobelin"], ["etage", "Dernier étage"], ["balance", "La balance"], ["nain", "Le nain et les 5 questions"], ["contrat", "Le contrat"], ["file", "La file"], ["tierlist", "Tierlist"],
] as const;
export const PORTRAITS = ["nain", "gobelin", "chat", "parrain", "randonneur", "coureur", "gorille", "ours", "durag", "fee"] as const;

const toile = (l: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = l;
  c.height = h;
  return [c, c.getContext("2d")!] as const;
};

export function creerEcrans(moteur: Moteur) {
  const images = new Map<string, { t: WebGLTexture | null; tour: number }>();
  let tour = 0;
  function image(adresse: string) {
    let q = images.get(adresse);
    if (!q) {
      const neuve: { t: WebGLTexture | null; tour: number } = (q = { t: null, tour });
      images.set(adresse, neuve);
      const i = new Image();
      i.decoding = "async";
      i.onload = () => void i.decode().catch(() => {}).then(() => images.get(adresse) === neuve && (neuve.t = moteur.texture(i)));
      i.src = adresse;
    }
    q.tour = tour;
    return q.t;
  }

  // La télé : un dessin animé minuscule, le rat qui court devant la ville.
  const [tele, gt] = toile(128, 96);
  const [borne, gb] = toile(112, 84);
  let tTele: WebGLTexture | null = null;
  let tBorne: WebGLTexture | null = null;
  let tArdoise: WebGLTexture | null = null;
  let vues = new Set<string>();
  let quand = -1;

  function dessinerTele(t: number) {
    const g = gt;
    const ciel = g.createLinearGradient(0, 0, 0, 70);
    ciel.addColorStop(0, "#2b3f86");
    ciel.addColorStop(1, "#f08a6a");
    g.fillStyle = ciel;
    g.fillRect(0, 0, 128, 96);
    g.fillStyle = "#ffe9b0";
    g.beginPath();
    g.arc(96, 30, 11, 0, 7);
    g.fill();
    for (const [k, c, base] of [[0.25, "#54467f", 66], [0.6, "#33305c", 74]] as const) {
      g.fillStyle = c;
      for (let i = -1; i < 9; i++) {
        const x = i * 20 - ((t * 60 * k) % 20);
        const n = Math.floor((t * 60 * k) / 20) + i;
        const h = 20 + ((n * 7919) % 5) * 5;
        g.fillRect(x, base - h, 17, h + 30);
      }
    }
    g.fillStyle = "#1d1a33";
    g.fillRect(0, 78, 128, 18);
    // le coureur, en trois ronds, et ce qu'il poursuit
    const y = 66 - Math.abs(Math.sin(t * 9)) * 5;
    g.fillStyle = "#c9ccd6";
    g.beginPath();
    g.ellipse(48, y + 4, 9, 7, 0, 0, 7);
    g.arc(56, y - 4, 7, 0, 7);
    g.fill();
    g.fillStyle = "#f4a9b5";
    g.beginPath();
    g.arc(52, y - 11, 4, 0, 7);
    g.arc(60, y - 11, 4, 0, 7);
    g.fill();
    g.strokeStyle = "#c9ccd6";
    g.lineWidth = 2.5;
    for (const s of [0, Math.PI]) {
      g.beginPath();
      g.moveTo(47, y + 9);
      g.lineTo(47 + Math.sin(t * 14 + s) * 8, 77);
      g.stroke();
    }
    g.fillStyle = "#ffd257";
    g.beginPath();
    g.arc(88 + Math.sin(t * 2) * 5, 68 + Math.cos(t * 7) * 3, 5, 0, 7);
    g.fill();
  }
  function dessinerBorne(t: number) {
    const g = gb;
    g.fillStyle = "#0b0a24";
    g.fillRect(0, 0, 112, 84);
    g.fillStyle = "#5a6bd8";
    for (let i = 0; i < 22; i++) g.fillRect((i * 37) % 112, (i * 23 + t * (10 + (i % 3) * 9)) % 84, 1.5, 1.5);
    const pas = Math.floor(t * 2.4);
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 6; i++) {
        if ((i * 5 + j * 3 + Math.floor(t / 1.3)) % 7 === 0) continue;
        g.fillStyle = ["#ff6fb0", "#ffd257", "#69e0c0"][j];
        const x = 12 + i * 14 + ((pas % 8) - 4) * (pas % 16 < 8 ? 1 : -1);
        const y = 10 + j * 13;
        g.fillRect(x + 2, y, 6, 8);
        g.fillRect(x, y + 3, 10, 4);
        g.fillStyle = "#0b0a24";
        g.fillRect(x + 3, y + 3, 1.6, 2);
        g.fillRect(x + 6, y + 3, 1.6, 2);
      }
    const x = 56 + Math.sin(t * 1.6) * 34;
    g.fillStyle = "#fff";
    g.fillRect(x - 6, 74, 12, 4);
    g.fillRect(x - 1.5, 70, 3, 5);
    g.fillStyle = "#ffd257";
    g.fillRect(x - 1, 70 - ((t * 90) % 66), 2, 6);
  }
  function ardoise() {
    const [c, g] = toile(512, 290);
    const dessiner = (tetes: HTMLImageElement[]) => {
      g.clearRect(0, 0, 512, 290);
      const lignes = [["S", "#f0705a", 2], ["A", "#f4a94e", 3], ["B", "#f0d060", 1], ["C", "#8fce7a", 3], ["D", "#7fb0e6", 1]] as const;
      let k = 0;
      lignes.forEach(([n, teinte, nb], i) => {
        const y = 14 + i * 53;
        g.strokeStyle = "rgb(255 255 255 / .28)";
        g.lineWidth = 2;
        g.strokeRect(14, y, 484, 47);
        g.fillStyle = teinte;
        g.fillRect(16, y + 2, 54, 43);
        g.fillStyle = "#23201c";
        g.font = "30px Bungee, sans-serif";
        g.textAlign = "center";
        g.fillText(n, 43, y + 35);
        for (let q = 0; q < nb; q++, k++) if (tetes[k]?.complete) g.drawImage(tetes[k], 80 + q * 50, y + 1, 45, 45);
      });
      tArdoise = moteur.texture(c, tArdoise ?? undefined);
    };
    const tetes = PORTRAITS.map((id) => {
      const i = new Image();
      i.onload = () => dessiner(tetes);
      i.src = lien(`/bande/portraits/${id}-128.webp`);
      return i;
    });
    dessiner(tetes);
  }

  return {
    /** L'image de cet écran, ou rien tant qu'elle n'est pas prête. `n` : la version de l'objet. */
    texture(quoi: Ecran["quoi"], n: number, allume: boolean): WebGLTexture | null {
      if (quoi === "affiche") return image(lien(`/jeux/affiches/${AFFICHES[n % AFFICHES.length][0]}.webp`));
      if (quoi === "photo") return image(lien(`/bande/portraits/${PORTRAITS[n % PORTRAITS.length]}-256.webp`));
      if (quoi === "ardoise") {
        if (!tArdoise) ardoise();
        return tArdoise;
      }
      vues.add(quoi);
      return allume ? (quoi === "tele" ? tTele : tBorne) : null;
    },
    /** Oublie les images qu'on n'a pas revues depuis la loge d'avant. */
    menage() {
      for (const [a, q] of images)
        if (q.tour < tour) {
          moteur.gl.deleteTexture(q.t);
          images.delete(a);
        }
      tour++;
    },
    /** Redessine les écrans allumés, une douzaine de fois par seconde. */
    vivre(t: number, calme: boolean) {
      if (!vues.size || t - quand < 0.085 || (calme && quand >= 0)) return;
      quand = t;
      if (vues.has("tele")) {
        dessinerTele(t);
        tTele = moteur.texture(tele, tTele ?? undefined);
      }
      if (vues.has("borne")) {
        dessinerBorne(t);
        tBorne = moteur.texture(borne, tBorne ?? undefined);
      }
      vues = new Set();
    },
  };
}
