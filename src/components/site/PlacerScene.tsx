"use client";

import { useEffect } from "react";
import { placerScene } from "./place-scene";

/**
 * Relance le placement de la scène (place-scene.ts) si elle a été recréée sans que son script ne tourne
 * (navigation dans le site), et retire la place choisie quand la scène quitte la page.
 */
export function PlacerScene() {
  useEffect(() => {
    placerScene();
    return () => {
      delete document.documentElement.dataset.scene;
    };
  }, []);
  return null;
}
