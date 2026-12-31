"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { portraitNet } from "@/lib/figurines";
import { imageSite } from "@/lib/images";
import { THEMES, THEME_DE, ordonner, type FilRecosDTO, type ImportDTO, type NouvelleReco, type RecoDTO, type Theme } from "@/lib/recos";
import type { Id, Resultat } from "@/lib/types";
import * as actions from "@/server/recos/actions";
import { Affiche } from "./Affiche";
import { ALaMain, Chercher, Composer, Playlist } from "./Ajouter";
import { ContexteRecos, type EtatRecos, type Ouverte } from "./contexte";
import { EnGrand } from "./EnGrand";
import { Annonce } from "./Annonce";
import { Applis, ConnecterYoutube, EnCeMoment, MaListe, OuEcouter, OuRegarder, Retirer, Tirage } from "./Feuilles";
import { Dialogue, Objet } from "./morceaux";
import { useStremio } from "./stremio";
import { calme } from "./tomate";

/** Le menu : un objet par thème. Celui qu'on touche filtre la page et lui donne son décor. */
const MENU: Record<Theme, [string, string, string]> = {
  cinema: ["/recos/film.webp", "Films", "Le cinéma"],
  salon: ["/recos/tele.webp", "Séries", "Le salon"],
  disques: ["/recos/disque.webp", "Musique", "Les disques"],
  biblio: ["/recos/livre.webp", "Livres", "La biblio"],
  arcade: ["/menu/manette.webp", "Jeux", "L'arcade"],
  resto: ["/recos/burger.webp", "Restos", "Le resto"],
  affaires: ["/recos/bonplan.webp", "Bons plans", "Les bons plans"],
};

const PAR_LOT = 6;
const depuis = (d: FilRecosDTO): EtatRecos => ({ fil: d.fil, liste: d.liste, moments: d.moments, service: d.service, youtube: d.youtube, recos: Object.fromEntries(d.recos.map((r) => [r.id, r])) });

/** Une action du serveur, réseau coupé compris. */
async function tenter<T>(travail: Promise<Resultat<T>>): Promise<Resultat<T>> {
  try {
    return await travail;
  } catch {
    return { ok: false, erreur: "INVALIDE", message: "Pas de réseau. Réessaie." };
  }
}

