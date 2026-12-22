import { Suspense } from "react";
import { EnLigne } from "@/components/site/presence";
import { moi } from "@/server/lecture/comptes";

/** Les jeux en plein écran, sans l'en-tête du site : un membre y reste en ligne (dans le reste du site, l'en-tête s'en charge). */
export default function LayoutPleinEcran({ children }: LayoutProps<"/">) {
  return (
    <>
      {children}
      <Suspense fallback={null}>
        <Membre />
      </Suspense>
    </>
  );
}

async function Membre() {
  return (await moi()) ? <EnLigne /> : null;
}
