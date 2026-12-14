import { randomBytes } from "node:crypto";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { EtatOffres } from "@/domaine/offres";

// T006, T007, T020, T026 — F28 : gardes serveur et panier selon l'état des offres. L'état est
// simulé (les autres suites tournent en parallèle sur la même base de test) ; le reste — panier,
// catalogue fictif, journal — est réel.

const etat: EtatOffres = { location: true, cloud: true, financement: true, fidelite: true, sepa: true };

vi.mock("@/domaine/offres", async (original) => {
  const reel = await original<typeof import("@/domaine/offres")>();
  return {
    ...reel,
    lireOffres: async () => ({ ...etat }),
    offreActive: async (o: keyof EtatOffres) => etat[o],
    exigerOffre: async (o: keyof EtatOffres) => {
      if (!etat[o]) throw new reel.OffreInactive(o);
    },
  };
});

const { ajouterAuPanier, lignesPanier, panierPour, retirerOffresInactives } = await import("@/domaine/catalogue/panier");
const { bonsAuPanierActifs } = await import("@/domaine/commande/devis");
const { dbSite } = await import("@/lib/db/site");

const APPAREIL = "EC-SUN-OSCAR2";
const LOGICIEL = "EC-DMS-CS-HOLTER-CLOUD";
const ACHAT = "EC-ELEC-HOLTER-50";

const jetons: string[] = [];
function visiteur() {
  const jeton = randomBytes(24).toString("base64url");
  jetons.push(jeton);
  return { jeton };
}

beforeEach(() => Object.assign(etat, { location: true, cloud: true, financement: true, fidelite: true, sepa: true }));

afterAll(async () => {
  for (const j of jetons) {
    const p = await panierPour({ jeton: j }, false);
    if (p) await dbSite().panier.delete({ where: { id: p.id } });
  }
});

describe("ajout au panier", () => {
  it("location inactive : la location au mois est refusée, l'achat reste possible", async () => {
    etat.location = false;
    const v = visiteur();
    const r = await ajouterAuPanier(v, { defaultCode: APPAREIL, formule: "mise_a_disposition", quantite: 1 });
    expect(r).toMatchObject({ ok: false, motif: "offre", message: "Cette offre se demande sur devis pour le moment." });
    expect((await ajouterAuPanier(v, { defaultCode: ACHAT, formule: "achat", quantite: 1 })).ok).toBe(true);
  });

  it("Cloud inactif : l'abonnement au logiciel est refusé, la location d'un appareil reste possible", async () => {
    etat.cloud = false;
    const v = visiteur();
    expect(await ajouterAuPanier(v, { defaultCode: LOGICIEL, formule: "mise_a_disposition", quantite: 1 })).toMatchObject({ ok: false, motif: "offre" });
    expect((await ajouterAuPanier(v, { defaultCode: APPAREIL, formule: "mise_a_disposition", quantite: 1 })).ok).toBe(true);
  });

  it("offres actives : parcours d'origine", async () => {
    const v = visiteur();
    expect((await ajouterAuPanier(v, { defaultCode: APPAREIL, formule: "mise_a_disposition", quantite: 1 })).ok).toBe(true);
  });
});

describe("panier contenant une offre devenue inactive", () => {
  it("les lignes au mois sont retirées et signalées, les achats restent", async () => {
    const v = visiteur();
    await ajouterAuPanier(v, { defaultCode: APPAREIL, formule: "mise_a_disposition", quantite: 1 });
    await ajouterAuPanier(v, { defaultCode: LOGICIEL, formule: "mise_a_disposition", quantite: 1 });
    await ajouterAuPanier(v, { defaultCode: ACHAT, formule: "achat", quantite: 2 });
    const panier = (await panierPour(v, false))!;

    expect(await retirerOffresInactives(panier.id)).toEqual([]);

    etat.location = false;
    expect(await retirerOffresInactives(panier.id)).toEqual([{ defaultCode: APPAREIL, sujet: "location" }]);
    etat.cloud = false;
    expect(await retirerOffresInactives(panier.id)).toEqual([{ defaultCode: LOGICIEL, sujet: "cloud" }]);

    const restantes = await lignesPanier(panier.id);
    expect(restantes.map((l) => [l.defaultCode, l.formule, l.quantite])).toEqual([[ACHAT, "achat", 2]]);
  });
});

describe("fidélité", () => {
  it("inactive : aucun bon au panier", async () => {
    etat.fidelite = false;
    expect(await bonsAuPanierActifs()).toBe(false);
  });
});
