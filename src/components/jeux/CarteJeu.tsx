/* eslint-disable @next/next/no-img-element -- figurines et têtes de la bande, petites images fixes */
import Link from "next/link";
import { imageBande, teteNette } from "@/lib/figurines";
import type { PartieEnCours } from "@/lib/presence";
import { Carrousel } from "./Carrousel";
import { Occupants } from "./CartePartie";
import { IconeJoueurs } from "./IconeJoueurs";
import type { CarteJeu as Carte, IdJeu } from "./cartes";

const entiere = (f: string) => imageBande(`/bande/entiere/${f}.webp`);

/** Les affiches visibles dès l'arrivée chargent leurs figurines tout de suite (elles font le « plus grand élément » de la page) ; les autres attendent.
 * « vedette » : la toute première, demandée avant le reste (sur un réseau lent, elle attendait derrière le menu et le code). */
type Chargement = "vedette" | "eager" | "lazy";

/** Une figurine entière, posée dans le décor. */
function Perso({ f, className, ch }: { f: string; className: string; ch: Chargement }) {
  return <img className={className} src={entiere(f)} alt="" width={480} height={640} loading={ch === "lazy" ? "lazy" : "eager"} fetchPriority={ch === "vedette" ? "high" : undefined} decoding="async" draggable={false} />;
}

/** Une tête de la bande. */
function Tete({ f, className, ch }: { f: string; className?: string; ch: Chargement }) {
  return <img className={className} {...teteNette(f)} alt="" width={96} height={96} loading={ch === "lazy" ? "lazy" : "eager"} decoding="async" draggable={false} />;
}

/**
 * Le décor de chaque affiche, dans l'univers du jeu (le PO, 19/12 : « les affiches donnent envie ») : le bureau du parrain et sa cible,
 * le poste de police de La balance, l'ardoise des rangs, le ticket de la file, le nain sous les projecteurs, le cadran de l'ascenseur,
 * la rue du rat poursuivi par les impôts, le stade de La lucarne la nuit, le ring du Poids lourd, le bal et ses masques, la salle de sport du Gorille, les toits où grimpe le Chat.
 */
