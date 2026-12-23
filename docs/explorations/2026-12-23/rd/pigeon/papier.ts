/** Le papier : une feuille froissée, écrite à la main, dont chaque mot se soulève, se cerne au crayon rouge ou se retourne. */
import { attendre, calme } from "../commun/kit";
import { basculer as sonBascule, crayon, froisser } from "./voix";

/** Le froissé, calculé une fois : des facettes de papier, chacune inclinée à sa façon, et la lumière qui tombe dessus. */
function froisse(l: number, h: number) {
  const c = document.createElement("canvas");
  c.width = l;
  c.height = h;
  const g = c.getContext("2d")!;
  const image = g.createImageData(l, h);
  const lumiere = new Float32Array(l * h);
  for (const [cote, force, arete] of [[210, 0.022, 0.035], [96, 0.02, 0.05], [38, 0.012, 0.09]]) {
    const [nx, ny] = [Math.ceil(l / cote) + 2, Math.ceil(h / cote) + 2];
    const pts = Array.from({ length: nx * ny }, (_, i) => ({ x: ((i % nx) - 0.5 + Math.random() * 0.9) * cote, y: (Math.floor(i / nx) - 0.5 + Math.random() * 0.9) * cote, a: Math.random() * 6.28, k: (Math.random() - 0.5) * 2 }));
    for (let y = 0; y < h; y++)
      for (let x = 0; x < l; x++) {
        // Des plis un peu tordus, pas des vitres
        const u = x + Math.sin(y * 0.021 + cote) * 16 + Math.sin(x * 0.037 + y * 0.05) * 7;
        const v = y + Math.sin(x * 0.019) * 16 + Math.sin(y * 0.041 - x * 0.033) * 7;
        const [i, j] = [Math.floor(u / cote), Math.floor(v / cote)];
        let [d1, d2] = [1e9, 1e9];
        let p = pts[0];
        for (let b = Math.max(0, j - 1); b <= Math.min(ny - 1, j + 2); b++)
          for (let a = Math.max(0, i - 1); a <= Math.min(nx - 1, i + 2); a++) {
            const q = pts[b * nx + a];
            const d = Math.hypot(q.x - u, q.y - v);
            if (d < d1) [d2, d1, p] = [d1, d, q];
            else if (d < d2) d2 = d;
          }
        const pli = (d2 - d1) / cote;
        lumiere[y * l + x] += p.k * force + ((Math.cos(p.a) * (u - p.x) + Math.sin(p.a) * (v - p.y)) / cote) * force * 1.3 + (pli < arete ? (1 - pli / arete) * force * (p.k > 0 ? 1.7 : -2.1) : 0);
      }
  }
  for (let i = 0; i < l * h; i++) {
    const k = 0.955 + lumiere[i] + (Math.random() - 0.5) * 0.014;
    image.data.set([Math.min(255, 255 * k), Math.min(255, 247 * k), Math.min(255, 226 * (k * 0.92 + 0.08)), 255], i * 4);
  }
  g.putImageData(image, 0, 0);
  return c.toDataURL("image/jpeg", 0.86);
}
export const poserGrain = () => document.documentElement.style.setProperty("--grain", `url(${froisse(640, 420)})`);

/** Un bord déchiré : un contour en dents irrégulières, en pourcentages. */
function dechire() {
  const pts: string[] = [];
  const j = (n: number) => Math.random() * n;
  for (let i = 0; i <= 34; i++) pts.push(`${(i / 34) * 100}% ${j(1.5)}%`);
  for (let i = 1; i <= 22; i++) pts.push(`${100 - j(0.9)}% ${(i / 22) * 100}%`);
  for (let i = 33; i >= 0; i--) pts.push(`${(i / 34) * 100}% ${100 - j(2)}%`);
  for (let i = 21; i > 0; i--) pts.push(`${j(0.9)}% ${(i / 22) * 100}%`);
  return `polygon(${pts.join(",")})`;
}

const CERNE = ["M8 22C6 9 30 3 58 4s39 9 37 20-22 17-49 16S7 35 10 20 34 5 50 6", "M12 30C2 16 22 4 52 4s46 10 43 21-26 16-50 15S3 32 9 18 40 3 62 6"];

