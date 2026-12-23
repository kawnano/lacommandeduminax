/** La photo une fois prise : elle se révèle, se garde sur l'appareil, ou se prépare pour Discord. Rien n'est jamais envoyé d'ici. */
import { surnomDansPhrase } from "@/lib/bande";
import { COMPAGNONS } from "./bazar";
import { DECORS, type Scene } from "./scene";
import { icone } from "./icones";

export type Photo = { url: string; blob: Blob; l: number; h: number; nom: string; scene: Scene; bande: boolean };
const toileDe = (l: number, h: number) => { const c = document.createElement("canvas"); c.width = l; c.height = h; return c; };
const jour = () => new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });

/** Met la photo sur son papier : le bord, la légende, ou la bande de quatre. */
export async function composer(image: ImageData | ImageData[], s: Scene, nom: string): Promise<Photo> {
  await document.fonts?.load('400 40px "Bowlby One"').catch(() => {});
  await document.fonts?.load('600 40px Geologica').catch(() => {});
  let c: HTMLCanvasElement;
  const pose = (x: CanvasRenderingContext2D, i: ImageData, a: number, b: number) => { x.putImageData(i, a, b); };
  if (Array.isArray(image)) {
    const { width: l, height: h } = image[0], m = Math.round(l * 0.055), pied = Math.round(l * 0.2);
    c = toileDe(l + 2 * m, 4 * h + 4 * m + pied);
    const x = c.getContext("2d")!;
    x.fillStyle = "#fbf9f2"; x.fillRect(0, 0, c.width, c.height);
    image.forEach((i, k) => pose(x, i, m, m + k * (h + m)));
    x.fillStyle = "#1c1b19"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = `400 ${Math.round(l * 0.058)}px "Bowlby One", system-ui`;
    x.fillText("La Commande du Minax", c.width / 2, c.height - pied * 0.62);
    x.font = `600 ${Math.round(l * 0.034)}px Geologica, system-ui`; x.fillStyle = "#5c584f"; x.fillText(jour(), c.width / 2, c.height - pied * 0.27);
  } else {
    const { width: l, height: h } = image, bord = s.bord !== "aucun", legende = s.bord === "legende", m = bord ? Math.round((l * 0.045) / 0.91) : 0, bas = legende ? Math.round((l * 0.17) / 0.91) : m;
    c = toileDe(l + 2 * m, h + m + bas);
    const x = c.getContext("2d")!;
    x.fillStyle = "#fbf9f2"; x.fillRect(0, 0, c.width, c.height); pose(x, image, m, m);
    if (legende && s.legende.trim()) {
      let t = Math.round(l * 0.062); x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = "#1c1b19";
      do x.font = `600 ${t}px Geologica, system-ui`; while (x.measureText(s.legende).width > l && (t -= 2) > 10);
      x.fillText(s.legende, c.width / 2, h + m + bas * 0.5);
    }
  }
  let q = 0.93, blob: Blob;
  do blob = await new Promise<Blob>((ok, non) => c.toBlob((b) => (b ? ok(b) : non(new Error("image"))), "image/jpeg", q)); while (blob.size > 9.5e6 && (q -= 0.08) > 0.5); // Discord refuse au-delà de 10 Mo
  return { url: URL.createObjectURL(blob), blob, l: c.width, h: c.height, nom: nom + ".jpg", scene: s, bande: Array.isArray(image) };
}

type Depots = { save: (o: { filename: string; data: Blob }) => Promise<unknown> };
async function enregistrer(p: Photo) {
  const claude = (window as unknown as { claude?: { use?: (n: string) => Promise<Depots | null> } }).claude;
  if (claude?.use) { const d = await claude.use("downloads"); if (d) { await d.save({ filename: p.nom, data: p.blob }); return; } }
  const a = document.createElement("a"); a.href = p.url; a.download = p.nom; document.body.append(a); a.click(); a.remove();
}

const nommer = (id: string, debut: boolean) => { const c = COMPAGNONS[id]; return c ? (debut ? c.nom : c.nom.replace(/^L/, "l")) : surnomDansPhrase(id, { debut }); };
/** Le message proposé : qui est sur la photo, et où. */
function message(s: Scene, bande: boolean) {
  const noms = [...new Set(s.acteurs.map((a) => a.id))].map((id, i) => nommer(id, i === 0)), qui = noms.length > 1 ? `${noms.slice(0, -1).join(", ")} et ${noms.at(-1)}` : noms[0] ?? "";
  if (bande) return `${qui}, quatre poses dans le photomaton.`;
  if (s.legende.trim() && s.bord === "legende") return `${s.legende.trim()}. Sur la photo : ${qui.replace(/^(Le|La|L') ?/, (x) => x.toLowerCase())}.`;
  const jeu = DECORS[s.decor].jeu;
  return qui ? `${qui}${jeu ? `, après ${jeu}` : ""}.` : "Une photo du photomaton.";
}
const html = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const poids = (n: number) => (n > 1e6 ? `${(n / 1e6).toFixed(1).replace(".", ",")} Mo` : `${Math.round(n / 1e3)} Ko`);

