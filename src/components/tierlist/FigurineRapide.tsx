import { COUPES, idRapide, rapideAuHasard, type Rapide } from "@/lib/figurine-rapide";
import { couleurAffichee, PEAUX, POILS, type Pot } from "@/lib/pots";
import { Icone } from "@/components/ui/Icone";
import { Visuel } from "./Visuel";

/** La tête d'une figurine, dans un choix. */
export function Tete({ figurine, affiche = "4rem" }: { figurine: string; affiche?: string }) {
  return <Visuel carte={{ genre: "personne", titre: "", figurine, image: null, teinte: 0 }} affiche={affiche} tot />;
}

/** Créer une tête en quelques touches (le PO, 22/12 : « ultra simplifié ») : tout tient sur un écran, chaque touche se voit aussitôt. */
export function FigurineRapide({ r, changer }: { r: Rapide; changer: (r: Rapide) => void }) {
  const plus: { nom: string; mis: boolean; change: Partial<Rapide> }[] = [
    { nom: "Lunettes", mis: r.lunettes, change: { lunettes: !r.lunettes } },
    { nom: "Barbe", mis: r.poil === 2, change: { poil: r.poil === 2 ? 0 : 2 } },
    { nom: "Moustache", mis: r.poil === 1, change: { poil: r.poil === 1 ? 0 : 1 } },
    { nom: "Cils", mis: r.cils, change: { cils: !r.cils } },
  ];
  return (
    <div className="tl-rapide">
      <div className="tl-rapide-tete">
        <Tete figurine={idRapide(r)} affiche="8rem" />
        <button type="button" className="rond" aria-label="Au hasard" onClick={() => changer(rapideAuHasard())}>
          <Icone nom="de" />
        </button>
      </div>
      <div className="tl-rapide-choix">
        <Pots nom="Peau" pots={PEAUX} choisi={r.peau} choisir={(peau) => changer({ ...r, peau })} />
        <div className="tl-coupes" role="radiogroup" aria-label="Cheveux">
          {COUPES.map((c, coupe) => (
            <button key={c.id} type="button" role="radio" aria-checked={coupe === r.coupe} aria-label={c.nom} title={c.nom} onClick={() => changer({ ...r, coupe })}>
              <Tete figurine={idRapide({ ...r, coupe })} />
            </button>
          ))}
        </div>
        <Pots nom="Couleur des cheveux" pots={POILS} choisi={r.couleur} choisir={(couleur) => changer({ ...r, couleur })} />
        <div className="tl-plus" role="group" aria-label="En plus">
          {plus.map((p) => (
            <button key={p.nom} type="button" className="pastille" aria-pressed={p.mis} onClick={() => changer({ ...r, ...p.change })}>
              {p.nom}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function Pots({ nom, pots, choisi, choisir }: { nom: string; pots: readonly Pot[]; choisi: number; choisir: (i: number) => void }) {
  return (
    <div className="tl-pots" role="radiogroup" aria-label={nom}>
      {pots.map((p, i) => (
        <button key={p.id} type="button" role="radio" aria-checked={i === choisi} aria-label={p.nom} title={p.nom} style={{ "--c": couleurAffichee(p.c) } as React.CSSProperties} onClick={() => choisir(i)} />
      ))}
    </div>
  );
}
