/* eslint-disable @next/next/no-img-element -- figurines déjà à la bonne taille */
"use client";

import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { surnomDe } from "@/lib/bande";
import { enPied } from "@/lib/figurines";
import { FIGURINES_BANDE } from "@/lib/tierlist";
import { RANGS, type RecordTierlist, type StatsTierlistDTO } from "@/lib/tierlist-stats";
import { Icone } from "@/components/ui/Icone";
import { portrait } from "./portrait";

/** Au-delà, les figurines se marcheraient dessus : les noms de tous restent lus par les lecteurs d'écran. */
const MAX_FIGURINES = 3;

export function Statistiques({ stats }: { stats: StatsTierlistDTO }) {
  return (
    <div className="pile tl-large tl-stats">
      <p className="doux petit tl-stats-total">{stats.total === 1 ? "1 tierlist sur nous" : `${stats.total} tierlists sur nous`}</p>
      <div className="tl-records" data-nb={stats.records.length}>
        {stats.records.map((r) => (
          <Record key={r.id} r={r} />
        ))}
        {stats.soi.length > 0 && (
          <section className="tl-soi" aria-labelledby="tl-soi">
            <h2 id="tl-soi">Quand on se classe soi-même</h2>
            {stats.soi.map((s) => (
              <div key={s.figurine}>
                <img className="tl-tete" {...portrait(s.figurine)} sizes="52px" alt={surnomDe(s.figurine)} width={52} height={52} />
                <p>
                  {s.lignes.map((l, i) => (
                    <span key={i} data-rang={l.rang ?? "autre"}>
                      {l.nom}
                    </span>
                  ))}
                </p>
              </div>
            ))}
          </section>
        )}
      </div>
      <Chacun stats={stats} />
    </div>
  );
}

/** Un record : le nombre en grand, les figurines, et derrière « + » les tierlists où c'est arrivé. */
function Record({ r }: { r: RecordTierlist }) {
  const [ouvert, setOuvert] = useState(false);
  const noms = r.figurines.map(surnomDe).join(", ");
  return (
    <section className="tl-record" data-record={r.id} aria-labelledby={`tl-r-${r.id}`} style={{ "--chiffres": String(r.nombre).length } as CSSProperties}>
      <h2 id={`tl-r-${r.id}`}>{r.titre}</h2>
      {ouvert ? (
        <p className="tl-record-ou">
          {r.tierlists.map((t) => (
            <Link key={t.id} href={`/tierlist/${t.id}`}>
              {t.titre}
            </Link>
          ))}
        </p>
      ) : (
        <>
          <span className="tl-record-nb">{r.nombre}</span>
          <span className="tl-record-unite">{r.unite}</span>
          <span className="tl-record-figurines" role="img" aria-label={noms} data-nb={Math.min(r.figurines.length, MAX_FIGURINES)}>
            {r.figurines.slice(0, MAX_FIGURINES).map((f) => (
              <img key={f} {...enPied(f)} alt="" width={480} height={640} />
            ))}
          </span>
        </>
      )}
      {r.tierlists.length > 0 && (
        <button type="button" className="tl-record-plus" aria-expanded={ouvert} aria-label={`${r.titre} : dans quelles tierlists`} onClick={() => setOuvert(!ouvert)}>
          <Icone nom={ouvert ? "croix" : "plus"} />
        </button>
      )}
    </section>
  );
}

/** Une tête touchée monte sur l'ardoise : combien de fois elle a fini sur chaque ligne, et dans quelles tierlists. */
function Chacun({ stats }: { stats: StatsTierlistDTO }) {
  const [qui, setQui] = useState(stats.records[0]?.figurines[0] ?? FIGURINES_BANDE[0]);
  const [ligne, setLigne] = useState<number | null>(null);
  return (
    <section className="tl-chacun" aria-labelledby="tl-chacun">
      <h2 id="tl-chacun" className="section">
        Chacun sur l&apos;ardoise
      </h2>
      <div className="tl-chacun-tetes" role="group" aria-label="Choisir une figurine">
        {FIGURINES_BANDE.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={f === qui}
            aria-label={surnomDe(f)}
            onClick={() => {
              setQui(f);
              setLigne(null);
            }}
          >
            <img {...portrait(f)} sizes="76px" alt="" width={76} height={76} />
          </button>
        ))}
      </div>
      <div className="tl-chacun-ardoise" aria-live="polite">
        <h3>{surnomDe(qui)}</h3>
        {RANGS.map((r, n) => {
          const liste = stats.membres[qui][n];
          return (
            <button key={`${qui}-${r}`} type="button" className="tl-chacun-rang" data-rang={n} aria-expanded={ligne === n} aria-label={`${r} : ${liste.length} fois`} onClick={() => setLigne(ligne === n ? null : n)} disabled={!liste.length}>
              <b>{r}</b>
              <span>
                {liste.map((t, i) => (
                  <i key={i} style={{ animationDelay: `${i * 35}ms` }}>
                    {stats.titres[t]}
                  </i>
                ))}
              </span>
              <em>{liste.length || ""}</em>
            </button>
          );
        })}
      </div>
    </section>
  );
}