function Decor({ id, ch }: { id: IdJeu; ch: Chargement }) {
  switch (id) {
    case "contrat":
      return (
        <>
          <span className="cj-polaroid">
            <Tete ch={ch} f="gorille" />
            <b>Cible</b>
          </span>
          <Perso ch={ch} f="parrain" className="cj-parrain" />
        </>
      );
    case "balance":
      return (
        <>
          <span className="cj-bureau" />
          <svg className="cj-cadran" viewBox="0 0 120 80">
            <path className="cj-cadran-pied" d="M44 66h32l10 12H34z" />
            <path className="cj-cadran-face" d="M6 66a54 54 0 0 1 108 0z" />
            <path className="cj-cadran-zone" d="M60 66 L86 19 A54 54 0 0 1 103 34 Z" />
            <path className="cj-cadran-traits" d="M18 52l6 3M30 30l5 5M60 18v7M90 30l-5 5M102 52l-6 3" />
          </svg>
          {/* L'aiguille sur sa propre couche : elle tourne sans redessiner le cadran (téléphones lents). */}
          <svg className="cj-cadran cj-aiguille-balance" viewBox="0 0 120 80">
            <path className="cj-cadran-aiguille" d="M60 64 L88 26" />
            <circle className="cj-cadran-pivot" cx="60" cy="64" r="6" />
          </svg>
          <Tete ch={ch} f="chat" className="cj-bout cj-bout-g" />
          <Tete ch={ch} f="gobelin" className="cj-bout cj-bout-d" />
        </>
      );
    case "tierlist":
      return (
        <span className="cj-ardoise">
          <span>
            <b>S</b>
            <Tete ch={ch} f="gobelin" />
            <Tete ch={ch} f="nain" />
          </span>
          <span>
            <b>A</b>
            <Tete ch={ch} f="chat" />
          </span>
          <span>
            <b>B</b>
            <Tete ch={ch} f="ours" />
            <Tete ch={ch} f="randonneur" />
            <Tete ch={ch} f="durag" />
          </span>
          <span>
            <b>D</b>
            <Tete ch={ch} f="gorille" />
          </span>
        </span>
      );
    case "file":
      return (
        <>
          <span className="cj-ticket">
            <small>Votre numéro</small>
            <b>07</b>
            <i>Nul</i>
          </span>
          <span className="cj-queue">
            <Perso ch={ch} f="durag" className="cj-q1" />
            <Perso ch={ch} f="ours" className="cj-q2" />
            <Perso ch={ch} f="chat" className="cj-q3" />
            <Perso ch={ch} f="gobelin" className="cj-q4" />
          </span>
        </>
      );
    case "nain":
      return (
        <>
          <span className="cj-lampes">
            <i data-allumee="" />
            <i data-allumee="" />
            <i data-allumee="" data-clignote="" />
            <i />
            <i />
          </span>
          <b className="cj-question cj-question-1">?</b>
          <b className="cj-question cj-question-2">?</b>
          <Perso ch={ch} f="nain" className="cj-nain" />
        </>
      );
    case "etage":
      return (
        <>
          <svg className="cj-etage" viewBox="0 0 112 64">
            <path className="cj-etage-face" d="M4 56a52 52 0 0 1 104 0z" />
            <path className="cj-etage-traits" d="M14 50l5 2M22 30l4 4M38 15l2 5M56 10v6M74 15l-2 5M90 30l-4 4M98 50l-5 2" />
          </svg>
          <svg className="cj-etage cj-aiguille-etage" viewBox="0 0 112 64">
            <path className="cj-etage-aiguille" d="M56 56 L56 18" />
            <circle className="cj-etage-pivot" cx="56" cy="56" r="5" />
          </svg>
          <span className="cj-portes">
            <i />
            <i />
          </span>
        </>
      );
    case "course":
      return (
        <>
          <span className="cj-ville">
            <i />
            <i />
            <i />
            <i />
          </span>
          <span className="cj-route" />
          <b className="cj-lettre cj-lettre-1">Impôts</b>
          <b className="cj-lettre cj-lettre-2">À payer</b>
          <Perso ch={ch} f="coureur" className="cj-coureur" />
        </>
      );
    case "plus":
      return (
        <>
          <span className="cj-rayon" />
          <img className="cj-souleve" src="/jeux/plus-ou-moins/gorille-affiche.webp" alt="" width={640} height={470} loading={ch === "lazy" ? "lazy" : "eager"} fetchPriority={ch === "vedette" ? "high" : undefined} decoding="async" draggable={false} />
        </>
      );
    case "poids":
      return (
        <>
          <span className="cj-ring" />
          <Perso ch={ch} f="ours" className="cj-lutteur" />
          <Perso ch={ch} f="gobelin" className="cj-ejecte" />
          <span className="cj-cordes">
            <i />
            <i />
            <i />
          </span>
        </>
      );
    case "bal":
      return <img className="cj-salle" src="/jeux/bal-masque/affiche.webp" alt="" width={480} height={640} loading={ch === "lazy" ? "lazy" : "eager"} fetchPriority={ch === "vedette" ? "high" : undefined} decoding="async" draggable={false} />;
    case "tour":
      return <img className="cj-mine" src="/jeux/tour-gobelin/affiche.webp" alt="" width={480} height={640} loading={ch === "lazy" ? "lazy" : "eager"} fetchPriority={ch === "vedette" ? "high" : undefined} decoding="async" draggable={false} />;
    case "neuf":
      return (
        <>
          <img className="cj-toits" src="/jeux/neuf-vies/ville.webp" alt="" width={480} height={640} loading={ch === "lazy" ? "lazy" : "eager"} decoding="async" draggable={false} />
          <Perso ch={ch} f="chat" className="cj-grimpeur" />
        </>
      );
    case "lucarne":
      return (
        <>
          <span className="cj-but" />
          <Perso ch={ch} f="gorille" className="cj-joueur cj-joueur-g" />
          <Perso ch={ch} f="randonneur" className="cj-joueur cj-joueur-d" />
          <svg className="cj-ballon" viewBox="0 0 64 64">
            <circle className="cj-ballon-cuir" cx="32" cy="32" r="28" />
            <path className="cj-ballon-pan" d="M32 21l10.5 7.6-4 12.4h-13l-4-12.4z" />
            <path className="cj-ballon-pan" d="M32 4.5V12M8 23l6 4.5M56 23l-6 4.5M17 54l4-7M47 54l-4-7" />
          </svg>
        </>
      );
  }
}

