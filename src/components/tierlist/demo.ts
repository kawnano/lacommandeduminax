/**
 * La démo de la Tierlist : le vrai tableau en volume, joué tout seul. Une carte arrive en grand, sa ligne s'éclaire sous le doigt, elle s'y
 * pose et le Contrôleur réagit ; une carte change d'avis, puis la tierlist est finie et on recommence. Ici, rien n'est dans la page :
 * les places sont calculées dans l'endroit laissé libre par l'accueil.
 */
import { monterToile } from "@/components/jeux/plein-jour/toile";
import { SURNOMS } from "@/lib/bande";
import type { CarteDTO, Places } from "@/lib/tierlist";
import type { Cadre } from "./salle/decor";
import { creerSalle, type PlaceCarte, type SalleTierlist } from "./salle/scene";

const LIGNES = ["S", "A", "B", "C", "D"];
/** Les cartes dans l'ordre où elles arrivent, et la ligne de chacune. */
const ORDRE: [string, number][] = [
  ["gobelin", 0],
  ["parrain", 2],
  ["ours", 1],
  ["nain", 4],
  ["chat", 0],
  ["gorille", 3],
];
/** Celle qui change de ligne à la fin, et sa nouvelle ligne. */
const REPRISE: [string, number] = ["nain", 1];
const CARTES: CarteDTO[] = ORDRE.map(([f]) => ({ id: f, genre: "bande", titre: SURNOMS[f], sousTitre: null, figurine: f, image: null, teinte: 0 }));

/** Une carte : elle arrive, le doigt vise sa ligne, elle part. */
const CARTE_S = 1.75;
const VISE_S = 0.75;
const POSE_S = 1.1;
const REPRISE_S = 0.6;
const FIN_S = 3.6;
/** Les places finies d'un coup, pour les mouvements réduits. */
const FINIES: Places = Object.fromEntries(ORDRE);

export type LegendeTierlist = "toucher" | "changer" | "partager";

