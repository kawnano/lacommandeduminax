/** Les sons de l'ardoise en volume : une petite note de bois par ligne quand la tierlist est finie, de la dernière à la première. */
import { hz, note, souffle } from "@/components/son/bruitages";
import { voiesAudio } from "@/components/son/moteur";

const NOTES = [84, 79, 76, 72, 67];

export function sonnerLigne(i: number) {
  const v = voiesAudio();
  if (!v) return;
  const t = v.c.currentTime + 0.005;
  const f = hz(NOTES[i] ?? 67);
  note(v, f, t, i ? 0.28 : 0.9, 0.09, { echo: i ? 0.12 : 0.3 });
  note(v, f * 4, t, 0.07, 0.018);
  souffle(v, t, 0.02, 0.025, { f: 1800, q: 1.5 });
}
