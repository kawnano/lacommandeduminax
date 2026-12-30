import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import "@/styles/course-du-rat.css";
import { CourseDuRat } from "@/components/course-du-rat/CourseDuRat";
import { classementCourse } from "@/server/course-du-rat/lecture";
import { partage } from "@/server/apercu/liens";

export const metadata: Metadata = { title: "La course du rat", description: "Fuis le fisc, bats le record.", ...partage("La course du rat", "Fuis le fisc, bats le record.", "course") };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

/** La course du rat : plein écran, sans le haut du site, jouable sans compte (le PO, 18/12). */
export default function PageCourseDuRat() {
  return (
    <main className="cr-page">
      <Suspense fallback={<div className="cr-scene" aria-busy="true" />}>
        <Jeu />
      </Suspense>
    </main>
  );
}

async function Jeu() {
  const r = await classementCourse();
  return <CourseDuRat classementInitial={r.ok ? r.donnees : { lignes: [], moi: null, connecte: false }} />;
}