export function creerDemoTierlist(
  hote: HTMLElement,
  { libre, calme, surLegende, surPanne }: { libre: HTMLElement; calme: boolean; surLegende: (l: LegendeTierlist | null) => void; surPanne: (perdue?: boolean) => void },
): { arreter: () => void } | null {
  let t = 0;
  let pret = false;
  let legende: LegendeTierlist | null = null;
  let places: Places = {};
  let enMain: string | null = null;
  let geste = "";
  /** Les lignes du tableau, en pixels : le doigt s'y pose. */
  let rangs: Cadre[] = [];

  const doigt = document.createElement("i");
  doigt.className = "tl3-doigt";

  const m = monterToile<SalleTierlist>(hote, {
    jeu: "tierlist",
    classe: "tl3-toile",
    immobile: calme,
    creer: (toile, forcer) => creerSalle(toile, { forcer, calme, sons: { pose() {}, ligne() {} } }),
    pas,
    surTaille: () => montrer(null),
    surPanne(perdue) {
      nettoyer();
      surPanne(perdue);
    },
  });
  if (!m) return null;
  const { scene } = m;
  hote.append(doigt);
  const theme = new MutationObserver(() => montrer(null));
  theme.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  void scene.charger(ORDRE.map(([f]) => f)).then(() => (pret = true));

  /** Où va chaque chose dans la place libre : la carte en grand au-dessus, les suivantes et le Contrôleur sur le cadre, le tableau dessous. */
  function montrer(arc: string | null) {
    const o = hote.getBoundingClientRect();
    const b = libre.getBoundingClientRect();
    if (b.width < 40 || b.height < 40) return;
    // La légende se place juste sous le tableau.
    libre.style.setProperty("--milieu", `${b.left - o.left + b.width / 2}px`);
    libre.style.setProperty("--sous", `${b.bottom - o.top + 14}px`);
    const grand = b.width >= 560;
    // Téléphone couché : les boutons du coin sont au-dessus du tableau, le Contrôleur se tient à leur gauche.
    const couche = o.height < 480 && o.width > o.height;
    const l = Math.min(b.width, b.height * 1.35, 860);
    const x0 = b.left - o.left + (b.width - l) / 2;
    const y0 = b.top - o.top;
    const dessus = Math.min(b.height * 0.27, 190);
    const bord = grand ? 18 : 12;
    const ardoise: Cadre = { left: x0, top: y0 + dessus, width: l, height: b.height - dessus };
    const hRang = (ardoise.height - bord * 2 - 4) / LIGNES.length;
    const lettre = Math.min(hRang * 1.25, grand ? 92 : 54);
    rangs = LIGNES.map((_, n) => ({ left: x0 + bord, top: ardoise.top + bord + 2 + n * hRang, width: l - bord * 2, height: hRang }));
    const r = Math.min(hRang * 0.42, grand ? 50 : 30);
    const p = new Map<string, PlaceCarte>();
    const attente = ORDRE.map(([f]) => f).filter((f) => f !== enMain && places[f] === undefined);
    const ra = Math.min(dessus * 0.17, 30);
    attente.forEach((f, i) => p.set(f, { x: x0 + bord + 6 + ra + i * ra * 2.1, y: ardoise.top - ra, r: ra, mode: "attend" }));
    LIGNES.forEach((_, n) =>
      ORDRE.filter(([f]) => places[f] === n && f !== enMain).forEach(([f], i) => p.set(f, { x: rangs[n].left + lettre + 10 + r + i * (r * 2 + 8), y: rangs[n].top + hRang / 2, r, mode: "rang", rang: n })),
    );
    if (enMain) p.set(enMain, { x: x0 + l * (couche ? 0.5 : 0.56), y: ardoise.top - dessus * 0.52, r: dessus * 0.4, mode: "main" });
    scene.suivre(
      {
        plan: {
          l: o.width,
          h: o.height,
          ardoise,
          bord,
          rangs,
          plaques: rangs.map((q, n) => ({ cadre: { left: q.left + 4, top: q.top + 4, width: lettre - 8, height: hRang - 8 }, texte: LIGNES[n] })),
          salle: null,
          sombre: document.documentElement.dataset.theme === "sombre",
        },
        cartes: CARTES,
        places: p,
        spectateurs: [],
        maitre: { x: x0 + l - bord - (couche ? 118 : dessus * 0.3), pied: ardoise.top, h: dessus * 0.72 },
        rangs: true,
      },
      arc,
    );
  }

  const dire = (l: LegendeTierlist) => {
    if (l !== legende) surLegende((legende = l));
  };
  /** Le doigt vise une ligne, ou s'en va (-1). */
  function viser(n: number) {
    scene.survoler(n);
    const q = rangs[n];
    doigt.toggleAttribute("data-la", !!q);
    if (q) doigt.style.translate = `${q.left + q.width * 0.72}px ${q.top + q.height / 2}px`;
  }
  function prendre(id: string | undefined) {
    enMain = id ?? null;
    viser(-1);
    montrer(id && places[id] !== undefined ? id : null);
  }
  function poser(id: string, n: number) {
    places = { ...places, [id]: n };
    enMain = null;
    montrer(id);
    scene.reagir(id, n, LIGNES.length);
    viser(-1);
  }

  /** Ce qui se passe à l'instant t ; chaque geste ne se joue qu'une fois. */
  function jouer() {
    const i = Math.floor(t / CARTE_S);
    const u = t - i * CARTE_S;
    const debutReprise = ORDRE.length * CARTE_S;
    const debutFin = debutReprise + REPRISE_S + CARTE_S;
    const faire = (nom: string, f: () => void) => {
      if (geste === nom) return;
      geste = nom;
      f();
    };
    if (i < ORDRE.length) {
      const [id, n] = ORDRE[i];
      dire("toucher");
      if (u < VISE_S) faire(`prendre${i}`, () => prendre(id));
      else if (u < POSE_S) faire(`viser${i}`, () => viser(n));
      else faire(`poser${i}`, () => poser(id, n));
    } else if (t < debutFin) {
      const [id, n] = REPRISE;
      const v = t - debutReprise - REPRISE_S;
      dire("changer");
      if (v < 0) return;
      if (v < VISE_S) faire("reprendre", () => prendre(id));
      else if (v < POSE_S) faire("reviser", () => viser(n));
      else faire("reposer", () => poser(id, n));
    } else if (t < debutFin + FIN_S) {
      dire("partager");
      faire("fin", () => scene.feter());
    } else {
      t = 0;
      places = {};
      geste = "";
    }
  }

  function pas(brut: number) {
    const dt = Math.min(brut, 0.1);
    if (pret && calme && !geste) {
      // Mouvements réduits : la tierlist finie, sans rien dérouler.
      geste = "fin";
      places = FINIES;
      montrer(null);
    } else if (pret && !calme) {
      t += dt;
      jouer();
    }
    scene.avancer(dt);
  }
  function nettoyer() {
    theme.disconnect();
    doigt.remove();
  }
  return {
    arreter() {
      nettoyer();
      m.arreter();
    },
  };
}
