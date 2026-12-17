import type { EtatDisponibilite } from "./interfaces";

// Disponibilité d'un kit (F29, lot E, FR-032) : nomenclature « kit » d'Odoo (mrp.bom de type
// phantom), dont le stock est celui de ses composants. Règle commune aux deux modes.

export type ComposantKit = {
  /** Quantité du composant pour un kit. */
  quantite: number;
  /** Stock libre du composant (free_qty). */
  libre: number;
  /** Délai fournisseur en jours ; null s'il n'y en a pas. */
  delaiJours: number | null;
};

/**
 * Pour `nombre` kits : « disponible » si chaque composant a le stock libre nécessaire ; sinon
 * « délai » du plus long des délais fournisseurs des composants manquants ; « indisponible »
 * si un composant manquant n'a pas de délai fournisseur (ou si le kit est vide).
 */
export function disponibiliteKit(composants: ComposantKit[], nombre = 1): EtatDisponibilite {
  if (!composants.length) return { etat: "indisponible" };
  const manquants = composants.filter((c) => c.libre < c.quantite * nombre);
  if (!manquants.length) return { etat: "disponible" };
  if (manquants.some((c) => c.delaiJours === null)) return { etat: "indisponible" };
  return { etat: "delai", delaiJours: Math.max(...manquants.map((c) => c.delaiJours!)) };
}

/** Nombre de kits que le stock libre des composants permet d'expédier tout de suite. */
export function kitsEnStock(composants: ComposantKit[]): number {
  if (!composants.length) return 0;
  return Math.min(...composants.map((c) => (c.quantite > 0 ? Math.floor(c.libre / c.quantite) : Number.POSITIVE_INFINITY)));
}

/** Délai de réassort d'un kit : le plus long des composants ; null si l'un n'en a pas. */
export function delaiReassortKit(composants: ComposantKit[]): number | null {
  if (!composants.length || composants.some((c) => c.delaiJours === null)) return null;
  return Math.max(...composants.map((c) => c.delaiJours!));
}
