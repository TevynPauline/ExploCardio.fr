import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// T002 — F28 : réglages des offres (défaut selon le mode du site, valeur enregistrée
// prioritaire), garde serveur et besoin prérempli. Base simulée : les réglages réels de la
// base de test ne sont pas modifiés (les autres suites tournent en parallèle).

const enregistres = new Map<string, string>();
const journal: { action: string; objet: string | null }[] = [];

vi.mock("@/lib/db/site", () => ({
  dbSite: () => ({
    parametre: {
      findMany: async ({ where }: { where: { cle: { in: string[] } } }) =>
        where.cle.in.filter((c) => enregistres.has(c)).map((c) => ({ cle: c, valeur: enregistres.get(c)! })),
    },
    journalAction: {
      create: async ({ data }: { data: { action: string; objet: string | null } }) => {
        journal.push({ action: data.action, objet: data.objet });
        return data;
      },
    },
  }),
}));

const { besoinDevis, exigerOffre, lireOffres, offreActive, OffreInactive } = await import("@/domaine/offres");

beforeEach(() => {
  enregistres.clear();
  journal.length = 0;
});
afterEach(() => vi.unstubAllEnvs());

describe("valeur par défaut selon le site", () => {
  it("démonstration : toutes les offres actives", async () => {
    vi.stubEnv("SITE_MODE", "demo");
    expect(await lireOffres()).toEqual({ location: true, cloud: true, financement: true, fidelite: true, sepa: true });
  });

  it.each(["recette", "prod"])("%s : toutes les offres inactives", async (mode) => {
    vi.stubEnv("SITE_MODE", mode);
    expect(await lireOffres()).toEqual({ location: false, cloud: false, financement: false, fidelite: false, sepa: false });
  });

  it("une valeur enregistrée l'emporte sur le défaut", async () => {
    vi.stubEnv("SITE_MODE", "prod");
    enregistres.set("offres.cloud", "true");
    vi.stubEnv("SITE_MODE", "prod");
    expect(await offreActive("cloud")).toBe(true);
    expect(await offreActive("location")).toBe(false);
    vi.stubEnv("SITE_MODE", "demo");
    enregistres.set("offres.sepa", "false");
    expect(await offreActive("sepa")).toBe(false);
  });
});

describe("garde serveur", () => {
  it("laisse passer une offre active", async () => {
    vi.stubEnv("SITE_MODE", "demo");
    await expect(exigerOffre("location", "test")).resolves.toBeUndefined();
    expect(journal).toEqual([]);
  });

  it("refuse et journalise une offre inactive", async () => {
    vi.stubEnv("SITE_MODE", "prod");
    await expect(exigerOffre("financement", "test")).rejects.toBeInstanceOf(OffreInactive);
    await expect(exigerOffre("financement", "test")).rejects.toThrow("Cette offre se demande sur devis pour le moment.");
    expect(journal[0]).toEqual({ action: "offre.refusee", objet: "financement" });
  });
});

describe("besoin prérempli de la demande de devis", () => {
  it("location, Cloud, financement", () => {
    expect(besoinDevis("location", { nom: "Holter ECG DMS 300-4L", reference: "DMS300-4L" })).toBe("Location au mois : Holter ECG DMS 300-4L (réf. DMS300-4L)");
    expect(besoinDevis("location", { nom: "Oscar 2" })).toBe("Location au mois : Oscar 2");
    expect(besoinDevis("cloud", { nom: "CardioScan" })).toBe("Accès Cloud : CardioScan");
    expect(besoinDevis("financement", { nom: "Système Strässle" })).toBe("Financement : Système Strässle");
    expect(besoinDevis("financement")).toBe("Financement de mon panier");
  });
});
