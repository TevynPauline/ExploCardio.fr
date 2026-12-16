import { describe, expect, it } from "vitest";
import { creerEcritures, stockageMemoire } from "@/connecteurs/odoo/real/ecritures";
import { creerRemboursementsReels } from "@/connecteurs/odoo/real/remboursements";
import { clientDeTest, fauxOdoo } from "./faux-odoo";

// L3-08 — remboursements en mode réel (plan-lots-2-3.md D8, facture à la livraison) : commande
// annulée avant livraison ou avoir après livraison, paiement sortant dans le journal « Carte
// (Stripe) » rapproché, jamais deux fois.

type Ligne = Record<string, unknown> & { id: number };
const ORIGINE = "Site explocardio.fr";

function monter(options: { compteAttente?: boolean } = {}) {
  const d: Record<string, Ligne[]> = {
    "sale.order": [
      { id: 701, name: "D202612-0001", state: "cancel", origin: `${ORIGINE} (carte)`, partner_id: [9, "Cabinet"], invoice_ids: [] },
      { id: 702, name: "D202612-0002", state: "sale", origin: `${ORIGINE} (carte)`, partner_id: [9, "Cabinet"], invoice_ids: [801] },
      { id: 703, name: "D202612-0003", state: "cancel", origin: false, partner_id: [9, "Cabinet"], invoice_ids: [] },
    ],
    "account.payment": [
      { id: 61, payment_type: "inbound", memo: "D202612-0001 — pi_A", payment_reference: "pi_A", amount: 120, partner_id: [9, ""], move_id: [901, ""] },
      { id: 62, payment_type: "inbound", memo: "D202612-0002 — pi_B", payment_reference: "pi_B", amount: 240, partner_id: [9, ""], move_id: [902, ""] },
      { id: 63, payment_type: "inbound", memo: "D202612-0003 — pi_C", payment_reference: "pi_C", amount: 50, partner_id: [9, ""], move_id: [903, ""] },
    ],
    "account.move": [
      { id: 801, name: "F2026-0002", move_type: "out_invoice", state: "posted", invoice_origin: "D202612-0002" },
      { id: 802, name: "A2026-0001", move_type: "out_refund", state: "posted", payment_state: "not_paid", reversed_entry_id: [801, "F2026-0002"], amount_residual: 60, ref: "Brassard défectueux", partner_id: [9, ""] },
    ],
    "account.journal": [{ id: 40, name: "Carte (Stripe)", code: "STRP", type: "bank", outbound_payment_method_line_ids: [42] }],
    "account.payment.method.line": [{ id: 42, code: "manual", payment_account_id: options.compteAttente === false ? false : [726, "512003 Outstanding Payments"] }],
    "account.move.line": [
      { id: 9011, move_id: [901, ""], account_type: "asset_receivable", reconciled: false },
      { id: 8021, move_id: [802, ""], account_type: "asset_receivable", reconciled: false },
    ],
  };
  const lettrages: number[][] = [];
  const faux = fauxOdoo(d, (appel) => {
    const [, , , modele, methode, a] = appel.args as [string, number, string, string, string, unknown[]];
    if (modele === "account.payment" && methode === "action_post") {
      for (const p of d["account.payment"]!.filter((x) => (a[0] as number[]).includes(x.id))) {
        p.state = "paid";
        if (options.compteAttente === false) continue; // sans compte d'attente : pas d'écriture
        p.move_id = [5000 + p.id, ""];
        d["account.move.line"]!.push({ id: 50000 + p.id, move_id: [5000 + p.id, ""], account_type: "asset_receivable", reconciled: false });
      }
      return true;
    }
    if (modele === "account.move.line" && methode === "reconcile") {
      lettrages.push(a[0] as number[]);
      for (const l of d["account.move.line"]!.filter((x) => (a[0] as number[]).includes(x.id))) l.reconciled = true;
      return true;
    }
    return undefined;
  });
  const signalements: { ref: string; motif: string }[] = [];
  const r = creerRemboursementsReels(clientDeTest(faux.fetch), creerEcritures("copie-test", stockageMemoire()), {
    origine: ORIGINE,
    codeJournal: "STRP",
    modeDe: () => "carte",
    jour: () => "2026-12-14",
    signaler: (s) => signalements.push(s),
  });
  const sortants = () => d["account.payment"]!.filter((p) => p.payment_type === "outbound");
  return { d, r, lettrages, signalements, sortants };
}

