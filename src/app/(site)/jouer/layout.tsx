import "@/styles/balance.css";
import "@/styles/poste.css";
import "@/styles/file.css";
import "@/styles/nain.css";
import "@/styles/etage.css";

/** Les jeux en temps réel (La balance, La file, Le nain et les 5 questions, Dernier étage) : leurs feuilles de style ne se chargent que sur leurs pages. */
export default function LayoutJouer({ children }: LayoutProps<"/jouer">) {
  return children;
}
