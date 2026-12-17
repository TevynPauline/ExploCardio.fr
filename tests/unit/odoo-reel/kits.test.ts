import { describe, expect, it } from "vitest";
import { jeuOdoo, odooReelDeTest } from "./jeu-odoo";

// F29, lot E (FR-031 à FR-034) : kits d'Odoo (mrp.bom de type phantom) en mode réel. Le kit
// « DMS 300-3A4B » se compose d'un enregistreur publié (DMS 300-4L4B, 3 en stock, délai 7 j)
// et d'une pièce non publiée (« câble », lue à part, avec son propre fournisseur).

function avecKit(cable: { libre: number; delai: number | null }) {
  const d = jeuOdoo();
  d["product.product"]!.push({ id: 900, product_tmpl_id: [900, "Câble patient (pièce de kit)"], default_code: "CABLE-KIT", free_qty: cable.libre, active: true });
  if (cable.delai !== null) d["product.supplierinfo"]!.push({ id: 900, product_tmpl_id: [900, "x"], product_id: false, product_code: false, delay: cable.delai, sequence: 1 });
  const idKit = d["product.product"]!.find((v) => v.default_code === "DMS 300-3A4B")!.id;
  const idEnregistreur = d["product.product"]!.find((v) => v.default_code === "DMS 300-4L4B")!.id;
  d["mrp.bom"] = [{ id: 1, type: "phantom", active: true, product_tmpl_id: [1, "x"], product_id: [idKit, "x"], product_qty: 1 }];
  d["mrp.bom.line"] = [
    { id: 1, bom_id: [1, "x"], product_id: [idEnregistreur, "x"], product_qty: 1 },
    { id: 2, bom_id: [1, "x"], product_id: [900, "x"], product_qty: 2 },
  ];
  return odooReelDeTest(d);
}

describe("kits en mode réel", () => {
  it("tous les composants en stock : disponible ; le plus rare limite la quantité", async () => {
    const { odoo } = avecKit({ libre: 4, delai: null });
    const [d] = await odoo.stock.lireDisponibilite(["DMS 300-3A4B"]);
    expect(d).toMatchObject({ achat: { etat: "disponible" }, quantiteDisponible: 2 });
  });

  it("composant manquant avec délai fournisseur : expédié sous le plus long des délais manquants", async () => {
    const { odoo } = avecKit({ libre: 0, delai: 12 });
    const [d] = await odoo.stock.lireDisponibilite(["DMS 300-3A4B"]);
    expect(d).toMatchObject({ achat: { etat: "delai", delaiJours: 12 }, quantiteDisponible: 0, delaiReassortJours: 12 });
  });

  it("composant manquant sans délai fournisseur : indisponible, refusé avant paiement", async () => {
    const { odoo } = avecKit({ libre: 0, delai: null });
    const [d] = await odoo.stock.lireDisponibilite(["DMS 300-3A4B"]);
    expect(d!.achat).toEqual({ etat: "indisponible" });
    await expect(odoo.stock.reserver([{ defaultCode: "DMS 300-3A4B", quantite: 1 }], "k1")).rejects.toMatchObject({ code: "OUT_OF_STOCK" });
  });

  it("avant paiement : la règle s'applique à la quantité commandée (FR-033)", async () => {
    const { odoo } = avecKit({ libre: 4, delai: null });
    expect(await odoo.stock.reserver([{ defaultCode: "DMS 300-3A4B", quantite: 2 }], "k2")).toEqual({ reference: "RES-k2" });
    // 3 kits : 6 câbles nécessaires, 4 en stock, pas de délai → refusé.
    await expect(odoo.stock.reserver([{ defaultCode: "DMS 300-3A4B", quantite: 3 }], "k3")).rejects.toMatchObject({ code: "OUT_OF_STOCK" });
  });

  it("lecture seule ; sans nomenclature, la disponibilité du produit reste la sienne (FR-034)", async () => {
    const { odoo, faux } = avecKit({ libre: 4, delai: null });
    await odoo.stock.lireDisponibilite(["DMS 300-3A4B"]);
    expect(faux.appels.some((a) => ["create", "write", "unlink"].includes(String((a.args as unknown[])[4])))).toBe(false);
    const sansMrp = odooReelDeTest();
    delete sansMrp.donnees["mrp.bom"];
    const [d] = await sansMrp.odoo.stock.lireDisponibilite(["DMS 300-3A4B"]);
    expect(d!.achat).toEqual({ etat: "delai", delaiJours: 7 });
  });
});