export class Papier {
  readonly el = document.createElement("div");
  private fond = document.createElement("i");
  private ligne = document.createElement("p");
  private tube = document.createElement("i");
  private suiveur: ResizeObserver;
  mots: HTMLButtonElement[] = [];
  constructor(hote: HTMLElement) {
    this.el.className = "pli";
    this.fond.className = "pli-fond";
    this.fond.style.clipPath = dechire();
    this.ligne.className = "pli-mots";
    this.tube.className = "pli-tube";
    const feuille = document.createElement("div");
    feuille.className = "pli-feuille";
    feuille.append(this.fond, this.ligne);
    this.el.append(feuille, this.tube);
    hote.replaceChildren(this.el);
    this.suiveur = new ResizeObserver(() => this.ajuster());
    this.suiveur.observe(hote);
  }
  /** `quand` : ce qui se passe quand on touche un mot ; sans lui, les mots ne se touchent pas. */
  ecrire(mots: readonly string[], quand?: (i: number) => void, pied = "") {
    this.mots = mots.map((mot, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "mot";
      b.disabled = !quand;
      b.innerHTML = `<span class="mot-dos"></span><span class="mot-lettres"></span>`;
      b.style.setProperty("--penche", `${((i * 37) % 5) * 0.5 - 1}deg`);
      if (quand) b.addEventListener("click", () => quand(i));
      return b;
    });
    this.ligne.replaceChildren(...this.mots.flatMap((b, i) => (mots[i].endsWith("'") ? [b] : [b, " "])));
    this.mots.forEach((_, i) => this.lettres(i, mots[i]));
    if (pied) this.ligne.append(Object.assign(document.createElement("span"), { className: "pli-pied", textContent: pied }));
    this.ajuster();
  }
  lettres(i: number, texte: string) {
    this.mots[i].querySelector(".mot-lettres")!.textContent = texte;
  }
  /** La plus grande écriture qui tient sur la feuille. */
  ajuster() {
    const { ligne } = this;
    if (!ligne.clientHeight) return;
    const max = Math.min(46, ligne.clientWidth / 8.5);
    for (let t = max; t >= 17; t -= 1) {
      ligne.style.fontSize = `${t}px`;
      if (ligne.scrollHeight <= ligne.clientHeight + 1 && ligne.scrollWidth <= ligne.clientWidth + 1) break;
    }
  }
  async derouler() {
    froisser(0.6);
    this.el.classList.remove("roule");
    this.el.classList.add("deroule");
    await attendre(calme ? 60 : 620);
    this.el.classList.remove("deroule");
    this.ajuster();
  }
  async rouler() {
    froisser(0.5);
    this.el.classList.add("roule");
    await attendre(calme ? 60 : 520);
  }
  lever(i: number | null) {
    this.mots.forEach((m, k) => m.classList.toggle("leve", k === i));
  }
  cerner(i: number, oui: boolean) {
    const b = this.mots[i];
    b.classList.toggle("cerne", oui);
    b.setAttribute("aria-pressed", String(oui));
    b.querySelector("svg")?.remove();
    if (!oui) return;
    crayon();
    b.insertAdjacentHTML("beforeend", `<svg viewBox="0 0 100 44" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="${CERNE[i % 2]}"/></svg>`);
  }
  /** Le mot se retourne comme une tuile, et montre `texte` ; sa place s'élargit ou se resserre en même temps. */
  async basculer(i: number, texte: string, classe = "") {
    const b = this.mots[i];
    sonBascule();
    const avant = b.offsetWidth;
    if (!calme) {
      b.animate([{ transform: "perspective(400px) translateY(0) rotateX(0)" }, { transform: "perspective(400px) translateY(-8px) rotateX(90deg)" }], { duration: 170, easing: "ease-in", fill: "forwards" });
      await attendre(170);
    }
    this.lettres(i, texte);
    if (classe) b.classList.add(...classe.split(" "));
    b.getAnimations().filter((a) => !(a instanceof CSSAnimation || a instanceof CSSTransition)).forEach((a) => a.cancel());
    this.ajuster();
    if (calme) return;
    const apres = b.offsetWidth;
    b.animate([{ width: `${avant}px`, transform: "perspective(400px) translateY(-8px) rotateX(-90deg)" }, { width: `${apres}px`, transform: "perspective(400px) translateY(-5px) rotateX(12deg)", offset: 0.7 }, { width: `${apres}px`, transform: "perspective(400px) translateY(0) rotateX(0)" }], { duration: 300, easing: "cubic-bezier(.2,.8,.3,1)" });
    await attendre(300);
  }
  /** Une petite tête épinglée sur un mot : celui qui l'a changé. */
  epingler(i: number, portrait: string, nom: string) {
    const img = new Image();
    img.src = portrait;
    img.alt = nom;
    img.className = "epingle";
    this.mots[i].append(img);
  }
  /** Où est le rouleau (le milieu haut de la feuille), dans la page. */
  milieu() {
    const r = this.el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + 14 };
  }
  retirer() {
    this.suiveur.disconnect();
    this.el.remove();
  }
}
