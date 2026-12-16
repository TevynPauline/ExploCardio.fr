import { NotFound } from "../../erreurs";
import type { EnregistrementRemboursement, RemboursementAExecuter } from "../interfaces";
import { idDe, texteDe, type ClientOdoo, type Enregistrement } from "./client";
import type { Ecritures } from "./ecritures";

// F14 lot 3, L3-08 — remboursements des commandes du site en mode réel (plan-lots-2-3.md D8,
// facture à la livraison : réponse 5 de Régis du 2026-11-22).
//
// Deux cas, décidés par Régis dans Odoo :
// - avant la livraison (pas de facture) : il ANNULE la commande → remboursement intégral du
//   paiement Stripe enregistré à la commande (L3-05) ;
// - après la livraison (facture) : il fait un AVOIR sur la facture et le valide → remboursement
//   du montant restant de l'avoir.
// Le site rembourse par Stripe, puis enregistre un paiement sortant dans le journal « Carte
// (Stripe) », rapproché du paiement d'origine ou de l'avoir (qui passe « payé »). Un paiement
// sortant « Remboursement <objet> » déjà présent empêche tout second remboursement.

type Vente = Enregistrement & { name: string; origin: unknown; partner_id: unknown; invoice_ids?: number[] };
type Paiement = Enregistrement & { name?: string; payment_reference: unknown; amount: number; partner_id: unknown; move_id?: unknown };
type Avoir = Enregistrement & { name: string; reversed_entry_id: unknown; amount_residual: number; ref: unknown; partner_id: unknown };
type Journal = Enregistrement & { outbound_payment_method_line_ids?: number[] };
type LigneEcriture = Enregistrement & { account_id: unknown; account_type?: string; reconciled?: boolean; move_id?: unknown };

export type OptionsRemboursements = {
  origine: string;
  codeJournal: string;
  modeDe: (v: Vente) => string;
  jour: (d: Date) => string;
  /** Réglage manquant ou geste à faire à la main : signalé à l'équipe. */
  signaler: (detail: { ref: string; motif: string }) => void;
};

const centimes = (euros: unknown) => Math.round(Number(euros ?? 0) * 100);
const PREFIXE = "Remboursement ";

