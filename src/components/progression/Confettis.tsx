const COULEURS = ["#c62a1b", "#f5c742", "#1f7f7a", "#2d62b8", "#f08db0"];

/** Une pluie de confettis dans son cadre, pour l'œil seulement (coupée en mouvements réduits, progression.css). */
export function Confettis({ nombre = 36 }: { nombre?: number }) {
  return Array.from({ length: nombre }, (_, i) => (
    <i
      key={i}
      className="confetti"
      aria-hidden="true"
      style={{ left: `${(i * 37) % 100}%`, background: COULEURS[i % 5], animationDuration: `${1.8 + (i % 7) * 0.22}s`, animationDelay: `${(i % 11) * 0.06}s`, rotate: `${(i * 97) % 90}deg` }}
    />
  ));
}
