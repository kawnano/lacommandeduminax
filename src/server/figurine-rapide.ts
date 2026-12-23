import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { creerVisage3d, type Maillage } from "@/components/figurines/visage3d";
import { deballer } from "@/components/jeux/figurines3d";
import { etatDe, traits } from "@/lib/expressions";
import { idRapide, type Rapide } from "@/lib/figurine-rapide";
import { dessinerPortrait } from "@/lib/figurine-rapide-portrait";
import { assembler, morceauxDe, repeindre, visageRepere } from "@/lib/figurine-rapide-modele";
import type { TaillePortrait } from "@/lib/figurines";
import { aSonTour } from "./dessin";

/**
 * Le portrait d'une figurine rapide (src/lib/figurine-rapide.ts), dessiné ici à partir de son id : aucune image n'est jamais envoyée
 * par un visiteur, et le même portrait sert partout (cartes, liste, image partagée).
 */
const lus = new Map<string, Promise<Maillage>>();
function lire(nom: string): Promise<Maillage> {
  let m = lus.get(nom);
  if (!m) {
    m = readFile(path.join(process.cwd(), "public/bande/visages/rapides", `${nom}.corps`)).then((b) => deballer(new Uint8Array(b).buffer));
    lus.set(nom, m);
    m.catch(() => lus.delete(nom));
  }
  return m;
}

/** Les dernières formes assemblées, visage compris : changer de couleur ne refait que la peinture. */
const FORMES_GARDEES = 24;
const formes = new Map<string, Promise<Maillage>>();
function forme(r: Rapide): Promise<Maillage> {
  const cle = `${morceauxDe(r).join("+")}${r.cils ? "+cils" : ""}`;
  return garder(formes, FORMES_GARDEES, cle, async () => {
    const visage = visageRepere(r);
    const m = creerVisage3d(assembler(r, await Promise.all(morceauxDe(r).map(lire)), false), visage);
    m.modeler(traits(visage, etatDe({})));
    return m;
  });
}

/** Prend dans `ou`, ou fait et range ; les moins demandés partent d'abord. */
function garder<T>(ou: Map<string, Promise<T>>, combien: number, cle: string, faire: () => Promise<T>): Promise<T> {
  let p = ou.get(cle);
  if (p) ou.delete(cle);
  else {
    p = faire();
    p.catch(() => ou.delete(cle));
    if (ou.size >= combien) ou.delete(ou.keys().next().value!);
  }
  ou.set(cle, p);
  return p;
}

/** Les derniers portraits dessinés : pendant qu'on choisit, les mêmes reviennent sans cesse. */
const GARDES = 400;
const faits = new Map<string, Promise<Uint8Array<ArrayBuffer>>>();

async function dessiner(r: Rapide, taille: TaillePortrait): Promise<Uint8Array<ArrayBuffer>> {
  const f = await forme(r);
  const m = { ...f, couleurs: repeindre(r, f) };
  // Dessiné deux fois plus grand puis réduit : les bords sont lisses.
  const cote = taille * 2;
  const image = await sharp(dessinerPortrait(m, cote), { raw: { width: cote, height: cote, channels: 4 } }).resize(taille, taille).webp({ quality: taille === 512 ? 84 : 80, alphaQuality: 90 }).toBuffer();
  return new Uint8Array(image);
}

/** Une page peut en montrer plus de cent d'un coup : la file des portraits est plus longue, et les répits plus courts. */
const FILE_PORTRAITS = { repit: 5, attente: 400 };

export const portraitPret = (r: Rapide, taille: TaillePortrait) => faits.has(`${idRapide(r)}-${taille}`);

export function portraitRapide(r: Rapide, taille: TaillePortrait): Promise<Uint8Array<ArrayBuffer>> {
  return garder(faits, GARDES, `${idRapide(r)}-${taille}`, () => aSonTour(() => dessiner(r, taille), FILE_PORTRAITS));
}
