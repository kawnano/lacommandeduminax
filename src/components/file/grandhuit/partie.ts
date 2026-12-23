/** Le grand huit d'un vrai salon : la scène suit ce que dit le serveur (VueFile), sur son horloge. Les règles restent au serveur. */
import type { ReponseFile, VueFile } from "@/lib/file";
import type { Planche } from "@/components/jeux/plein-jour/panneaux";
import { margesAutour, monterToile } from "@/components/jeux/plein-jour/toile";
import { portraitFigurine } from "@/lib/figurines";
import { sigles, teinteJoueur } from "@/lib/joueurs";
import { bruit, type SonFile } from "../bruits";
import { conduireAppel, type Moment } from "./appel";
import { toileFile } from "./scene";

const COCHE = '<svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg>';
/** En retard de plus que ça (onglet caché, arrivée en pleine descente), on ne déroule que la fin. */
const RATTRAPAGE_S = 14;
const PAS_S = 1 / 30;
/** Tant que le serveur n'a pas répondu à un pas, on n'en demande pas un autre. */
const ATTENTE_PAS_MS = 600;

export type SuiviPartie = {
  vue: VueFile;
  noms: Record<string, string>;
  /** Mon ticket est montré. */
  vu: boolean;
};

export type PartieGrandHuit = { suivre: (s: SuiviPartie) => void; arreter: () => void };

export function planche(reponse: ReponseFile | null | undefined, nom: string, oral: boolean, noms: Record<string, string>): Planche {
  if (oral) return { texte: nom };
  if (!reponse) return { texte: "…" };
  if (reponse.genre === "mot") return { texte: reponse.texte };
  if (reponse.genre === "membre") return { texte: noms[reponse.figurine] ?? reponse.figurine, image: portraitFigurine(reponse.figurine, 128), rond: true };
  return { texte: reponse.titre, image: reponse.image };
}

