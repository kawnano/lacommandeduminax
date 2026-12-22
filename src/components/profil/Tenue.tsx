"use client";

import Link from "next/link";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import type { Tenue as TenuePortee } from "@/lib/bazar";
import { compagnonOffert, objet, OBJETS, type Objet, type Rayon } from "@/lib/bazar";
import { A_CHOISIR, FIGURINE_BASE, imageBande, lirePerso, portraitFigurine } from "@/lib/figurines";
import { Dessin } from "@/components/bazar/Dessin";
import { Jouet } from "@/components/site/Jouet";
import { Icone } from "@/components/ui/Icone";

export type Place = "figurine" | Rayon;
const PLACES: [Place, string][] = [
  ["figurine", "Figurine"],
  ["compagnon", "Compagnon"],
  ["aura", "Aura"],
];
const TEINTES: Record<string, string> = { nain: "#e3cebc", gobelin: "#bee0ad", chat: "#f8dc9a", parrain: "#b9c4dc", randonneur: "#c9dfb8", coureur: "#f3e19b", gorille: "#ecb9ae", ours: "#dcc09c", durag: "#b8d3ee", fee: "#d6c5ed" };
const teinte = (t: string | undefined) => ({ "--teinte": t ?? "#d5dbde" }) as CSSProperties;

/** Une figurine en pied sur son carré ; celle de l'atelier montre son portrait. */
function EnPied({ figurine }: { figurine: string }) {
  const perso = lirePerso(figurine) !== null;
  // eslint-disable-next-line @next/next/no-img-element -- image fixe servie par notre serveur
  return <img src={perso ? portraitFigurine(figurine, 256) : imageBande(`/bande/entiere/${figurine}.webp`)} alt="" width={perso ? 256 : 480} height={perso ? 256 : 640} loading="lazy" decoding="async" draggable={false} />;
}

function Case({ nom, couleur, porte, neutre, enCours, children, onClick, onSurvol }: { nom: string; couleur: string | undefined; porte: boolean; neutre?: boolean; enCours: boolean; children: ReactNode; onClick: () => void; onSurvol?: () => void }) {
  return (
    <button type="button" className="loge-case" style={teinte(couleur)} data-neutre={neutre || undefined} aria-pressed={porte} aria-label={nom} title={nom} aria-disabled={enCours || undefined} onClick={() => !enCours && onClick()} onPointerEnter={(e) => e.pointerType === "mouse" && onSurvol?.()}>
      {children}
      {porte && <Icone nom="coche" />}
    </button>
  );
}

/**
 * Ma tenue : ce que je porte, et le rayon de l'emplacement choisi, un seul à la fois. Toucher équipe tout de suite ; toucher ce que l'on
 * porte le retire (sauf la figurine et le compagnon offert avec elle). À la souris, survoler essaie. Ce que l'on n'a pas encore mène au Bazar.
 */
export function Tenue({
  figurine,
  perso,
  surnom,
  tenue,
  possedes,
  place,
  enCours,
  changerPlace,
  prendre,
  porter,
  essayer,
}: {
  figurine: string;
  /** La figurine faite dans l'atelier, si le compte en a une. */
  perso: string | null;
  surnom: (f: string) => string;
  tenue: TenuePortee;
  possedes: readonly string[];
  place: Place;
  enCours: boolean;
  changerPlace: (p: Place) => void;
  prendre: (figurine: string) => void;
  porter: (rayon: Rayon, id: string | null) => void;
  essayer: (o: Objet | null) => void;
}) {
  const rayon = useRef<HTMLUListElement>(null);
  // Au téléphone, le rayon défile : ce que l'on porte arrive au milieu.
  useEffect(() => {
    const l = rayon.current;
    const c = l?.querySelector<HTMLElement>("[aria-pressed=true]");
    // La figurine neutre est au bout : on ouvre alors sur les autres, celles qu'on peut choisir.
    if (l && c && !c.dataset.neutre) l.scrollLeft = c.offsetLeft - (l.clientWidth - c.offsetWidth) / 2;
  }, [place]);

  const portes = { figurine: null, compagnon: objet(tenue.compagnon), aura: objet(tenue.aura) };
  const offert = compagnonOffert(figurine);
  const objets = place === "figurine" ? [] : OBJETS.filter((o) => o.rayon === place).sort((a, b) => Number(possedes.includes(b.id)) - Number(possedes.includes(a.id)));

  return (
    <>
      <div className="loge-places" role="group" aria-label="Ce que je porte">
        {PLACES.map(([id, nom]) => {
          const o = portes[id];
          return (
            <button key={id} type="button" aria-pressed={place === id} onClick={() => changerPlace(id)}>
              <span style={teinte(id === "figurine" ? TEINTES[figurine] : o?.teinte)} data-vide={(id !== "figurine" && !o) || undefined}>
                {id === "figurine" ? <EnPied figurine={figurine} /> : o ? <Dessin objet={o} /> : <Icone nom="plus" />}
              </span>
              <small>{nom}</small>
            </button>
          );
        })}
      </div>
      <ul ref={rayon} className="loge-casier" data-large={place !== "figurine" || undefined} aria-label={place === "figurine" ? "Les figurines" : place === "aura" ? "Les auras" : "Les compagnons"} onPointerLeave={() => essayer(null)}>
        {place === "figurine" ? (
          <>
            {[...(perso ? [perso] : []), ...A_CHOISIR.filter((f) => f !== FIGURINE_BASE), FIGURINE_BASE].map((f) => (
              <li key={f}>
                <Case nom={surnom(f)} couleur={TEINTES[f]} porte={figurine === f} neutre={f === FIGURINE_BASE} enCours={enCours} onClick={() => f !== figurine && prendre(f)}>
                  <EnPied figurine={f} />
                </Case>
              </li>
            ))}
            <li>
              <Link href="/profil/figurine" className="loge-case loge-bout">
                <span className="loge-crayon">
                  <Icone nom="crayon" />
                </span>
                <b>{perso ? "Modifier la mienne" : "Créer la mienne"}</b>
              </Link>
            </li>
          </>
        ) : (
          <>
            {objets.map((o) => (
              <li key={o.id}>
                {possedes.includes(o.id) ? (
                  <Case nom={o.nom} couleur={o.teinte} porte={tenue[place] === o.id} enCours={enCours} onClick={() => (tenue[place] !== o.id ? porter(place, o.id) : o.id !== offert && porter(place, null))} onSurvol={() => essayer(o)}>
                    <Dessin objet={o} />
                  </Case>
                ) : (
                  <Link href={`/bazar?objet=${o.id}`} prefetch={false} className="loge-case" style={teinte(o.teinte)} aria-label={`${o.nom}, ${o.prix} Minax, au Bazar`} title={o.nom} onPointerEnter={(e) => e.pointerType === "mouse" && essayer(o)}>
                    <Dessin objet={o} />
                    <em>
                      <span className="piece">M</span>
                      {o.prix}
                    </em>
                  </Link>
                )}
              </li>
            ))}
            <li>
              <Link href="/bazar" className="loge-case loge-bout">
                <Jouet nom="bazar" />
                <b>Au Bazar</b>
              </Link>
            </li>
          </>
        )}
      </ul>
    </>
  );
}