export function creerRemboursementsReels(client: ClientOdoo, ecritures: Ecritures, o: OptionsRemboursements) {
  /** Paiement Stripe de la commande, enregistré par le site à la commande (mémo « D… — ref »). */
  async function paiementEntrant(commande: string): Promise<Paiement | null> {
    const [p] = await client.searchRead<Paiement>(
      "account.payment",
      [["payment_type", "=", "inbound"], ["memo", "=like", `${commande} — %`]],
      ["payment_reference", "amount", "partner_id", "move_id"],
      { limite: 1 },
    );
    return p ?? null;
  }

  /** Un paiement sortant « Remboursement <objet>… » existe déjà : rien à rembourser. */
  async function dejaRembourse(objet: string): Promise<boolean> {
    const [p] = await client.searchRead("account.payment", [["payment_type", "=", "outbound"], ["memo", "=like", `${PREFIXE}${objet}%`]], ["id"], { limite: 1 });
    return Boolean(p);
  }

  async function venteDuSite(nom: string): Promise<Vente | null> {
    const [v] = await client.searchRead<Vente>("sale.order", [["name", "=", nom], ["origin", "=like", `${o.origine}%`]], ["name", "origin", "partner_id", "invoice_ids"], { limite: 1 });
    return v ?? null;
  }

  async function listerRemboursementsAExecuter(): Promise<RemboursementAExecuter[]> {
    const resultat: RemboursementAExecuter[] = [];

    // Après livraison : avoirs validés, pas encore réglés, de factures de commandes du site.
    const avoirs = await client.searchRead<Avoir>(
      "account.move",
      [["move_type", "=", "out_refund"], ["state", "=", "posted"], ["payment_state", "in", ["not_paid", "partial"]]],
      ["name", "reversed_entry_id", "amount_residual", "ref", "partner_id"],
    );
    for (const a of avoirs) {
      const factureId = idDe(a.reversed_entry_id);
      if (!factureId) continue;
      const [facture] = await client.read<Enregistrement & { invoice_origin: unknown }>("account.move", [factureId], ["invoice_origin"]);
      const commande = texteDe(facture?.invoice_origin);
      if (!commande) continue;
      const v = await venteDuSite(commande);
      if (!v || (await dejaRembourse(a.name))) continue;
      const p = await paiementEntrant(commande);
      resultat.push({
        id: `avoir:${a.id}`,
        commandeRef: commande,
        paiementRef: p ? texteDe(p.payment_reference) : null,
        modePaiement: o.modeDe(v),
        montantTtc: centimes(a.amount_residual),
        motif: texteDe(a.ref) ?? `Avoir ${a.name}`,
        bonsDeduitsHt: 0,
      });
    }

    // Avant livraison : commandes du site annulées, sans facture, payées par Stripe.
    const annulees = await client.searchRead<Vente>("sale.order", [["state", "=", "cancel"], ["origin", "=like", `${o.origine}%`]], ["name", "origin", "partner_id", "invoice_ids"]);
    for (const v of annulees) {
      if (v.invoice_ids?.length) continue; // facturée : le remboursement passe par un avoir
      const p = await paiementEntrant(v.name);
      if (!p || (await dejaRembourse(v.name))) continue;
      resultat.push({
        id: `annulation:${v.id}`,
        commandeRef: v.name,
        paiementRef: texteDe(p.payment_reference),
        modePaiement: o.modeDe(v),
        montantTtc: centimes(p.amount),
        motif: "Commande annulée avant expédition",
        bonsDeduitsHt: 0,
      });
    }
    return resultat;
  }

  /** Lignes « client » (compte à recevoir) d'une écriture, non encore lettrées. */
  async function lignesClient(moveId: number): Promise<LigneEcriture[]> {
    const lignes = await client.searchRead<LigneEcriture>("account.move.line", [["move_id", "=", moveId]], ["account_id", "account_type", "reconciled"]);
    return lignes.filter((l) => l.account_type === "asset_receivable" && !l.reconciled);
  }

  async function enregistrerRemboursement(r: EnregistrementRemboursement, cle: string): Promise<{ avoir: string }> {
    const { resultat } = await ecritures.uneFois(`remboursement:${cle}`, "commandes.enregistrerRemboursement", async () => {
      const [v] = await client.searchRead<Vente>("sale.order", [["name", "=", r.commandeRef]], ["name", "partner_id", "invoice_ids"], { limite: 1 });
      if (!v) throw new NotFound("Commande", r.commandeRef);
      const partenaire = idDe(v.partner_id)!;

      let avoir: Avoir | null = null;
      if (r.remboursementId?.startsWith("avoir:")) {
        const [lu] = await client.read<Avoir>("account.move", [Number(r.remboursementId.slice("avoir:".length))], ["name", "partner_id"]);
        avoir = lu ?? null;
      }
      const objet = avoir ? `${avoir.name} (${r.commandeRef})` : r.commandeRef;
      const memo = `${PREFIXE}${objet} — ${r.referenceStripe ?? "sans référence"}`;

      const [deja] = await client.searchRead<Paiement>("account.payment", [["payment_type", "=", "outbound"], ["memo", "=", memo]], ["name"], { limite: 1 });
      if (deja) return { avoir: avoir?.name ?? texteDe(deja.name) ?? r.commandeRef };

      const [journal] = await client.searchRead<Journal>("account.journal", [["code", "=", o.codeJournal], ["type", "=", "bank"]], ["outbound_payment_method_line_ids"], { limite: 1 });
      if (!journal) {
        o.signaler({ ref: r.commandeRef, motif: `remboursement de ${(r.montantTtc / 100).toFixed(2)} € fait dans Stripe, mais journal « Carte (Stripe) » (code ${o.codeJournal}) absent d'Odoo : paiement sortant à saisir à la main` });
        return { avoir: avoir?.name ?? r.commandeRef };
      }
      const methodes = journal.outbound_payment_method_line_ids?.length
        ? await client.read<Enregistrement & { code: string; payment_account_id: unknown }>("account.payment.method.line", journal.outbound_payment_method_line_ids, ["code", "payment_account_id"])
        : [];
      const methode = methodes.find((m) => m.code === "manual") ?? methodes[0];
      const id = (await client.appeler("account.payment", "create", [
        {
          payment_type: "outbound",
          partner_type: "customer",
          partner_id: partenaire,
          amount: r.montantTtc / 100,
          journal_id: journal.id,
          date: o.jour(new Date()),
          memo,
          payment_reference: r.referenceStripe ?? false,
          ...(methode ? { payment_method_line_id: methode.id } : {}),
        },
      ])) as number;
      await client.appeler("account.payment", "action_post", [[id]]);
      const [paiement] = await client.read<Paiement>("account.payment", [id], ["name", "move_id"]);

      // Rapprochement : le paiement sortant lettre l'avoir (après livraison) ou le paiement d'origine
      // (commande annulée). Sans écriture (compte d'attente non réglé), l'équipe le fait à la main.
      const sortant = idDe(paiement?.move_id);
      const cible = avoir ? avoir.id : idDe((await paiementEntrant(r.commandeRef))?.move_id);
      if (!sortant || !methode || !idDe(methode.payment_account_id)) {
        o.signaler({ ref: r.commandeRef, motif: "remboursement enregistré sans écriture : régler le « compte des paiements en attente » (sortants) du journal « Carte (Stripe) », puis le rapprocher" });
      } else if (cible) {
        const lignes = [...(await lignesClient(sortant)), ...(await lignesClient(cible))];
        if (lignes.length >= 2) await client.appeler("account.move.line", "reconcile", [lignes.map((l) => l.id)]);
      }

      // Remboursement fait directement dans Stripe sur une commande déjà facturée : l'avoir reste à faire.
      if (r.source === "stripe" && v.invoice_ids?.length) {
        o.signaler({ ref: r.commandeRef, motif: `remboursement de ${(r.montantTtc / 100).toFixed(2)} € fait dans Stripe : créer l'avoir de la facture dans Odoo, puis le rapprocher du paiement « ${memo} »` });
      }
      return { avoir: avoir?.name ?? texteDe(paiement?.name) ?? r.commandeRef };
    });
    return resultat;
  }

  return { listerRemboursementsAExecuter, enregistrerRemboursement };
}
