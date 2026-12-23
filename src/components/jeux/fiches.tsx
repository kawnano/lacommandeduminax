/**
 * Les fiches des jeux (le PO, 21/12) : pour chaque jeu, le but et 3 ou 4 étapes en images, quelques mots chacune.
 * Une fiche se lit en 5 secondes : pas de phrase longue, l'image explique. Un nouveau jeu = une entrée ici,
 * puis `<FicheJeu fiche={FICHES.id} />` dans son « Comment jouer ». Les dessins sont dans fiche.tsx.
 */
import { REGLAGES_NAIN_DEFAUT } from "@/lib/nain";
import type { IdJeu } from "./cartes";
import { Ballon, Bulle, Cadran, Carte, Choix, Chrono, Etages, Fleche, Geste, Gros, Halteres, Ligne, Picto, Rangs, Tampon, Tete, Ticket, Toits, type Fiche } from "./fiche";

export const FICHES: Record<IdJeu, Fiche> = {
  file: {
    joueurs: "2 à 12, à distance",
    seul: false,
    but: {
      image: (
        <Ligne serre>
          <Ticket n="12" />
          <Ticket n="47" />
          <Ticket n="88" />
        </Ligne>
      ),
      texte: "Se ranger dans l'ordre, sans dire son numéro",
    },
    etapes: [
      { image: <Carte titre="Le repas" gauche="1" droite="100" />, texte: "Une carte, de 1 à 100" },
      { image: <Ticket n="07" />, texte: "Ton numéro, en secret" },
      {
        image: (
          <Ligne colonne>
            <Bulle>Pâtes au beurre</Bulle>
            <Tete f="gobelin" />
          </Ligne>
        ),
        texte: "Une réponse à sa hauteur",
      },
      {
        image: (
          <Ligne serre>
            <Tete f="nain" taille="s" />
            <Tete f="gobelin" taille="s" />
            <Tete f="parrain" taille="s" />
            <Tampon>Nul</Tampon>
          </Ligne>
        ),
        texte: "Rangez-vous. Raté : Nul",
      },
    ],
  },

  tour: {
    joueurs: "Seul",
    seul: true,
    but: {
      image: (
        <Ligne serre>
          <Gros>Or</Gros>
          <Tete f="gobelin" />
        </Ligne>
      ),
      texte: "Remplir le trésor du Roi, sans fin",
    },
    etapes: [
      { image: <Geste doigt="toucher" />, texte: "Touche le filon\u00a0: de l'or" },
      {
        image: (
          <Ligne serre>
            <Tete f="gobelin" taille="s" />
            <Tete f="gobelin" taille="s" />
            <Tete f="gobelin" taille="s" />
          </Ligne>
        ),
        texte: "Recrute\u00a0: ils piochent même sans toi",
      },
      { image: <Gros action>×2</Gros>, texte: "Les améliorations doublent tout" },
      { image: <Etages n={8} faits={5} />, texte: "Un milliard\u00a0: une tour neuve, des couronnes" },
    ],
  },
  plus: {
    joueurs: "Seul",
    seul: true,
    but: {
      image: (
        <Ligne serre>
          <Halteres />
          <Tete f="gorille" />
        </Ligne>
      ),
      texte: "Soulever le plus de kilos, sans se tromper",
    },
    etapes: [
      {
        image: (
          <Ligne serre>
            <Gros petit>330 m</Gros>
            <Gros action>?</Gros>
          </Ligne>
        ),
        texte: "La carte de droite : plus ou moins ?",
      },
      { image: <Halteres />, texte: "Plus c'est serré, plus c'est lourd" },
      { image: <Chrono s={10} />, texte: "10 secondes par carte" },
      { image: <Tampon>Lâché</Tampon>, texte: "Une erreur, il lâche tout" },
    ],
  },

  poids: {
    joueurs: "Seul, ou à distance jusqu'à 9",
    seul: true,
    but: {
      image: (
        <Ligne serre>
          <Tete f="gorille" />
          <Gros action>KG</Gros>
        </Ligne>
      ),
      texte: "Rester le dernier sur le ring",
    },
    etapes: [
      {
        image: (
          <Ligne serre>
            <Tete f="gorille" />
            <Fleche sens="droite" />
            <Tete f="nain" />
          </Ligne>
        ),
        texte: "Maintiens, lâche\u00a0: tu charges",
      },
      {
        image: (
          <Ligne colonne>
            <Tete f="nain" />
            <Tete f="gorille" />
          </Ligne>
        ),
        texte: "Tout près\u00a0: saisis, puis jette",
      },
      { image: <Gros action>+20 kg</Gros>, texte: "Tu sors quelqu'un, tu grossis" },
      { image: <Picto nom="ring" />, texte: "Le ring rétrécit\u00a0: au centre" },
    ],
  },

  bal: {
    joueurs: "Seul, ou à distance jusqu'à 9",
    seul: true,
    but: { image: <Picto nom="masque" />, texte: "Démasquer l'intrus, ou ne pas te faire prendre" },
    etapes: [
      { image: <Carte titre="Ton carton" gauche="Gojo" droite="Kakashi" />, texte: "Le même carton pour tous, sauf l'intrus. Parfois, il n'a rien" },
      { image: <Bulle>Broche</Bulle>, texte: "Deux tours\u00a0: un mot chacun, sans en dire trop" },
      {
        image: (
          <Ligne serre>
            <Tete f="chat" />
            <Gros action>?</Gros>
          </Ligne>
        ),
        texte: "Votez. L'intrus tombe, vous gagnez",
      },
      { image: <Gros petit>+1 tour</Gros>, texte: "Vous hésitez\u00a0? Votez encore un tour" },
    ],
  },

  neuf: {
    joueurs: "Seul",
    seul: true,
    but: {
      image: (
        <Ligne serre>
          <Fleche sens="haut" />
          <Tete f="chat" />
        </Ligne>
      ),
      texte: "Grimper le plus haut possible, avant la brume",
    },
    etapes: [
      { image: <Toits nom="murs" />, texte: "Il s'accroche aux murs. Saute\u00a0: il part en face" },
      { image: <Toits nom="elan" />, texte: "Ressaute dès qu'il touche\u00a0: il prend de l'élan" },
      { image: <Toits nom="brume" />, texte: "La brume te touche\u00a0: une vie de moins" },
      { image: <Toits nom="sardine" />, texte: "20 sardines sans tomber\u00a0: une vie" },
    ],
  },

  balance: {
    joueurs: "2 à 12, à distance",
    seul: false,
    but: {
      image: <Cadran aiguille={42} />,
      texte: "Poser sa tête au plus près de la cible cachée",
    },
    etapes: [
      {
        image: (
          <Ligne colonne>
            <Tete f="parrain" taille="s" />
            <Cadran aiguille={-60} />
          </Ligne>
        ),
        texte: "La balance voit la cible",
      },
      { image: <Bulle>Un café</Bulle>, texte: "Un seul indice" },
      {
        image: (
          <Ligne colonne>
            <Geste doigt="cote" />
            <Cadran zone={false} aiguille={30} />
          </Ligne>
        ),
        texte: "Glisse ta tête, pose",
      },
      {
        image: (
          <Ligne serre>
            <Gros action>4</Gros>
            <Gros petit>3</Gros>
            <Gros petit>2</Gros>
          </Ligne>
        ),
        texte: "Plus près, plus de points",
      },
    ],
  },

  etage: {
    joueurs: "1 à 8, à distance",
    seul: false,
    but: { image: <Etages />, texte: "Monter les 15 étages ensemble" },
    etapes: [
      { image: <Choix />, texte: "Une question, 4 choix" },
      {
        image: (
          <Ligne serre>
            <Tete f="chat" taille="s" />
            <Tete f="ours" taille="s" />
            <Tete f="gorille" taille="s" />
            <Gros petit>3/5</Gros>
          </Ligne>
        ),
        texte: "La majorité répond",
      },
      { image: <Fleche sens="haut" />, texte: "Juste : on monte" },
      { image: <Fleche sens="bas" />, texte: "Faux : retour au palier" },
    ],
  },

  nain: {
    joueurs: "2 joueurs, à distance",
    seul: false,
    but: {
      image: (
        <Ligne>
          <Tete f="nain" taille="l" />
          <Gros>5 ?</Gros>
        </Ligne>
      ),
      texte: "Gagner le duel en 5 questions",
    },
    etapes: [
      { image: <Choix bon={2} />, texte: "4 choix" },
      { image: <Chrono s={REGLAGES_NAIN_DEFAUT.temps} />, texte: `${REGLAGES_NAIN_DEFAUT.temps} secondes au plus` },
      { image: <Gros action>1000</Gros>, texte: "Juste et vite : plus de points" },
      { image: <Gros>x2</Gros>, texte: "La dernière compte double" },
    ],
  },

  course: {
    joueurs: "Seul",
    seul: true,
    but: {
      image: (
        <Ligne>
          <Tete f="coureur" taille="l" />
          <Picto nom="lettre" />
        </Ligne>
      ),
      texte: "Courir le plus loin possible, loin du fisc",
    },
    etapes: [
      {
        image: (
          <Ligne colonne>
            <Geste doigt="haut" />
            <Tete f="coureur" taille="s" />
          </Ligne>
        ),
        texte: "Saute les factures",
      },
      {
        image: (
          <Ligne colonne>
            <Tete f="coureur" taille="s" />
            <Geste doigt="bas" />
          </Ligne>
        ),
        texte: "Glisse sous le péage",
      },
      {
        image: (
          <Ligne colonne>
            <Tete f="coureur" taille="s" />
            <Geste doigt="cote" />
          </Ligne>
        ),
        texte: "Change de couloir",
      },
      { image: <Gros action>+10 €</Gros>, texte: "Ramasse les billets" },
    ],
  },

  lucarne: {
    joueurs: "Seul ou à 2",
    seul: true,
    but: {
      image: (
        <Ligne>
          <Tete f="gorille" />
          <Ballon cage />
        </Ligne>
      ),
      texte: "Marquer plus de buts que l'autre",
    },
    etapes: [
      {
        image: (
          <Ligne colonne>
            <Tete f="gorille" taille="s" />
            <Geste doigt="cote" />
          </Ligne>
        ),
        texte: "Bouge",
      },
      {
        image: (
          <Ligne colonne>
            <Ballon />
            <Tete f="gorille" taille="s" />
          </Ligne>
        ),
        texte: "Saute, fais une tête",
      },
      {
        image: (
          <Ligne>
            <Tete f="gorille" taille="s" />
            <Ballon />
          </Ligne>
        ),
        texte: "Frappe",
      },
      { image: <Picto nom="jauge" />, texte: "Jauge pleine : ton pouvoir" },
    ],
  },

  contrat: {
    joueurs: "Plusieurs jours, entre membres",
    seul: false,
    but: {
      image: (
        <Ligne>
          <Picto nom="contrat" />
          <Tete f="gorille" taille="l" />
        </Ligne>
      ),
      texte: "Remplir ta mission sans que ta cible s'en doute",
    },
    etapes: [
      { image: <Picto nom="contrat" />, texte: "Demande un contrat" },
      {
        image: (
          <Ligne>
            <Tete f="gorille" />
            <Gros petit>?</Gros>
          </Ligne>
        ),
        texte: "Fais-le en douce",
      },
      { image: <Picto nom="photo" />, texte: "Envoie une preuve" },
      { image: <Tampon>Eu</Tampon>, texte: "Elle avoue, ou on vote" },
    ],
  },

  tierlist: {
    joueurs: "Seul, puis on compare",
    seul: true,
    but: {
      image: (
        <Rangs
          lignes={[
            ["S", ["gobelin", "nain"]],
            ["A", ["chat"]],
            ["D", ["gorille"]],
          ]}
        />
      ),
      texte: "Tout classer, de S à D",
    },
    etapes: [
      { image: <Tete f="ours" taille="l" />, texte: "Une carte à la fois" },
      {
        image: (
          <Ligne>
            <Geste doigt="toucher" />
            <Gros>B</Gros>
          </Ligne>
        ),
        texte: "Touche sa ligne",
      },
      {
        image: (
          <Ligne>
            <Tete f="ours" />
            <Geste doigt="glisser" />
          </Ligne>
        ),
        texte: "Change d'avis quand tu veux",
      },
      { image: <Picto nom="partage" />, texte: "Partage l'image" },
    ],
  },
};
