import { describe, expect, it } from "vitest";
import { delaiReassortKit, disponibiliteKit, kitsEnStock } from "@/connecteurs/odoo/kits";

// F29, lot E (FR-032) : disponibilité d'un kit à partir de ses composants.

const c = (quantite: number, libre: number, delaiJours: number | null) => ({ quantite, libre, delaiJours });

describe("disponibiliteKit", () => {
  it("disponible si chaque composant a le stock libre nécessaire", () => {
    expect(disponibiliteKit([c(1, 3, null), c(2, 2, 5)])).toEqual({ etat: "disponible" });
  });
  it("délai : le plus long des composants manquants seulement", () => {
    expect(disponibiliteKit([c(1, 0, 12), c(2, 1, 5), c(1, 9, 30)])).toEqual({ etat: "delai", delaiJours: 12 });
  });
  it("indisponible si un composant manquant n'a pas de délai fournisseur, ou kit vide", () => {
    expect(disponibiliteKit([c(1, 0, 12), c(1, 0, null)])).toEqual({ etat: "indisponible" });
    expect(disponibiliteKit([])).toEqual({ etat: "indisponible" });
  });
  it("tient compte du nombre de kits demandés", () => {
    expect(disponibiliteKit([c(2, 5, 7)], 2)).toEqual({ etat: "disponible" });
    expect(disponibiliteKit([c(2, 5, 7)], 3)).toEqual({ etat: "delai", delaiJours: 7 });
  });
});

describe("kitsEnStock et delaiReassortKit", () => {
  it("le composant le plus rare limite le nombre de kits ; délai le plus long, null si l'un n'en a pas", () => {
    expect(kitsEnStock([c(1, 3, 5), c(2, 5, 8)])).toBe(2);
    expect(delaiReassortKit([c(1, 3, 5), c(2, 5, 8)])).toBe(8);
    expect(delaiReassortKit([c(1, 3, 5), c(2, 5, null)])).toBeNull();
  });
});