/** Ouvre la photo. `avance` pendant qu'elle se révèle, `prete` quand elle est faite. */
export function ouvrirTirage(o: { apercu: string; rapport: number; scene: Scene; retoucher?: () => void; bande?: boolean }) {
  const d = document.getElementById("tirage") as HTMLDialogElement;
  let photo: Photo | null = null;
  d.className = "tirage revele"; d.dataset.bande = String(!!o.bande);
  d.innerHTML = `<button type="button" class="rond" data-fermer aria-label="Fermer">${icone("fermer")}</button>
  <div class="epreuve"><img src="${o.apercu}" alt="La photo" style="aspect-ratio:${o.rapport}"><i class="bain" aria-hidden="true"></i></div>
  <div class="suite"><p class="etat" role="status">La photo se révèle</p><div class="jauge"><i></i></div>
  <div class="gestes" hidden><button type="button" class="bouton large" data-garder>${icone("garder")}<span>Enregistrer la photo</span></button><button type="button" class="bouton second large" data-discord aria-expanded="false">${icone("bulle")}<span>Préparer pour Discord</span></button>${o.retoucher ? `<button type="button" class="bouton texte large" data-retoucher>${icone("retouche")}<span>Retoucher au studio</span></button>` : ""}<p class="mesures"></p></div>
  <div class="discord" hidden></div></div>`;
  if (!d.open) d.showModal();
  const q = <E extends HTMLElement>(x: string) => d.querySelector<E>(x)!;
  d.onclick = async (e) => {
    const b = (e.target as Element).closest<HTMLElement>("button");
    if (b?.hasAttribute("data-fermer") || (e.target === d && photo)) return d.close();
    if (!b || !photo) return;
    if (b.hasAttribute("data-garder")) { const t = b.querySelector("span")!; try { await enregistrer(photo); t.textContent = "Photo enregistrée"; } catch { t.textContent = "Enregistrement annulé"; } setTimeout(() => { t.textContent = "Enregistrer la photo"; }, 2200); }
    if (b.hasAttribute("data-retoucher")) { d.close(); o.retoucher?.(); }
    if (b.hasAttribute("data-discord")) preparer(b);
    if (b.hasAttribute("data-copier")) {
      const z = q<HTMLTextAreaElement>(".discord textarea"), t = b.querySelector("span")!;
      try { await navigator.clipboard.writeText(z.value); t.textContent = "Texte copié"; } catch { z.focus(); z.select(); t.textContent = "Sélectionné, à copier"; }
      setTimeout(() => { t.textContent = "Copier le texte"; }, 2200);
    }
  };
  function preparer(b: HTMLElement) {
    const z = q(".discord"), ouvre = z.hidden; z.hidden = !ouvre; b.setAttribute("aria-expanded", String(ouvre)); d.classList.toggle("vers-discord", ouvre);
    if (!ouvre || z.innerHTML) return;
    z.innerHTML = `<div class="salon"><img src="portraits/${html(o.scene.acteurs.find((a) => !COMPAGNONS[a.id])?.id ?? "nain")}.webp" alt=""><div><b>Toi</b><textarea id="mot" rows="2" maxlength="300" aria-label="Le message">${html(message(o.scene, !!o.bande))}</textarea><img class="jointe" src="${photo!.url}" alt="La photo jointe"></div></div><button type="button" class="bouton second large" data-copier>${icone("copier")}<span>Copier le texte</span></button><p class="aide">Enregistre la photo, puis dépose-la dans le salon avec le texte. Rien ne part d'ici tout seul.</p>`;
    z.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  return {
    avance(a: number) { d.style.setProperty("--a", String(a)); },
    prete(p: Photo) {
      photo = p; d.classList.remove("revele"); d.style.setProperty("--a", "1");
      const im = q<HTMLImageElement>(".epreuve img"); im.src = p.url; im.style.aspectRatio = String(p.l / p.h);
      q(".etat").textContent = ""; q(".gestes").hidden = false; q(".mesures").textContent = `${p.l} x ${p.h}, ${poids(p.blob.size)}`;
    },
  };
}