/**
 * L'affiche d'un jeu, la même partout (le PO, 19/12) : dans le carrousel de l'accueil et dans la grille de Jeux.
 * En haut, à combien on joue (et « En direct ») ; en bas, le nom, une ligne, et l'état quand quelque chose attend.
 * Toute l'affiche se touche. Pas de rouge : il reste à l'action principale de l'écran.
 * `membre` : montrer ceux qui y jouent en ce moment.
 */
export function CarteJeu({ carte, taille, tot = false, vedette = false, membre = false }: { carte: Carte; taille: "petite" | "grande"; tot?: boolean; vedette?: boolean; membre?: boolean }) {
  const accroche = <span className="carte-jeu-accroche">{carte.accroche}</span>;
  return (
    <Link href={carte.href ?? "/jeux"} prefetch={false} className="carte-jeu" data-jeu={carte.id} data-taille={taille}>
      <span className="cj-decor" aria-hidden="true">
        <Decor id={carte.id} ch={vedette ? "vedette" : tot ? "eager" : "lazy"} />
      </span>
      <span className="cj-haut">
        <span className="cj-joueurs">
          <IconeJoueurs seul={carte.seul} />
          {carte.joueurs}
        </span>
        {carte.direct && <span className="cj-direct">En direct</span>}
      </span>
      {carte.defi && <span className="cj-defi">{carte.defi}</span>}
      <span className="cj-bas">
        <b className="carte-jeu-nom">{carte.nom}</b>
        {membre ? <Occupants jeu={carte.id}>{accroche}</Occupants> : accroche}
        {carte.etat && (
          <span className="carte-jeu-etat" data-a-toi={carte.aToi || undefined}>
            {carte.etat}
          </span>
        )}
      </span>
    </Link>
  );
}

/** À gauche du premier jeu, la grille complète. Inviter reste accessible juste avant. Dessous, la commande du jour. `membre` : sa figurine, et les parties de ses amis. */
export function RangeeJeux({ cartes, membre, avant, children }: { cartes: Carte[]; membre?: { parties: PartieEnCours[]; figurine: string }; avant?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="rangee-jeux">
      <section aria-label="Jeux">
        <Carrousel membre={membre}>
          {cartes.map((c, i) => (
            <CarteJeu key={c.id} carte={c} taille="petite" tot={i < 2} vedette={i === 0} membre={!!membre} />
          ))}
          {avant}
          <Link href="/jeux" prefetch={false} className="carte-jeu" data-jeu="catalogue" aria-label="Tout voir">
            <span className="cj-mosaique" aria-hidden="true">
              {["chat", "gobelin", "ours", "nain"].map((f) => (
                <Tete key={f} f={f} ch="eager" />
              ))}
            </span>
            <span className="cj-bas">
              <b className="carte-jeu-nom">Tout voir</b>
              <span className="carte-jeu-accroche">Les {cartes.length} jeux</span>
            </span>
          </Link>
        </Carrousel>
      </section>
      {children}
    </div>
  );
}