describe("remboursements à exécuter", () => {
  it("commande annulée avant livraison et avoir après livraison ; jamais une commande hors site", async () => {
    const { r } = monter();
    const liste = await r.listerRemboursementsAExecuter();
    expect(liste).toEqual(
      expect.arrayContaining([
        { id: "avoir:802", commandeRef: "D202612-0002", paiementRef: "pi_B", modePaiement: "carte", montantTtc: 6000, motif: "Brassard défectueux", bonsDeduitsHt: 0 },
        { id: "annulation:701", commandeRef: "D202612-0001", paiementRef: "pi_A", modePaiement: "carte", montantTtc: 12000, motif: "Commande annulée avant expédition", bonsDeduitsHt: 0 },
      ]),
    );
    expect(liste).toHaveLength(2);
  });
});

describe("enregistrement du remboursement", () => {
  it("avoir : paiement sortant rapproché de l'avoir, puis plus rien à rembourser", async () => {
    const { r, sortants, lettrages } = monter();
    const res = await r.enregistrerRemboursement(
      { commandeRef: "D202612-0002", montantTtc: 6000, motif: "Brassard défectueux", source: "odoo", referenceStripe: "re_1", remboursementId: "avoir:802" },
      "odoo:avoir:802",
    );
    expect(res).toEqual({ avoir: "A2026-0001" });
    expect(sortants()).toEqual([expect.objectContaining({ amount: 60, memo: "Remboursement A2026-0001 (D202612-0002) — re_1", journal_id: [40, ""], partner_id: [9, ""] })]);
    expect(lettrages).toEqual([[expect.any(Number), 8021]]);
    expect((await r.listerRemboursementsAExecuter()).map((x) => x.id)).toEqual(["annulation:701"]);
  });

  it("commande annulée : paiement sortant rapproché du paiement d'origine", async () => {
    const { r, sortants, lettrages } = monter();
    await r.enregistrerRemboursement({ commandeRef: "D202612-0001", montantTtc: 12000, motif: "Commande annulée", source: "odoo", referenceStripe: "re_2", remboursementId: "annulation:701" }, "odoo:annulation:701");
    expect(sortants()).toHaveLength(1);
    expect(lettrages).toEqual([[expect.any(Number), 9011]]);
    expect((await r.listerRemboursementsAExecuter()).map((x) => x.id)).toEqual(["avoir:802"]);
  });

  it("jamais deux fois : même clé, ou même mémo sous une autre clé", async () => {
    const { r, sortants } = monter();
    const e = { commandeRef: "D202612-0001", montantTtc: 12000, motif: "Commande annulée", source: "odoo" as const, referenceStripe: "re_2", remboursementId: "annulation:701" };
    await r.enregistrerRemboursement(e, "odoo:annulation:701");
    await r.enregistrerRemboursement(e, "odoo:annulation:701");
    await r.enregistrerRemboursement(e, "autre-cle");
    expect(sortants()).toHaveLength(1);
  });

  it("compte d'attente non réglé : paiement enregistré, rapprochement signalé à l'équipe", async () => {
    const { r, sortants, lettrages, signalements } = monter({ compteAttente: false });
    await r.enregistrerRemboursement({ commandeRef: "D202612-0001", montantTtc: 12000, motif: "x", source: "odoo", referenceStripe: "re_3", remboursementId: "annulation:701" }, "c3");
    expect(sortants()).toHaveLength(1);
    expect(lettrages).toEqual([]);
    expect(signalements).toEqual([{ ref: "D202612-0001", motif: expect.stringContaining("compte des paiements en attente") }]);
  });

  it("remboursement fait dans Stripe sur une commande facturée : l'avoir est demandé à l'équipe", async () => {
    const { r, sortants, signalements } = monter();
    await r.enregistrerRemboursement({ commandeRef: "D202612-0002", montantTtc: 3000, motif: "Remboursement par carte", source: "stripe", referenceStripe: "re_4" }, "stripe:evt_1");
    expect(sortants()).toEqual([expect.objectContaining({ memo: "Remboursement D202612-0002 — re_4", amount: 30 })]);
    expect(signalements).toEqual([{ ref: "D202612-0002", motif: expect.stringContaining("créer l'avoir") }]);
  });
});
