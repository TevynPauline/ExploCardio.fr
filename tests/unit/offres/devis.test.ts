import { afterAll, describe, expect, it } from "vitest";
import { envoyerDemandeDevis, estSujetDevis } from "@/domaine/catalogue/devis";
import { besoinDevis } from "@/domaine/offres";
import { dbSite } from "@/lib/db/site";

// T005 — F28 : demandes de devis des offres inactives, enregistrées comme celle de l'ECG de
// repos (objet propre à l'offre, besoin prérempli conservé).

const emails: string[] = [];
afterAll(async () => {
  await dbSite().demandeDevis.deleteMany({ where: { demandeur: { path: ["email"], string_contains: "test-f28-" } } });
  void emails;
});

const saisie = (besoin: string) => {
  const email = `test-f28-${Math.random().toString(36).slice(2)}@demo.explocardio.test`;
  emails.push(email);
  return { besoin, nom: "Dr Test", email, telephone: "", cabinet: "Cabinet test", message: "" };
};

describe("sujets de devis F28", () => {
  it("seuls les sujets connus sont admis", () => {
    for (const s of ["ecg", "hebergement", "location", "cloud", "financement"]) expect(estSujetDevis(s)).toBe(true);
    expect(estSujetDevis("autre")).toBe(false);
  });

  it.each([
    ["location", "Devis location au mois", besoinDevis("location", { nom: "Oscar 2", reference: "EC-SUN-OSCAR2" })],
    ["cloud", "Devis accès Cloud", besoinDevis("cloud", { nom: "CardioScan Holter ECG" })],
    ["financement", "Devis financement", besoinDevis("financement")],
  ] as const)("%s : objet « %s », besoin conservé", async (sujet, objet, besoin) => {
    const s = saisie(besoin);
    expect(await envoyerDemandeDevis(s, sujet)).toEqual({ ok: true });
    const d = await dbSite().demandeDevis.findFirst({ where: { demandeur: { path: ["email"], equals: s.email } } });
    expect(d?.objet).toBe(objet);
    expect((d?.demandeur as { besoin: string }).besoin).toBe(besoin);
  });
});
