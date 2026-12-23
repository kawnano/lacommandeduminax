/** Trier les trente idées : garder ou refuser d'un geste. Ce qu'on garde a son panneau sur le terrain, ce qu'on refuse a sa tombe. */
import { $, borne, calme, fichier } from "../commun/kit";
import { IDEES, TAILLES, type Idee } from "./textes";

const CLE = "minax-rd-trente-idees";
const page = $("#page");
const pile = $(".pile");
const rang = $(".rang");
let avis: Record<string, boolean> = {};
let ordre: string[] = [];
try {
  const lu = JSON.parse(localStorage.getItem(CLE) ?? "{}") as { avis?: Record<string, boolean>; ordre?: string[] };
  ordre = (lu.ordre ?? []).filter((id) => IDEES.some((i) => i.id === id));
  avis = Object.fromEntries(ordre.map((id) => [id, !!lu.avis?.[id]]));
} catch {
  // Pas de mémoire sur cet appareil : on trie pour cette fois.
}
const garder = () => {
  try {
    localStorage.setItem(CLE, JSON.stringify({ avis, ordre }));
  } catch {
    // Même chose.
  }
};
const idee = (id: string) => IDEES.find((i) => i.id === id)!;
const image = (i: Idee) => fichier(`/images/${i.id}.webp`);
const restantes = () => IDEES.filter((i) => !(i.id in avis));
/** L'idée qu'on a rappelée depuis le terrain passe devant. */
let rappel: Idee | null = null;
const file = () => (rappel ? [rappel, ...restantes()] : restantes());

const el = <K extends keyof HTMLElementTagNameMap>(nom: K, classe = "", texte = "") => {
  const e = document.createElement(nom);
  if (classe) e.className = classe;
  if (texte) e.textContent = texte;
  return e;
};
function carte(i: Idee) {
  const c = el("article", "carte");
  const im = el("img");
  im.src = image(i);
  im.alt = "";
  const t = el("div", "texte");
  const bas = el("div", "bas");
  bas.append(el("span", "", `À construire : ${TAILLES[i.taille]}`));
  if (i.lien) {
    const a = el("a", "bouton petit", "L'essayer");
    a.href = i.lien;
    a.target = "_blank";
    a.rel = "noopener";
    bas.append(a);
  }
  t.append(el("h2", "", i.nom), el("p", "", i.dit), bas);
  c.append(im, t, el("b", "verdict oui", "On garde"), el("b", "verdict non", "Au trou"));
  return c;
}
let devant: HTMLElement | null = null;
function montrer() {
  const [une, deux] = file();
  if (!une) return bilan();
  page.dataset.ecran = "tri";
  $(".tri").hidden = false;
  $(".bilan").hidden = true;
  devant = carte(une);
  if (deux) {
    const d = carte(deux);
    d.classList.add("derriere");
    d.inert = true;
    pile.replaceChildren(d, devant);
  } else pile.replaceChildren(devant);
  glisser(devant);
}

/* ------------------------------------------------------------------ Le geste */
function glisser(c: HTMLElement) {
  let x0: number | null = null;
  let dx = 0;
  const poser = (x: number) => {
    dx = x;
    c.style.transform = x ? `translateX(${x}px) rotate(${x * 0.035}deg)` : "";
    c.querySelector<HTMLElement>(".oui")!.style.opacity = String(borne(x / 80));
    c.querySelector<HTMLElement>(".non")!.style.opacity = String(borne(-x / 80));
  };
  c.addEventListener("pointerdown", (e) => {
    if ((e.target as Element).closest("a")) return;
    x0 = e.clientX;
    c.setPointerCapture(e.pointerId);
    c.style.transition = "none";
  });
  c.addEventListener("pointermove", (e) => x0 !== null && poser(e.clientX - x0));
  const fin = () => {
    if (x0 === null) return;
    x0 = null;
    c.style.transition = "transform .25s";
    if (Math.abs(dx) > 90) void trancher(dx > 0);
    else poser(0);
  };
  c.addEventListener("pointerup", fin);
  c.addEventListener("pointercancel", () => {
    dx = 0;
    fin();
  });
}
let occupe = false;
async function trancher(oui: boolean) {
  const [i] = file();
  if (occupe || !i || !devant) return;
  occupe = true;
  devant.querySelector<HTMLElement>(oui ? ".oui" : ".non")!.style.opacity = "1";
  if (!calme) {
    // Gardée, elle va se planter à côté ; refusée, elle descend sous terre.
    const vers = oui ? "translate(34vw,30vh) rotate(8deg) scale(.12)" : "translateY(62vh) rotate(-7deg) scale(.32)";
    await devant.animate([{ transform: devant.style.transform || "none" }, { transform: vers, opacity: 0.6 }], { duration: 330, easing: "cubic-bezier(.5,0,.8,.6)", fill: "forwards" }).finished;
  }
  rappel = null;
  avis[i.id] = oui;
  ordre = [...ordre.filter((id) => id !== i.id), i.id];
  garder();
  terrain(true);
  occupe = false;
  montrer();
}
$("#garder").addEventListener("click", () => void trancher(true));
$("#refuser").addEventListener("click", () => void trancher(false));
addEventListener("keydown", (e) => {
  if (page.dataset.ecran !== "tri") return;
  if (e.key === "ArrowRight") void trancher(true);
  if (e.key === "ArrowLeft") void trancher(false);
});

