import { Icone } from "@/components/ui/Icone";

export type Message = { texte: string; ok: boolean } | null;

/** Ce qu'a donné la dernière action, lu à voix haute. */
export function Retour({ message }: { message: Message }) {
  if (!message) return <p role="status" className="cache" />;
  return message.ok ? (
    <p role="status" className="petit doux">
      {message.texte}
    </p>
  ) : (
    <p role="alert" className="erreur">
      <Icone nom="alerte" />
      {message.texte}
    </p>
  );
}