/** Recos (docs/design/recos/README.md) : ce que chacun conseille, une affiche à la fois. */
export function Recos({ initial, importer: aImporter, refus }: { initial: FilRecosDTO; /** De retour de Google : la playlist à copier. */ importer: Id | null; refus: boolean }) {
  const { moi, admin, personnes, maintenant } = initial;
  const [etat, setEtat] = useState(() => depuis(initial));
  const [recu, setRecu] = useState(maintenant);
  // Une nouvelle visite apporte un fil frais.
  if (recu !== maintenant) {
    setRecu(maintenant);
    setEtat(depuis(initial));
  }
  const [theme, setTheme] = useState<Theme | null>(null);
  const stremio = useStremio();
  const [ouverte, ouvrir] = useState<Ouverte | null>(null);
  const [imports, setImports] = useState<Record<Id, ImportDTO>>({});
  const [neuve, setNeuve] = useState<Id | null>(null);
  const [montre, setMontre] = useState(PAR_LOT);
  const [panne, setPanne] = useState(false);
  const [message, setMessage] = useState<{ texte: string; de?: Id } | null>(null);
  const feuille = useRef<HTMLDialogElement>(null);
  const bulle = useRef<HTMLDivElement>(null);
  const fin = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLElement>(null);
  const actuel = useRef(etat);
  useEffect(() => {
    actuel.current = etat;
  }, [etat]);

  const gens = useMemo(() => new Map(personnes.map((p) => [p.id, p])), [personnes]);
  const personne = useCallback((id: Id) => gens.get(id), [gens]);
  const nom = (id: Id) => (id === moi ? "Toi" : (gens.get(id)?.nom ?? ""));
  const dire = useCallback((texte: string, de?: Id) => setMessage({ texte, de }), []);
  const changer = useCallback((id: Id, f: (r: RecoDTO) => RecoDTO) => setEtat((e) => (e.recos[id] ? { ...e, recos: { ...e.recos, [id]: f(e.recos[id]) } } : e)), []);

  /** Va chercher les recos qui manquent, douze à la fois. */
  const charger = useCallback(async (ids: readonly Id[]) => {
    const manque = ids.filter((id) => !actuel.current.recos[id]);
    for (let i = 0; i < manque.length; i += 12) {
      const r = await tenter<RecoDTO[]>(fetch(`/api/recos?ids=${manque.slice(i, i + 12).join(",")}`).then((x) => x.json()));
      if (!r.ok) return false;
      setEtat((e) => ({ ...e, recos: { ...Object.fromEntries(r.donnees.map((x) => [x.id, x])), ...e.recos } }));
    }
    return true;
  }, []);

  // --- Le fil : la suite arrive en descendant ---------------------------------------------------------
  const ordre = useMemo(() => ordonner(etat.fil, theme), [etat.fil, theme]);
  const tranche = useMemo(() => ordre.slice(0, montre).map((x) => x.id), [ordre, montre]);
  const [introuvables, setIntrouvables] = useState<ReadonlySet<Id>>(new Set());
  const manquent = tranche.filter((id) => !etat.recos[id] && !introuvables.has(id)).join(",");
  const complet = montre >= ordre.length && !manquent;

  useEffect(() => {
    if (!manquent || panne) return;
    const ids = manquent.split(",");
    void charger(ids).then((ok) => {
      if (!ok) return setPanne(true);
      // Celles qui viennent d'être retirées ne reviendront pas : on ne les redemande plus.
      setIntrouvables((s) => new Set([...s, ...ids]));
    });
  }, [manquent, panne, charger]);

  useEffect(() => {
    if (manquent || complet || !fin.current) return;
    const o = new IntersectionObserver((l) => l.some((x) => x.isIntersecting) && setMontre((n) => n + PAR_LOT), { rootMargin: "100% 0px" });
    o.observe(fin.current);
    return () => o.disconnect();
  }, [manquent, complet, montre]);

  // --- Le thème habille toute la page --------------------------------------------------------------------
  useEffect(() => {
    if (!theme) return;
    document.body.dataset.lieu = theme;
    return () => {
      delete document.body.dataset.lieu;
    };
  }, [theme]);
  function trier(t: Theme | null) {
    setTheme(t === theme ? null : t);
    setMontre(PAR_LOT);
    scrollTo(0, 0);
    if (!calme()) page.current?.animate([{ opacity: 0.2, translate: "0 14px" }, { opacity: 1, translate: "0 0" }], { duration: 260, easing: "cubic-bezier(.2,.8,.3,1)" });
  }

  // --- La feuille et le petit mot --------------------------------------------------------------------------
  useEffect(() => {
    const f = feuille.current;
    if (!f) return;
    if (ouverte) {
      if (!f.open) f.showModal();
      f.scrollTop = 0;
    } else f.close();
  }, [ouverte]);
  useEffect(() => {
    const b = bulle.current;
    if (!message || !b) return;
    b.hidePopover();
    b.showPopover();
    const t = setTimeout(() => b.hidePopover(), 2600);
    return () => clearTimeout(t);
  }, [message]);

  // --- Les gestes : l'écran d'abord, puis le serveur ; un refus remet comme avant ------------------------------
  function reagir(id: Id, valeur: Parameters<typeof actions.reagir>[1]) {
    const avant = { reactions: etat.recos[id]?.reactions, liste: etat.liste };
    const vieille = etat.fil.find((x) => x.id === id)?.vieux;
    setEtat((e) => ({ ...e, liste: valeur === "note" ? [id, ...e.liste.filter((x) => x !== id)] : e.liste.filter((x) => x !== id) }));
    changer(id, (r) => ({ ...r, reactions: [...(valeur ? [{ de: moi, valeur }] : []), ...r.reactions.filter((x) => x.de !== moi)] }));
    void tenter(actions.reagir(id, valeur)).then((r) => {
      if (r.ok) {
        const de = etat.recos[id]?.de;
        if (vieille && de && (valeur === "aime" || valeur === "note")) setTimeout(() => dire("Elle ressort pour les autres.", de), 1300);
        return;
      }
      setEtat((e) => ({ ...e, liste: avant.liste }));
      if (avant.reactions) changer(id, (x) => ({ ...x, reactions: avant.reactions }));
      dire(r.message);
    });
  }

  function ecrire(id: Id, texte: string) {
    const attente = `attente-${Date.now()}`;
    changer(id, (r) => ({ ...r, mots: [...r.mots, { id: attente, de: moi, texte }] }));
    void tenter(actions.ecrireMot(id, texte)).then((r) => {
      changer(id, (x) => ({ ...x, mots: r.ok ? x.mots.map((m) => (m.id === attente ? { ...m, id: r.donnees.id } : m)) : x.mots.filter((m) => m.id !== attente) }));
      if (!r.ok) dire(r.message);
    });
  }

  function effacer(id: Id, motId: Id) {
    if (motId.startsWith("attente-")) return;
    const mots = etat.recos[id]?.mots;
    changer(id, (r) => ({ ...r, mots: r.mots.filter((m) => m.id !== motId) }));
    void tenter(actions.effacerMot(motId)).then((r) => {
      if (r.ok) return;
      if (mots) changer(id, (x) => ({ ...x, mots }));
      dire(r.message);
    });
  }

  async function ajouter(entree: NouvelleReco): Promise<string | null> {
    const r = await tenter(actions.ajouterReco(entree));
    if (!r.ok) return r.message;
    const reco = r.donnees;
    setEtat((e) => ({ ...e, fil: [{ id: reco.id, theme: THEME_DE[reco.genre], vieux: false }, ...e.fil], recos: { ...e.recos, [reco.id]: reco } }));
    setNeuve(reco.id);
    setTheme(null);
    ouvrir(null);
    scrollTo({ top: 0, behavior: calme() ? "auto" : "smooth" });
    dire("C'est parti.");
    return null;
  }

  async function retirer(id: Id) {
    const r = await tenter(actions.retirerReco(id));
    ouvrir(null);
    if (!r.ok) return dire(r.message);
    setEtat((e) => ({ ...e, fil: e.fil.filter((x) => x.id !== id), liste: e.liste.filter((x) => x !== id) }));
  }

  async function changerMoment(verbe: Parameters<typeof actions.poserMoment>[0], cle: string | null): Promise<string | null> {
    const r = await tenter(actions.poserMoment(verbe, cle));
    if (!r.ok) return r.message;
    setEtat((e) => ({ ...e, moments: { ...e.moments, [moi]: { ...e.moments[moi], [verbe]: r.donnees ?? undefined } } }));
    return null;
  }

  async function noterMoment(de: Id, verbe: Parameters<typeof actions.noterMoment>[1]) {
    const r = await tenter(actions.noterMoment(de, verbe));
    if (!r.ok) return dire(r.message);
    const { id } = r.donnees;
    setEtat((e) => {
      const o = e.moments[de]?.[verbe];
      return { ...e, liste: [id, ...e.liste.filter((x) => x !== id)], moments: o ? { ...e.moments, [de]: { ...e.moments[de], [verbe]: { ...o, recoId: id } } } : e.moments };
    });
    changer(id, (x) => ({ ...x, reactions: [{ de: moi, valeur: "note" }, ...x.reactions.filter((y) => y.de !== moi)] }));
  }

  // --- La musique ------------------------------------------------------------------------------------------------
  function prendreService(service: Parameters<typeof actions.choisirService>[0]) {
    setEtat((e) => ({ ...e, service }));
    void tenter(actions.choisirService(service));
  }

  const suivre = useCallback(
    (id: Id, i: ImportDTO) => {
      setImports((x) => ({ ...x, [id]: i }));
      if (i.etat === "connecter") return ouvrir({ quoi: "connecter", id });
      if (i.etat === "fait") {
        setEtat((e) => ({ ...e, youtube: { connecte: true } }));
        dire(i.message ?? "Elle est dans ton YouTube Music.");
      }
      if (i.etat === "echec") dire(i.message ?? "L'import n'a pas marché. Réessaie.");
    },
    [dire],
  );
  const importer = useCallback(
    async (id: Id) => {
      setImports((x) => ({ ...x, [id]: { etat: "en cours", fait: 0, total: 0, message: null, lien: null } }));
      const r = await tenter(actions.importerPlaylist(id));
      suivre(id, r.ok ? r.donnees : { etat: "echec", fait: 0, total: 0, message: r.message, lien: null });
    },
    [suivre],
  );
  const enCours = Object.keys(imports).filter((id) => imports[id].etat === "en cours").join(",");
  useEffect(() => {
    if (!enCours) return;
    const t = setInterval(() => {
      for (const id of enCours.split(","))
        void tenter<ImportDTO | null>(fetch(`/api/recos/import?reco=${id}`).then((x) => x.json())).then((r) => {
          if (r.ok) suivre(id, r.donnees ?? { etat: "echec", fait: 0, total: 0, message: "L'import s'est arrêté. Réessaie.", lien: null });
        });
    }, 2000);
    return () => clearInterval(t);
  }, [enCours, suivre]);
  function deconnecter() {
    void tenter(actions.deconnecterYoutube()).then((r) => {
      if (!r.ok) return dire(r.message);
      setEtat((e) => ({ ...e, youtube: { connecte: false } }));
      dire("C'est déconnecté.");
    });
  }

  // De retour de Google : la copie reprend toute seule, une fois, et l'adresse redevient propre.
  const repris = useRef(false);
  useEffect(() => {
    if (repris.current || (!aImporter && !refus)) return;
    repris.current = true;
    history.replaceState(null, "", "/recos");
    const t = setTimeout(() => {
      if (aImporter) void importer(aImporter);
      else dire("Google n'a pas donné l'accord. Réessaie quand tu veux.");
    }, 0);
    return () => clearTimeout(t);
  }, [aImporter, refus, importer, dire]);

  const visibles = tranche.flatMap((id) => etat.recos[id] ?? []);
  const surReco = ouverte && "id" in ouverte ? etat.recos[ouverte.id] : undefined;
  const porteur = message?.de ? gens.get(message.de) : undefined;

  return (
    <ContexteRecos
      value={{ ...etat, moi, admin, maintenant, theme, imports, personne, nom, ouvrir, dire, charger, reagir, ecrire, effacer, retirer, ajouter, changerMoment, noterMoment, prendreService, stremio, importer: (id) => void importer(id), deconnecter }}
    >
      <div className="recos">
        <h1 className="cache">Recos</h1>
        <nav className="tri" aria-label="Les thèmes">
          <button type="button" aria-pressed={!theme} onClick={() => trier(null)}>
            {/* eslint-disable-next-line @next/next/no-img-element -- petite image fixe servie par notre serveur */}
            <img src={imageSite("/menu/recos.webp")} alt="" />
            <span>Tout</span>
          </button>
          {THEMES.map((t) => (
            <button key={t} type="button" data-theme-reco={t} aria-pressed={theme === t} onClick={() => trier(t)}>
              {/* eslint-disable-next-line @next/next/no-img-element -- petite image fixe servie par notre serveur */}
              <img src={imageSite(MENU[t][0])} alt="" />
              <span>{MENU[t][1]}</span>
            </button>
          ))}
          <button type="button" className="ma-liste" aria-label={`Ma liste${etat.liste.length ? `, ${etat.liste.length}` : ""}`} onClick={() => ouvrir({ quoi: "liste" })}>
            <span className="objet-liste">
              <Objet nom="signet" />
              <b>{etat.liste.length || ""}</b>
            </span>
            <span>Ma liste</span>
          </button>
        </nav>
        {theme && (
          <p className="r-enseigne">
            <span>{MENU[theme][2]}</span>
          </p>
        )}
        <section className="fil" ref={page} aria-label="Les recos">
          {visibles.map((r, i) => (
            <Affiche key={r.id} r={r} neuve={neuve === r.id} premiere={i === 0} />
          ))}
          <div className="fin" ref={fin}>
            {panne ? (
              <button type="button" className="geste" onClick={() => setPanne(false)}>
                Pas de réseau. Réessaie.
              </button>
            ) : (
              complet && <Dialogue>{ordre.length ? "Tu as tout vu." : theme ? "Rien ici pour le moment. À toi." : "Personne n'a encore rien conseillé. À toi."}</Dialogue>
            )}
          </div>
        </section>
        <button type="button" className="conseiller" aria-label="Ajouter une reco" onClick={() => ouvrir(theme === "resto" || theme === "affaires" ? { quoi: "main", genre: theme === "resto" ? "resto" : "bonplan", nom: "" } : { quoi: "chercher", verbe: null })}>
          <Objet nom="plus" />
        </button>
        <dialog
          ref={feuille}
          className={`feuille r-feuille${ouverte && ["liste", "chercher", "main", "playlist"].includes(ouverte.quoi) ? " r-pleine" : ""}${ouverte?.quoi === "grand" ? " grand" : ""}${ouverte?.quoi === "annonce" ? " salle" : ""}`}
          aria-label="Recos"
          onClose={() => ouvrir(null)}
          onClick={(e) => e.target === e.currentTarget && ouvrir(null)}
        >
          {ouverte?.quoi === "grand" && surReco && <EnGrand key={surReco.id} r={surReco} deListe={Boolean(ouverte.deListe)} />}
          {ouverte?.quoi === "liste" && <MaListe />}
          {ouverte?.quoi === "tirage" && <Tirage />}
          {ouverte?.quoi === "moment" && <EnCeMoment de={ouverte.de} />}
          {ouverte?.quoi === "chercher" && <Chercher key={ouverte.verbe} verbe={ouverte.verbe} />}
          {ouverte?.quoi === "main" && <ALaMain genre={ouverte.genre} nom={ouverte.nom} />}
          {ouverte?.quoi === "playlist" && <Playlist lien={ouverte.lien} />}
          {ouverte?.quoi === "composer" && <Composer trouvaille={ouverte.trouvaille} />}
          {ouverte?.quoi === "ecouter" && surReco && <OuEcouter r={surReco} />}
          {ouverte?.quoi === "regarder" && surReco && <OuRegarder r={surReco} />}
          {ouverte?.quoi === "annonce" && surReco?.annonce && <Annonce r={surReco} video={surReco.annonce.video} retour={ouverte.retour} />}
          {ouverte?.quoi === "applis" && <Applis />}
          {ouverte?.quoi === "connecter" && surReco && <ConnecterYoutube r={surReco} />}
          {ouverte?.quoi === "retirer" && surReco && <Retirer r={surReco} />}
        </dialog>
        <div ref={bulle} className="message r-message" popover="manual" role="status">
          {porteur && (
            // eslint-disable-next-line @next/next/no-img-element -- portrait fixe servi par notre serveur
            <img {...portraitNet(porteur.figurine, 128)} alt="" />
          )}
          {message?.texte}
        </div>
      </div>
    </ContexteRecos>
  );
}
