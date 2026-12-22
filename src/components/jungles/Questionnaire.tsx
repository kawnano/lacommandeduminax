"use client";

import { useEffect, useMemo, useRef, useState, type TouchEvent } from "react";
import type { CandidatDTO, CandidatEntree, EditionDTO, Id, QuestionDTO, Valeur, ValeurEntree } from "@/lib/types";
import { proposer, repondre, voter } from "@/server/actions/edition";
import { BarreLecture } from "@/components/ui/Extrait";
import { jouerEffet } from "@/components/son/effets";
import { Icone } from "@/components/ui/Icone";
import { arreter } from "@/components/ui/lecteur";
import { useEnregistrement } from "./enregistrement";
import { ChampQuestion } from "./champs/ChampsSimples";
import { ChoixCandidats } from "./champs/ChoixCandidats";
import { Podium } from "./champs/Podium";
import { Piste } from "./Piste";
import { Recap } from "./Recap";
import { Animateur } from "./Animateur";
import { decorDuTheme } from "./decors";

type Element = { question: QuestionDTO; theme: string; numeroTheme: number };

/** Les questions de l'étape en cours (mêmes règles que le serveur pour la progression). */
export function questionsDeLEtape(edition: EditionDTO): Element[] {
  const liste: Element[] = [];
  edition.themes.forEach((t, i) => {
    for (const q of t.questions) {
      const garder =
        edition.phase === "propositions"
          ? q.etape === "propositions"
          : edition.phase === "vote"
            ? q.type === "categorie" || q.etape === "vote"
            : false;
      if (garder) liste.push({ question: q, theme: t.nom, numeroTheme: i });
    }
  });
  return liste;
}

/** Valeur affichée tout de suite, avant la réponse du serveur, quand c'est possible. */
function valeurImmediate(v: ValeurEntree): Valeur | undefined {
  if (v.type === "oeuvre" || v.type === "moment") return undefined;
  return v;
}

/** Le temps, en ms, de voir la cloche se poser. */
const DUREE_CLOCHE = 480;

type Ecran = number | "recap";

