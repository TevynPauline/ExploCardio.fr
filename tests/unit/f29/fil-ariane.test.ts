import { describe, expect, it } from "vitest";
import type { Categorie } from "@/connecteurs/odoo/interfaces";
import { etapesCatalogue } from "@/domaine/catalogue/fil-ariane";

// F29, lot B (FR-012 à FR-014) : le fil d'Ariane suit les niveaux du méga-menu.

const cat = (code: string, nom: string, niveau: 0 | 1 | 2, parentCode: string | null, rubrique: string) =>
  ({ code, nom, niveau, parentCode, rubrique, ordre: 0 }) as Categorie;

const ARBRE = [
  cat("holter-ecg", "Holter ECG", 0, null, "holter-ecg"),
  cat("acc-holter", "Accessoires Holter ECG", 1, "holter-ecg", "holter-ecg"),
  cat("cables", "Câbles pour Holter ECG", 2, "acc-holter", "holter-ecg"),
  cat("ecg-repos", "ECG", 0, null, "ecg-repos"),
  cat("ecg", "ECG de repos", 1, "ecg-repos", "ecg-repos"),
  cat("aspiration", "Aspiration pour ECG", 2, "ecg", "ecg-repos"),
];
const HOLTER = { libelle: "Holter ECG", chemin: "/holter-ecg" };
const ECG = { libelle: "ECG de repos", chemin: "/ecg-de-repos" };

describe("etapesCatalogue", () => {
  it("fiche : rubrique, catégorie, sous-catégorie puis produit, avec les liens du menu", () => {
    expect(etapesCatalogue(HOLTER, ARBRE, "cables", "Câble HDMI 10 brins")).toEqual([
      { libelle: "Holter ECG", href: "/holter-ecg" },
      { libelle: "Accessoires Holter ECG", href: "/holter-ecg?categorie=acc-holter" },
      { libelle: "Câbles pour Holter ECG", href: "/holter-ecg?categorie=cables" },
      { libelle: "Câble HDMI 10 brins" },
    ]);
  });

  it("un nom répété deux fois de suite n'apparaît qu'une fois", () => {
    expect(etapesCatalogue(ECG, ARBRE, "aspiration", "Système Strässle")).toEqual([
      { libelle: "ECG de repos", href: "/ecg-de-repos?categorie=ecg" },
      { libelle: "Aspiration pour ECG", href: "/ecg-de-repos?categorie=aspiration" },
      { libelle: "Système Strässle" },
    ]);
    expect(etapesCatalogue(ECG, ARBRE, "ecg")).toEqual([{ libelle: "ECG de repos" }]);
  });

  it("page de rubrique : une seule étape, sans lien ; catégorie inconnue ignorée", () => {
    expect(etapesCatalogue(HOLTER, ARBRE, null)).toEqual([{ libelle: "Holter ECG" }]);
    expect(etapesCatalogue(HOLTER, ARBRE, "inconnue", "Produit")).toEqual([{ libelle: "Holter ECG", href: "/holter-ecg" }, { libelle: "Produit" }]);
    expect(etapesCatalogue(HOLTER, ARBRE, "holter-ecg", "Produit")).toEqual([{ libelle: "Holter ECG", href: "/holter-ecg" }, { libelle: "Produit" }]);
  });
});