/** `racine` porte l'interface (et la zone libre `.lf-libre`, où on glisse son wagon) ; la toile est posée dans `hote`, derrière. */
export function creerPartie(
  hote: HTMLElement,
  racine: HTMLElement,
  { calme, heure, bouger, surPanne, surPhoto }: { calme: boolean; heure: () => number; bouger: (sens: -1 | 1) => void; surPanne: (perdue?: boolean) => void; surPhoto: (image: string) => void },
): PartieGrandHuit | null {
  let suivi: SuiviPartie | null = null;
  let numero = 0;
  /** Ce que la scène montre : le jeu de force, le train d'une manche, ou la fin. */
  let montre: "" | "force" | "train" | "fin" = "";
  let moment: Moment = "appel";
  let appel: { le: number; conduire: (t: number) => Moment } | null = null;
  let horloge = 0;
  let libre = "";
  let images = 0;

  const t = monterToile(hote, { ...toileFile(calme), pas, surTaille: () => cadrer(true), surPanne });
  if (!t) return null;
  const { scene, taille, remettre } = t;
  const { S } = scene;
  const prets = document.createElement("div");
  prets.className = "lf-prets";
  prets.setAttribute("aria-hidden", "true");
  hote.append(prets);

  const enDirect = () => heure() / 1000 - horloge < 0.4;
  const son = (s: SonFile) => {
    if (enDirect()) bruit(s);
  };

  function cadrer(sec = false) {
    const { l, h } = taille();
    const marges = margesAutour(hote, racine.querySelector(".lf-libre"));
    if (montre === "force") scene.viser({ ...scene.cadreForce(), marges }, sec);
    else if (montre === "fin") scene.viser({ ...scene.cadreBoucle(l >= 900), marges: [0, 0, 0, 0] }, sec);
    else if (moment === "appel" || calme) scene.viser({ ...scene.cadreTrain(), marges }, sec);
    else if (moment === "descente") scene.viser({ ...scene.cadreDescente(), marges: [0, 0, 0, 0] }, sec);
    else scene.viser({ ...scene.cadreBoucle(l >= 900), marges: [Math.min(60, h * 0.08), 0, Math.min(90, h * 0.14), 0] }, sec);
  }

  function pas() {
    if (!suivi) return;
    const maintenant = heure() / 1000;
    const debut = Math.max(maintenant - RATTRAPAGE_S, appel && !horloge ? appel.le : 0);
    if (!horloge) horloge = appel ? debut : maintenant;
    horloge = Math.max(horloge, debut);
    while (horloge < maintenant) {
      const dt = Math.min(PAS_S, maintenant - horloge);
      horloge += dt;
      if (appel) {
        const m = appel.conduire(horloge - appel.le);
        if (m !== moment) {
          moment = m;
          // La caméra saute à la boucle : le train y arrive de l'autre côté du parc.
          cadrer(m === "boucle");
        }
      }
      scene.avancer(dt);
    }
    // La zone libre bouge quand l'interface change (clavier du téléphone, affiche choisie…).
    if (++images % 12 === 0 && (montre === "force" || (montre === "train" && moment === "appel"))) {
      const r = racine.querySelector(".lf-libre")?.getBoundingClientRect();
      const cle = r ? [r.x, r.y, r.width, r.height].map(Math.round).join() : "";
      if (cle !== libre) {
        libre = cle;
        cadrer();
      }
    }
    poserPrets();
  }

  /** Une coche à côté de ceux qui se disent bien placés. */
  function poserPrets() {
    const v = suivi?.vue;
    const actifs = v?.phase === "ranger" ? v.joueurs.filter((j) => j.joue && j.pret) : [];
    for (const e of [...prets.children] as HTMLElement[]) if (!actifs.some((j) => j.id === e.dataset.j)) e.remove();
    for (const j of actifs) {
      let e = [...prets.children].find((x) => (x as HTMLElement).dataset.j === j.id) as HTMLElement | undefined;
      if (!e) {
        e = document.createElement("i");
        e.dataset.j = j.id;
        e.innerHTML = COCHE;
        prets.append(e);
      }
      const g = scene.passager(j.id);
      if (!g) continue;
      const q = scene.ecran(g.place);
      e.style.transform = `translate(${Math.max(4, q.x - 13).toFixed(1)}px,${(q.y - 13).toFixed(1)}px)`;
    }
  }

  function suivre(s: SuiviPartie) {
    const avant = suivi;
    suivi = s;
    const { vue, noms, vu } = s;
    const m = vue.manche;
    const nouvelle = !!m && m.numero !== numero;
    if (nouvelle) {
      numero = m.numero;
      montre = "";
      appel = null;
      moment = "appel";
      scene.ecrireBouts(m.carte.bas, m.carte.haut, vue.reglages.plage);
    }
    for (const j of vue.joueurs) scene.charger(j.figurine);

    if (vue.phase === "ecrire" && m) {
      if (montre !== "force") {
        montre = "force";
        scene.installer([]);
        Object.assign(S, { mode: "force", signes: 0, signesBut: 0, maFigurine: m.ticket === null ? null : (vue.joueurs.find((j) => j.id === vue.moi)?.figurine ?? null) });
        cadrer(true);
      }
      const but = vu && m.ticket !== null ? m.ticket / vue.reglages.plage : 0;
      if (but && !S.paletBut) son("palet");
      S.paletBut = but;
    } else if ((vue.phase === "ranger" || vue.phase === "appel") && m) {
      const joueur = (id: string) => vue.joueurs.find((j) => j.id === id);
      if (montre !== "train") {
        montre = "train";
        Object.assign(S, { mode: "train", moi: vue.moi, signes: 0, signesBut: 1, paletBut: 0 });
        // Le pseudo en entier quand l'écran est large, sinon trois lettres.
        const courts = sigles(vue.joueurs);
        const nom = (id: string) => (taille().l >= 900 ? (id === vue.moi ? "Toi" : joueur(id)?.nom) : id === vue.moi ? "TOI" : courts.get(id));
        scene.installer(
          m.file.map((id) => {
            const j = joueur(id);
            return { id, figurine: j?.figurine ?? "base", hors: j?.enLigne === false, ...(j && { couleur: teinteJoueur(j.couleur), etiquette: nom(id) }) };
          }),
        );
        cadrer(true);
        son("cliquet");
      } else if (scene.ranger(m.file)) son("saute");
      for (const id of m.file) {
        const j = joueur(id);
        const g = scene.passager(id);
        if (g) g.hors = j?.enLigne === false;
        scene.ecrireReponse(id, planche(m.reponses[id], j?.nom ?? "", vue.reglages.oral, noms));
      }
      if (vue.phase === "appel" && !appel && m.appelLe !== null) {
        for (const [id, n] of Object.entries(m.tickets ?? {})) scene.ecrireTicket(id, n);
        appel = {
          le: m.appelLe / 1000,
          conduire: conduireAppel(scene, {
            file: m.file,
            nuls: m.nuls ?? [],
            descend: !calme,
            son,
            surPhoto: () => {
              const image = enDirect() ? scene.photo(remettre) : null;
              if (image) surPhoto(image);
            },
          }),
        };
      }
    } else if (vue.phase === "fin" && montre !== "fin") {
      montre = "fin";
      S.signesBut = 0;
      if (!avant) scene.installer([]);
      cadrer(true);
    }
  }

  // --- Glisser son wagon vers le haut ou le bas : un pas à la fois, au rythme du serveur ---
  const fini = new AbortController();
  let tenu = false;
  let demande = { place: -1, le: 0 };
  const rangeable = () => {
    const v = suivi?.vue;
    if (!v || v.phase !== "ranger" || !v.manche) return -1;
    return v.manche.file.indexOf(v.moi);
  };
  racine.addEventListener(
    "pointerdown",
    (e) => {
      const i = rangeable();
      const zone = (e.target as Element).closest(".lf-libre");
      if (i < 0 || !zone || Math.abs(scene.ecran(i).y - (e.clientY - hote.getBoundingClientRect().top)) > 60) return;
      tenu = true;
      demande = { place: -1, le: 0 };
      zone.setPointerCapture(e.pointerId);
    },
    { signal: fini.signal },
  );
  racine.addEventListener(
    "pointermove",
    (e) => {
      const i = tenu ? rangeable() : -1;
      if (i < 0 || (demande.place === i && performance.now() - demande.le < ATTENTE_PAS_MS)) return;
      const y = e.clientY - hote.getBoundingClientRect().top;
      const n = scene.ordre().length;
      let proche = i;
      for (let k = 0; k < n; k++) if (Math.abs(scene.ecran(k).y - y) < Math.abs(scene.ecran(proche).y - y)) proche = k;
      if (proche === i) return;
      demande = { place: i, le: performance.now() };
      bouger(proche > i ? 1 : -1);
    },
    { signal: fini.signal },
  );
  for (const nom of ["pointerup", "pointercancel"]) racine.addEventListener(nom, () => (tenu = false), { signal: fini.signal });

  return {
    suivre,
    arreter() {
      fini.abort();
      prets.remove();
      t.arreter();
    },
  };
}
