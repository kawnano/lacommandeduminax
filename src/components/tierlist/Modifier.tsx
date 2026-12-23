"use client";

import { useLayoutEffect, useRef, useState, useTransition } from "react";
import { MAX_CARTES, MIN_CARTES, type CarteDTO } from "@/lib/tierlist";
import { modifierTierlist, retirerTierlist } from "@/server/tierlist/actions";
import { Icone } from "@/components/ui/Icone";
import { MessageErreur } from "@/components/ui/Erreur";
import { Choix, cleDeCarte, type Choisie } from "./Choix";
import { NomSousTete, Visuel } from "./Visuel";

type Proprietes = {
  id: string;
  cartes: CarteDTO[];
  cle: string | null;
  peutRetirer: boolean;
  fermer: () => void;
  quandModifiee: (cartes: CarteDTO[]) => void;
  quandRetiree: () => void;
};

/** Changer les cartes en cours de route : enlever celles en trop, en ajouter (les membres, le catalogue, des mots). */
export function Modifier({ id, cartes, cle, peutRetirer, fermer, quandModifiee, quandRetiree }: Proprietes) {
  const [retirees, setRetirees] = useState<Set<string>>(new Set());
  const [ajouts, setAjouts] = useState<Choisie[]>([]);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();

  // Une vraie fenêtre : rien derrière ne se touche, Échap la ferme, et le bouton qui l'a ouverte retrouve le focus.
  const feuille = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const f = feuille.current;
    f?.showModal();
    return () => f?.close();
  }, []);

  const existante = (c: string) => cartes.find((x) => cleDeCarte(x) === c);
  const total = cartes.length - retirees.size + ajouts.length;
  const estChoisie = (c: string) => {
    const e = existante(c);
    return e ? !retirees.has(e.id) : ajouts.some((a) => a.cle === c);
  };
  function basculerCarte(carteId: string) {
    setRetirees((r) => {
      const n = new Set(r);
      if (n.has(carteId)) n.delete(carteId);
      else n.add(carteId);
      return n;
    });
  }
  function basculer(c: Choisie) {
    const e = existante(c.cle);
    if (e) return basculerCarte(e.id);
    setAjouts((l) => (l.some((x) => x.cle === c.cle) ? l.filter((x) => x.cle !== c.cle) : total >= MAX_CARTES ? l : [...l, c]));
  }

  const rien = !retirees.size && !ajouts.length;
  const texte = total < MIN_CARTES ? `Au moins ${MIN_CARTES} cartes` : rien ? "Rien de changé" : `Enregistrer ${total} cartes`;

  function enregistrer() {
    setErreur(null);
    demarrer(async () => {
      const r = await modifierTierlist(id, { ajouter: ajouts.map((a) => a.entree), retirer: [...retirees] }, cle);
      if (r.ok) quandModifiee(r.donnees.cartes);
      else setErreur(r.message);
    });
  }

  return (
    <dialog
      ref={feuille}
      className="tl-feuille"
      aria-labelledby="tl-modifier"
      onClose={() => !feuille.current?.open && fermer()}
    >
      <div className="tl-feuille-dedans pile">
        <div className="tl-feuille-haut">
          <h2 id="tl-modifier" className="section">
            Les cartes
          </h2>
          <button type="button" className="rond" aria-label="Fermer" onClick={fermer}>
            <Icone nom="croix" />
          </button>
        </div>
        <ul className="tl-choisies" aria-label={`${total} cartes`}>
          {cartes
            .filter((c) => !retirees.has(c.id))
            .map((c) => (
              <li key={c.id}>
                <button type="button" aria-label={`Enlever ${c.titre}`} onClick={() => basculerCarte(c.id)}>
                  <Visuel carte={c} />
                  <NomSousTete carte={c} />
                  <i className="tl-pastille">
                    <Icone nom="croix" className="ic h-3 w-3" />
                  </i>
                </button>
              </li>
            ))}
          {ajouts.map((a) => (
            <li key={a.cle}>
              <button type="button" className="nouvelle" aria-label={`Enlever ${a.apercu.titre}`} onClick={() => basculer(a)}>
                <Visuel carte={a.apercu} />
                <NomSousTete carte={a.apercu} />
                <i className="tl-pastille">
                  <Icone nom="croix" className="ic h-3 w-3" />
                </i>
              </button>
            </li>
          ))}
        </ul>
        <h3 className="font-semibold">Ajouter</h3>
        <Choix estChoisie={estChoisie} basculer={basculer} pleine={total >= MAX_CARTES} nbChoisies={total} />
        {peutRetirer && <Retirer id={id} quand={quandRetiree} />}
        <div className="tl-feuille-bas">
          <MessageErreur texte={erreur} />
          <button type="button" className="bouton large" disabled={rien || total < MIN_CARTES} onClick={enregistrer} aria-busy={enCours}>
            {texte}
          </button>
        </div>
      </div>
    </dialog>
  );
}

function Retirer({ id, quand }: { id: string; quand: () => void }) {
  const [confirmer, setConfirmer] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();
  if (!confirmer) {
    return (
      <button type="button" className="bouton texte" onClick={() => setConfirmer(true)}>
        Retirer cette tierlist
      </button>
    );
  }
  return (
    <div className="pile-serree">
      <p className="doux petit">Elle disparaît pour tout le monde.</p>
      <button
        type="button"
        className="bouton second"
        aria-busy={enCours}
        onClick={() =>
          demarrer(async () => {
            const r = await retirerTierlist(id);
            if (r.ok) quand();
            else setErreur(r.message);
          })
        }
      >
        Confirmer le retrait
      </button>
      <MessageErreur texte={erreur} />
    </div>
  );
}
