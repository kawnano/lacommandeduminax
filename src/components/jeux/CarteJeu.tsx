/* eslint-disable @next/next/no-img-element -- figurines et têtes de la bande, petites images fixes */
import Link from "next/link";
import { teteNette } from "@/lib/figurines";
import type { PartieEnCours } from "@/lib/presence";
import { Carrousel } from "./Carrousel";
import { Occupants } from "./CartePartie";
import { IconeJoueurs } from "./IconeJoueurs";
import { Scene } from "./Scene";
import type { CarteJeu as Carte } from "./cartes";

/** Une tête de la bande. */
function Tete({ f }: { f: string }) {
  return <img {...teteNette(f)} alt="" width={96} height={96} decoding="async" draggable={false} />;
}

/**
 * L'affiche d'un jeu, la même partout (le PO, 19/12) : dans le carrousel de l'accueil et dans la grille de Jeux.
 * En haut, à combien on joue (et « En direct ») ; en bas, le nom, une ligne, et l'état quand quelque chose attend.
 * Toute l'affiche se touche. Pas de rouge : il reste à l'action principale de l'écran.
 * `tot` : visible dès l'arrivée, chargée tout de suite ; `vedette` : la toute première, demandée avant le reste.
 * `membre` : montrer ceux qui y jouent en ce moment. `quand` : la dernière fois qu'on y a joué, à la place de la ligne.
 * Dans la grille, le coin du haut est à l'étoile des favoris (Rangements.tsx) : « En direct » passe au-dessus du nom.
 */
export function CarteJeu({ carte, taille, tot = false, vedette = false, membre = false, quand }: { carte: Carte; taille: "petite" | "grande"; tot?: boolean; vedette?: boolean; membre?: boolean; quand?: string }) {
  const accroche = quand ? <b className="cj-quand">{quand}</b> : <span className="carte-jeu-accroche">{carte.accroche}</span>;
  const direct = carte.direct && <span className="cj-direct">En direct</span>;
  return (
    <Link href={carte.href ?? "/jeux"} prefetch={false} className="carte-jeu" data-jeu={carte.id} data-taille={taille}>
      <span className="cj-decor" aria-hidden="true">
        <Scene jeu={carte.id} taille={taille} loading={vedette || tot ? "eager" : "lazy"} fetchPriority={vedette ? "high" : undefined} />
      </span>
      <span className="cj-haut">
        <span className="cj-joueurs">
          <IconeJoueurs seul={carte.seul} />
          {carte.joueurs}
        </span>
        {taille === "petite" && direct}
      </span>
      {carte.defi && <span className="cj-defi">{carte.defi}</span>}
      <span className="cj-bas">
        {taille === "grande" && direct}
        {carte.nouveau && <span className="cj-nouveau">Nouveau</span>}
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
          <Link href="/jeux" prefetch={false} className="carte-jeu" data-jeu="catalogue">
            <span className="cj-mosaique" aria-hidden="true">
              {["chat", "gobelin", "ours", "nain"].map((f) => (
                <Tete key={f} f={f} />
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
