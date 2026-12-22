import { EnTete } from "@/components/site/EnTete";
import { Neige, SceneDeSaison } from "@/components/site/Decor";

/** Pages du site avec le haut. Le diaporama de cérémonie est à part (plein écran). */
export default function LayoutSite({ children }: LayoutProps<"/">) {
  return (
    <>
      <Neige />
      <EnTete />
      <main className="page pile contenu flex-1 content-start pt-4">{children}</main>
      <SceneDeSaison />
    </>
  );
}
