import { beforeEach, describe, expect, it, vi } from "vitest";

// Admin › Catalogue sur le vrai Odoo (recette, 18/12/2026) : un article apparu ou disparu
// d'Odoo pendant l'affichage de la liste ne doit pas appeler updateTag (interdit au rendu).

const cache = vi.hoisted(() => ({ updateTag: vi.fn(), revalidateTag: vi.fn() }));
vi.mock("next/cache", () => cache);

const contenus = [{ id: "c1", defaultCode: "DISPARU", orphelin: false, etat: "publie" }];
vi.mock("@/lib/db/site", () => ({
  dbSite: () => ({
    contenuProduit: {
      findMany: async () => contenus,
      updateMany: vi.fn(async () => ({ count: 1 })),
    },
  }),
}));
vi.mock("@/connecteurs/registre", () => ({
  registre: {
    odoo: () => ({
      catalogue: { listerReferences: async () => [], lireArticle: async () => null },
    }),
  },
}));
vi.mock("@/domaine/recherche/index", () => ({ invaliderIndexRecherche: vi.fn() }));

describe("listerPourAdmin", () => {
  beforeEach(() => vi.clearAllMocks());

  it("marque l'orphelin et invalide le catalogue sans updateTag", async () => {
    const { listerPourAdmin } = await import("@/domaine/catalogue/administration");
    const { lignes } = await listerPourAdmin();
    expect(lignes).toMatchObject([{ reference: "DISPARU", etat: "orphelin" }]);
    expect(cache.updateTag).not.toHaveBeenCalled();
    expect(cache.revalidateTag).toHaveBeenCalledWith("catalogue", "max");
  });
});
