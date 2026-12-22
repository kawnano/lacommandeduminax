"use client";

import { useEffect } from "react";
import { jouerEffet, type Effet } from "./effets";

/** Un effet joué une fois à l'arrivée sur un écran (rien si les effets sont coupés, ou avant le premier geste). */
export function SonArrivee({ effet }: { effet: Effet }) {
  useEffect(() => jouerEffet(effet), [effet]);
  return null;
}