export function Questionnaire({ edition, moiId, depart }: { edition: EditionDTO; moiId: Id; depart: string | null }) {
  const elements = useMemo(() => questionsDeLEtape(edition), [edition]);
  const vote = edition.phase === "vote";
  const [propositions, setPropositions] = useState(edition.mesPropositions);
  const [votes, setVotes] = useState(edition.mesVotes);
  const [reponses, setReponses] = useState(edition.mesReponses);
  const { etat, enregistrer, oublier } = useEnregistrement();

  const estFaite = (q: QuestionDTO) =>
    q.type === "categorie" ? Boolean((vote ? votes : propositions)[q.id]?.length) : reponses[q.id] !== undefined;
  const premiereAFaire = () => elements.findIndex((e) => !estFaite(e.question));

  // Départ : la première question pas encore faite (tout est fait : le récap). Un code ouvre sa question.
  // Pas de page à part pour les thèmes : la piste en haut de chaque question sert à naviguer.
  const [ecran, setEcran] = useState<Ecran>(() => {
    if (depart === "recap") return "recap";
    const demandee = elements.findIndex((e) => e.question.code === depart);
    if (demandee >= 0) return demandee;
    const i = premiereAFaire();
    return i >= 0 ? i : elements.length ? "recap" : 0;
  });

  const premiereAFaireRef = useRef(premiereAFaire);
  useEffect(() => {
    premiereAFaireRef.current = premiereAFaire;
  });
  // Arrivé au récap par « Terminer » : l'écran de fin (merci, ce qui reste à faire).
  const [fin, setFin] = useState(false);

  // La cloche se pose sur la réponse juste avant de passer à la question suivante.
  const [ferme, setFerme] = useState(false);
  // Le sens du dernier changement de question : la nouvelle arrive de la droite (suivante) ou de la gauche.
  const [sens, setSens] = useState<"avant" | "arriere">("avant");
  // L'assiette se pose dans la colonne « ta commande » (ordinateur) ou la barre du bas (téléphone), hors de la question qui glisse.
  const [cibleAssiette, setCibleAssiette] = useState<HTMLDivElement | null>(null);
  // Au téléphone, la barre de lecture d'un extrait se pose juste au-dessus de « ta commande », sans la couvrir.
  const [commande, setCommande] = useState<HTMLElement | null>(null);
  useEffect(() => {
    if (!commande) return;
    const racine = document.documentElement;
    const mesure = new ResizeObserver(() => racine.style.setProperty("--haut-commande", `${commande.offsetHeight}px`));
    mesure.observe(commande);
    return () => {
      mesure.disconnect();
      racine.style.removeProperty("--haut-commande");
    };
  }, [commande]);
  const toucher = useRef<{ x: number; y: number; t: number } | null>(null);
  const ecranActuel = useRef(ecran);
  useEffect(() => {
    ecranActuel.current = ecran;
  }, [ecran]);
  const haut = useRef<HTMLDivElement>(null);
  const ecranPrecedent = useRef(ecran);
  // Le bouton retour du téléphone revient à la question d'avant : chaque question a sa place dans l'historique.
  const depuisHistorique = useRef(false);
  useEffect(() => {
    function retour() {
      const q = new URLSearchParams(window.location.search).get("q");
      const i = elements.findIndex((e) => e.question.code === q);
      const cible: Ecran = q === "recap" ? "recap" : i >= 0 ? i : Math.max(0, premiereAFaireRef.current());
      depuisHistorique.current = true;
      setSens(typeof cible === "number" && typeof ecranActuel.current === "number" && cible > ecranActuel.current ? "avant" : "arriere");
      setFin(false);
      setEcran(cible);
    }
    window.addEventListener("popstate", retour);
    return () => window.removeEventListener("popstate", retour);
  }, [elements]);
  useEffect(() => {
    // L'adresse suit l'écran : un rechargement ou un lien partagé revient au même endroit.
    const q = typeof ecran === "number" ? elements[ecran]?.question.code : ecran;
    const adresse = q ? `/jungles?q=${encodeURIComponent(q)}` : "/jungles";
    if (depuisHistorique.current) depuisHistorique.current = false;
    else if (ecranPrecedent.current === ecran || window.location.pathname + window.location.search === adresse)
      window.history.replaceState(window.history.state, "", adresse);
    else window.history.pushState(window.history.state, "", adresse);
    if (ecranPrecedent.current === ecran) return;
    ecranPrecedent.current = ecran;
    // Une autre question : le son en cours s'arrête.
    arreter();
    window.scrollTo({ top: 0 });
    haut.current?.focus({ preventScroll: true });
  }, [ecran, elements]);

  function aller(e: Ecran) {
    oublier();
    const cible = typeof e === "number" && (e < 0 || e >= elements.length) ? "recap" : e;
    const depuis = ecranActuel.current;
    setFin(cible === "recap" && typeof depuis === "number");
    setSens(typeof cible === "number" && typeof depuis === "number" && cible < depuis ? "arriere" : "avant");
    setEcran(cible);
  }

  const themes = useMemo(
    () =>
      edition.themes
        .map((t, i) => ({ nom: t.nom, numero: i, indices: elements.flatMap((e, j) => (e.numeroTheme === i ? [j] : [])) }))
        .filter((t) => t.indices.length > 0),
    [edition.themes, elements],
  );
  const faitesDuTheme = (t: { indices: number[] }) => t.indices.filter((j) => estFaite(elements[j].question)).length;

  if (ecran === "recap" || !elements[ecran]) {
    return (
      <div ref={haut} tabIndex={-1} className="pile">
        <Recap
          edition={edition}
          elements={elements}
          propositions={propositions}
          votes={votes}
          reponses={reponses}
          onOuvrir={(i) => aller(i)}
          onRetour={() => aller(Math.max(0, premiereAFaire()))}
          fin={fin}
          aFaire={elements.length - elements.filter((e) => estFaite(e.question)).length}
          onAFaire={() => aller(Math.max(0, premiereAFaire()))}
        />
      </div>
    );
  }

  const position = ecran;
  const { question, theme, numeroTheme } = elements[position];
  const themeActuel = themes.find((t) => t.numero === numeroTheme)!;
  const faite = estFaite(question);
  const derniere = position === elements.length - 1;
  const sousCloche = question.type === "categorie" || question.type === "oeuvre";

  function suivant() {
    if (ferme) return;
    const cible = derniere ? "recap" : position + 1;
    if (!faite || !sousCloche || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return aller(cible);
    setFerme(true);
    // La cloche touche l'assiette un peu avant la fin de sa chute.
    window.setTimeout(() => jouerEffet("couvercle"), DUREE_CLOCHE * 0.55);
    window.setTimeout(() => {
      setFerme(false);
      aller(cible);
    }, DUREE_CLOCHE);
  }

  // Glisser vers la gauche : question suivante ; vers la droite : la précédente.
  function debutGlisse(e: TouchEvent) {
    const cible = e.target as HTMLElement;
    if (cible.closest("input, textarea, video")) return (toucher.current = null);
    const t = e.touches[0];
    toucher.current = { x: t.clientX, y: t.clientY, t: Date.now() };
  }
  function finGlisse(e: TouchEvent) {
    const d = toucher.current;
    toucher.current = null;
    if (!d || ferme) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - d.x;
    const dy = t.clientY - d.y;
    if (Math.abs(dx) < 70 || Math.abs(dx) < 2 * Math.abs(dy) || Date.now() - d.t > 700) return;
    if (dx < 0) suivant();
    else if (position > 0) aller(position - 1);
  }

  /** Un choix simple (une option, une note) : on passe tout seul à la question suivante. */
  function avancerSeul() {
    const ici = position;
    window.setTimeout(() => {
      if (ecranActuel.current === ici) aller(derniere ? "recap" : ici + 1);
    }, 450);
  }

  async function envoyerPropositions(entrees: CandidatEntree[]) {
    const r = await enregistrer(() => proposer(question.id, entrees));
    if (r?.ok) setPropositions((p) => ({ ...p, [question.id]: r.donnees }));
  }

  async function envoyerVote(cles: string[]) {
    const avant = votes[question.id] ?? [];
    const nommes = edition.nommes[question.id] ?? [];
    const immediat = cles.map((c) => nommes.find((n) => n.cle === c)).filter((c): c is CandidatDTO => Boolean(c));
    setVotes((v) => ({ ...v, [question.id]: immediat }));
    const r = await enregistrer(() => voter(question.id, cles));
    if (r?.ok) setVotes((v) => ({ ...v, [question.id]: r.donnees }));
    else if (r) setVotes((v) => ({ ...v, [question.id]: avant }));
  }

  async function envoyerReponse(valeur: ValeurEntree | null) {
    const avant = reponses[question.id];
    const immediat = valeur ? valeurImmediate(valeur) : undefined;
    if (!valeur || immediat) setReponses((rs) => majReponse(rs, question.id, immediat));
    if (valeur && (valeur.type === "choix" || valeur.type === "note")) avancerSeul();
    const r = await enregistrer(() => repondre(question.id, valeur));
    if (r?.ok) setReponses((rs) => majReponse(rs, question.id, r.donnees ?? undefined));
    else if (r) setReponses((rs) => majReponse(rs, question.id, avant));
  }

  const rang = themeActuel.indices.indexOf(position);
  const choixPoses: CandidatDTO[] =
    question.type === "oeuvre"
      ? reponses[question.id]?.type === "oeuvre" ? (reponses[question.id] as Extract<Valeur, { type: "oeuvre" }>).candidats : []
      : question.type === "categorie" ? (vote ? votes[question.id] : propositions[question.id]) ?? [] : [];
  const dernierPose = choixPoses.at(-1);
  const dernierTitre = dernierPose ? (dernierPose.genre === "oeuvre" ? dernierPose.oeuvre.titre : dernierPose.membre.nomAffiche) : null;
  const rangTheme = themes.indexOf(themeActuel);
  const animateur = { rang: rangTheme, theme, cle: question.id, choix: choixPoses.length, dernier: dernierTitre };
  // L'assiette ne sert qu'aux questions où l'on choisit des affiches ou des membres.
  const assietteDans = sousCloche ? cibleAssiette : undefined;
  return (
    <div className={`questionnaire${sousCloche ? " avec-mur" : ""}`} data-decor={decorDuTheme(theme, rangTheme).id} onTouchStart={debutGlisse} onTouchEnd={finGlisse}>
      {/* L'avancement : la piste des thèmes, puis le thème en cours et ses questions, centrés ensemble. */}
      <div ref={haut} tabIndex={-1} className="avancement">
        <Piste
          themes={themes}
          actuel={numeroTheme}
          faitesDuTheme={faitesDuTheme}
          onOuvrir={(t) => aller(t.indices.find((j) => !estFaite(elements[j].question)) ?? t.indices[0])}
        />
        <div className="theme-en-cours">
          <p className="fort">{theme}</p>
          {themeActuel.indices.length > 1 && (
            <>
              <span className="segments" aria-label={`Question ${rang + 1} sur ${themeActuel.indices.length}`} role="group">
                {themeActuel.indices.map((j, k) => (
                  <button
                    key={j}
                    type="button"
                    onClick={() => aller(j)}
                    aria-label={`Question ${k + 1}${estFaite(elements[j].question) ? ", faite" : ""}`}
                    aria-current={j === position ? "step" : undefined}
                    className={`${estFaite(elements[j].question) ? "faite" : ""}${j === position ? " ici" : ""}`}
                  >
                    <i />
                  </button>
                ))}
              </span>
              <span className="petit doux" aria-hidden="true">
                {rang + 1} / {themeActuel.indices.length}
              </span>
            </>
          )}
        </div>
      </div>

      <section key={position} className={`question-corps pile glisse ${sens}`} aria-labelledby={`q-${question.id}`}>
        <div className="pile-serree">
          <div className="tete-question">
            <h1 id={`q-${question.id}`} className={`titre-question${question.titre.length > 26 ? " long" : ""}`}>
              {question.titre}
            </h1>
            <Animateur {...animateur} variante="titre" />
          </div>
          {question.aide && !(vote && question.type === "categorie") && <p className="doux">{question.aide}</p>}
          {(question.type === "categorie" || question.secrete || vote || (question.lAnDernier && question.lAnDernier.length > 0)) && (
            <ul className="etiquettes">
              {question.type === "categorie" && !vote ? (
                <li className="etiquette">
                  <Icone nom="cadenas" />
                  Anonyme
                  <span className="cache"> : personne ne saura que c&apos;est toi.</span>
                </li>
              ) : (
                (question.secrete || vote) && (
                  <li className="etiquette">
                    <Icone nom="cadenas" />
                    Secret
                    <span className="cache"> : personne ne verra ta réponse.</span>
                  </li>
                )
              )}
              {question.lAnDernier?.slice(0, 3).map((x, i) => (
                <li key={x} className="etiquette an-dernier">
                  {i === 0 && <b>L&apos;an dernier</b>}
                  <span className="truncate">{x}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {question.type === "categorie" ? (
          vote ? (
            <Podium
              key={question.id}
              ferme={ferme}
              question={question}
              nommes={edition.nommes[question.id] ?? []}
              vote={votes[question.id] ?? []}
              moiId={moiId}
              assietteDans={assietteDans}
              onChange={envoyerVote}
            />
          ) : (
            <ChoixCandidats
              key={question.id}
              ferme={ferme}
              question={question}
              choisis={propositions[question.id] ?? []}
              participants={edition.participants}
              moiId={moiId}
              assietteDans={assietteDans}
              onChange={envoyerPropositions}
            />
          )
        ) : question.type === "oeuvre" ? (
          <ChoixCandidats
            key={question.id}
            ferme={ferme}
            question={question}
            choisis={reponses[question.id]?.type === "oeuvre" ? (reponses[question.id] as Extract<Valeur, { type: "oeuvre" }>).candidats : []}
            participants={edition.participants}
            moiId={moiId}
            assietteDans={assietteDans}
            onChange={(entrees) => envoyerReponse(entrees.length ? { type: "oeuvre", candidats: entrees } : null)}
          />
        ) : (
          <ChampQuestion
            key={question.id}
            question={question}
            valeur={reponses[question.id]}
            participants={edition.participants}
            moiId={moiId}
            onChange={envoyerReponse}
          />
        )}
      </section>

      {/* Ta commande : la figurine, l'assiette et le bouton juste dessous (ordinateur) ; la barre du bas (téléphone). */}
      <aside ref={setCommande} className="ta-commande" aria-label="Ta commande">
        <Animateur {...animateur} variante="scene" />
        {/* Toujours là, même vide : les boutons restent à la même place d'une question à l'autre. */}
        <div ref={setCibleAssiette} className="commande-assiette" />
        {/* Une question après l'autre : un petit tic, pas la sonnette à chaque fois (la cloche a son propre son). */}
        <nav aria-label="Questions" className="bas-questions" data-son="toucher">
          {etat.etat === "erreur" && (
            <p role="alert" className="erreur w-full">
              <Icone nom="alerte" />
              {etat.message}
              {etat.recharger && (
                <button type="button" className="bouton texte ml-auto" onClick={() => window.location.reload()}>
                  Recharger
                </button>
              )}
            </p>
          )}
          <button type="button" className="rond" onClick={() => aller(position - 1)} disabled={position === 0} aria-label="Question précédente">
            <Icone nom="gauche" />
          </button>
          <button type="button" className={faite ? "bouton" : "bouton second"} onClick={suivant}>
            {derniere ? "Terminer" : faite ? "Suivant" : "Passer"}
          </button>
        </nav>
      </aside>
      <Annonce numero={etat.etat === "ok" ? etat.numero : undefined} />
      <BarreLecture />
    </div>
  );
}

/** « Enregistré » apparaît un instant après chaque réponse enregistrée (une animation par enregistrement). */
function Annonce({ numero }: { numero: number | undefined }) {
  return (
    <p role="status" aria-live="polite" key={numero ?? 0} className={`message annonce${numero ? " joue" : ""}`}>
      {numero ? (
        <>
          <Icone nom="coche" />
          Enregistré
        </>
      ) : null}
    </p>
  );
}

function majReponse(rs: Record<Id, Valeur>, id: Id, v: Valeur | undefined): Record<Id, Valeur> {
  const copie = { ...rs };
  if (v === undefined) delete copie[id];
  else copie[id] = v;
  return copie;
}