/* ------------------------------------------------------------------ Le terrain */
function borneDe(i: Idee, entiere = false) {
  const oui = avis[i.id];
  const b = el("button", oui ? "piquet" : "tombe");
  b.setAttribute("aria-label", `${i.nom}, ${oui ? "gardée" : "refusée"}. Changer d'avis`);
  if (oui) {
    const im = el("img");
    im.src = image(i);
    im.alt = "";
    b.append(im);
    if (entiere) b.append(el("b", "", i.nom));
  } else if (entiere) b.append(el("b", "", i.nom), el("i", "", i.epitaphe));
  else b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8h12M8 13h8M10 18h4"/></svg>';
  b.addEventListener("click", () => {
    if (occupe) return;
    rappel = i;
    delete avis[i.id];
    ordre = ordre.filter((id) => id !== i.id);
    garder();
    terrain();
    montrer();
  });
  return b;
}
function terrain(neuf = false) {
  rang.replaceChildren(...ordre.map((id) => borneDe(idee(id))));
  const voir = $("#voir");
  voir.hidden = !ordre.length;
  voir.textContent = `${ordre.length} sur ${IDEES.length}`;
  voir.setAttribute("aria-label", `Voir tout le terrain, ${ordre.length} idées triées sur ${IDEES.length}`);
  if (neuf) rang.lastElementChild?.classList.add("neuf");
  rang.scrollTo({ left: rang.scrollWidth, behavior: neuf && !calme ? "smooth" : "auto" });
}
$("#voir").addEventListener("click", () => bilan());

/* ------------------------------------------------------------------ Le bilan */
const nombre = (n: number, un: string, des: string) => `${n || "Aucune"} ${n > 1 ? des : un}`;
function bilan() {
  const [oui, non] = [true, false].map((v) => ordre.filter((id) => avis[id] === v).map(idee));
  page.dataset.ecran = "bilan";
  $(".tri").hidden = true;
  $(".bilan").hidden = false;
  $(".bilan h2").textContent = `${nombre(oui.length, "gardée", "gardées")}, ${nombre(non.length, "enterrée", "enterrées").toLowerCase()}`;
  $("#reprendre").hidden = !restantes().length;
  $(".panneaux").replaceChildren(...oui.map((i) => borneDe(i, true)));
  $(".tombes").replaceChildren(...non.map((i) => borneDe(i, true)));
  $(".bilan").scrollTop = 0;
}
$("#reprendre").addEventListener("click", montrer);
const dire = (texte: string) => {
  const t = $(".toast");
  t.textContent = texte;
  t.hidden = false;
  setTimeout(() => (t.hidden = true), 2200);
};
$("#copier").addEventListener("click", async () => {
  const liste = (v: boolean) => ordre.filter((id) => avis[id] === v).map((id) => idee(id).nom);
  const texte = [`Les trente idées, mes choix`, `Gardées : ${liste(true).join(", ") || "aucune"}`, `Au cimetière : ${liste(false).join(", ") || "aucune"}`, ...(restantes().length ? [`Pas encore vues : ${restantes().map((i) => i.nom).join(", ")}`] : [])].join("\n");
  try {
    await navigator.clipboard.writeText(texte);
  } catch {
    // Copie refusée par le navigateur : l'ancienne méthode, qui passe presque partout.
    const z = el("textarea");
    z.value = texte;
    document.body.append(z);
    z.select();
    document.execCommand("copy");
    z.remove();
  }
  dire("Copié. Colle-le dans la conversation.");
});

terrain();
montrer();
