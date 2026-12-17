"use client";

import { useSyncExternalStore } from "react";

// Caractéristiques de la variante affichée sur la fiche (F29, FR-029) : le sélecteur les
// publie, la galerie les lit pour montrer les photos de la valeur choisie. Une seule fiche
// par page : une mémoire de module suffit.

let courante: Record<string, string> | null = null;
const abonnes = new Set<() => void>();

export function publierVariante(attributs: Record<string, string>) {
  courante = attributs;
  abonnes.forEach((f) => f());
}

export function useVarianteAffichee(): Record<string, string> | null {
  return useSyncExternalStore(
    (f) => {
      abonnes.add(f);
      return () => abonnes.delete(f);
    },
    () => courante,
    () => null,
  );
}
