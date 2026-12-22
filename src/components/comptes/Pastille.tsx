import { Icone, type NomIcone } from "@/components/ui/Icone";

/** L'icône d'une ligne du compte, dans son rond. */
export function Pastille({ nom }: { nom: NomIcone }) {
  return (
    <span className="pf-pic" aria-hidden="true">
      <Icone nom={nom} />
    </span>
  );
}
