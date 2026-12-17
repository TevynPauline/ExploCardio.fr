import { describe, expect, it } from "vitest";
import { menusVariantes, photosPourChoix, varianteApresChoix, type VarianteChoix } from "@/domaine/catalogue/variantes";

// F29, lot D (FR-023 à FR-026) : un menu par caractéristique, combinaisons impossibles grisées.

const v = (defaultCode: string, Taille: string, Raccord: string): VarianteChoix => ({ defaultCode, configuration: `${Taille}, ${Raccord}`, attributs: { Taille, Raccord } });
const BRASSARDS = [v("S-L", "S", "Luer"), v("M-L", "M", "Luer"), v("M-B", "M", "Baïonnette"), v("L-B", "L", "Baïonnette")];

describe("menusVariantes", () => {
  it("un menu par caractéristique, dans l'ordre d'Odoo ; valeurs incompatibles grisées", () => {
    expect(menusVariantes(BRASSARDS, "S-L", "Configuration")).toEqual([
      { nom: "Taille", choisie: "S", valeurs: [{ valeur: "S", possible: true }, { valeur: "M", possible: true }, { valeur: "L", possible: true }] },
      { nom: "Raccord", choisie: "Luer", valeurs: [{ valeur: "Luer", possible: true }, { valeur: "Baïonnette", possible: false }] },
    ]);
    expect(menusVariantes(BRASSARDS, "M-L", "Configuration")[1]!.valeurs.every((x) => x.possible)).toBe(true);
  });

  it("sans caractéristique : un seul menu titré du nom par défaut ; rien pour une seule variante", () => {
    const lots = [{ defaultCode: "B50", configuration: "Boîte de 50" }, { defaultCode: "C500", configuration: "Carton de 500" }];
    expect(menusVariantes(lots, "C500", "Conditionnement")).toEqual([
      { nom: "Conditionnement", choisie: "Carton de 500", valeurs: [{ valeur: "Boîte de 50", possible: true }, { valeur: "Carton de 500", possible: true }] },
    ]);
    expect(menusVariantes(lots.slice(0, 1), "B50", "Conditionnement")).toEqual([]);
  });
});

describe("varianteApresChoix", () => {
  it("garde les autres choix quand la combinaison existe, sinon prend la plus proche", () => {
    expect(varianteApresChoix(BRASSARDS, "M-L", "Configuration", "Raccord", "Baïonnette")).toBe("M-B");
    expect(varianteApresChoix(BRASSARDS, "S-L", "Configuration", "Taille", "M")).toBe("M-L");
    expect(varianteApresChoix(BRASSARDS, "S-L", "Configuration", "Taille", "L")).toBe("L-B");
    // Valeur impossible avec les menus précédents : la variante ne change pas.
    expect(varianteApresChoix(BRASSARDS, "S-L", "Configuration", "Raccord", "Baïonnette")).toBe("S-L");
  });
});

describe("photosPourChoix", () => {
  const p = (chemin: string, valeur?: { attribut: string; valeur: string }) => ({ chemin, valeur });
  const PHOTOS = [p("commune-1"), p("rouge", { attribut: "Couleur", valeur: "Rouge" }), p("bleu", { attribut: "Couleur", valeur: "Bleu" }), p("commune-2")];
  it("photos de la valeur choisie d'abord, puis communes, sans les autres valeurs", () => {
    expect(photosPourChoix(PHOTOS, { Couleur: "Rouge" }).map((x) => x.chemin)).toEqual(["rouge", "commune-1", "commune-2"]);
    expect(photosPourChoix(PHOTOS, { Couleur: "Vert" }).map((x) => x.chemin)).toEqual(["commune-1", "commune-2"]);
    expect(photosPourChoix(PHOTOS, {}).map((x) => x.chemin)).toEqual(["commune-1", "commune-2"]);
  });
  it("sans photo commune ni propre, toutes les photos restent", () => {
    expect(photosPourChoix([p("bleu", { attribut: "Couleur", valeur: "Bleu" })], { Couleur: "Rouge" }).map((x) => x.chemin)).toEqual(["bleu"]);
  });
});
