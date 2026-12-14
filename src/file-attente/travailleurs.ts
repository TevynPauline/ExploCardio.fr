import { offreActive } from "@/domaine/offres";
import { traiterFile } from "./index";

// Travailleurs de la file d'attente, démarrés avec le serveur (instrumentation.ts).

let demarres = false;

export async function demarrerTravailleurs() {
  if (demarres) return;
  demarres = true;
  // Nettoyage quotidien des limites d'envoi (F01, T054).
  const { fileAttente } = await import("./index");
  const { nettoyerLimites } = await import("@/domaine/limites");
  const boss = await fileAttente();
  await boss.createQueue("nettoyage-limites").catch(() => undefined);
  await boss.schedule("nettoyage-limites", "15 3 * * *");
  await boss.work("nettoyage-limites", async () => {
    await nettoyerLimites();
  });
  // F02 : purge quotidienne des comptes non confirmés (30 jours) et rejeu des fiches clients.
  const { purgerNonConfirmes } = await import("@/domaine/comptes/inscription");
  const { creerFicheClient, FILE_FICHE_CLIENT } = await import("@/domaine/comptes/validation");
  await boss.createQueue("purge-comptes").catch(() => undefined);
  await boss.schedule("purge-comptes", "30 3 * * *");
  await boss.work("purge-comptes", async () => {
    await purgerNonConfirmes();
    // F03 : paniers de visiteurs inactifs depuis 30 jours.
    const { purgerPaniersAnonymes } = await import("@/domaine/catalogue/panier");
    await purgerPaniersAnonymes();
  });
  // F04 : rattrapage des commandes payées non enregistrées et des paiements abandonnés.
  await boss.createQueue("rattrapage-commandes").catch(() => undefined);
  await boss.schedule("rattrapage-commandes", "*/5 * * * *");
  await boss.work("rattrapage-commandes", async () => {
    const { rattraperCommandes } = await import("@/domaine/commande/effets");
    await rattraperCommandes();
  });
  // F04 : suivi des commandes (expédition, annulation, remboursements), toutes les 5 minutes (D6).
  await boss.createQueue("suivi-commandes").catch(() => undefined);
  await boss.schedule("suivi-commandes", "*/5 * * * *");
  await boss.work("suivi-commandes", async () => {
    const { suivreCommandes } = await import("@/domaine/commande/suivi");
    await suivreCommandes();
  });
  // F05 : suivi des locations (expédition, accès Cloud, impayés, retours), toutes les 5 minutes.
  await boss.createQueue("suivi-locations").catch(() => undefined);
  await boss.schedule("suivi-locations", "*/5 * * * *");
  await boss.work("suivi-locations", async () => {
    const { suivreLocations } = await import("@/domaine/location/suivi");
    await suivreLocations();
  });
  // F05 : rappels des locations (échéances, retours en retard), fermetures d'accès, chaque matin.
  await boss.createQueue("rappels-locations").catch(() => undefined);
  await boss.schedule("rappels-locations", "30 7 * * *");
  await boss.work("rappels-locations", async () => {
    const { envoyerRappelsLocations } = await import("@/domaine/location/rappels");
    await envoyerRappelsLocations();
  });
  // F06 : suivi de la fidélité toutes les 5 minutes ; rappels (fin des droits, expiration) chaque matin.
  await boss.createQueue("suivi-fidelite").catch(() => undefined);
  await boss.schedule("suivi-fidelite", "*/5 * * * *");
  await boss.work("suivi-fidelite", async () => {
    const { suivreFidelite } = await import("@/domaine/fidelite/suivi");
    // F28 (FR-010) : aucun calcul de fidélité quand l'offre est inactive.
    if (await offreActive("fidelite")) await suivreFidelite();
  });
  await boss.createQueue("rappels-fidelite").catch(() => undefined);
  await boss.schedule("rappels-fidelite", "0 8 * * *");
  await boss.work("rappels-fidelite", async () => {
    const { envoyerRappelsFidelite } = await import("@/domaine/fidelite/rappels");
    if (await offreActive("fidelite")) await envoyerRappelsFidelite();
  });
  // F12 : échéances des accès Cloud (délai de grâce, fermeture, rappels, alertes), toutes les heures.
  await boss.createQueue("acces-cloud").catch(() => undefined);
  await boss.schedule("acces-cloud", "7 * * * *");
  await boss.work("acces-cloud", async () => {
    const { traiterEcheancesCloud } = await import("@/domaine/cloud/echeances");
    await traiterEcheancesCloud();
  });
  // F04 : virements (rappel, réception, annulation à l'échéance), chaque matin.
  await boss.createQueue("virements").catch(() => undefined);
  await boss.schedule("virements", "0 7 * * *");
  await boss.work("virements", async () => {
    const { traiterVirements } = await import("@/domaine/commande/virement");
    await traiterVirements();
  });
  // F10 : relève des envois dus et reprises après une panne de l'outil d'envoi, chaque minute.
  await boss.createQueue("emails-envoi").catch(() => undefined);
  await boss.schedule("emails-envoi", "* * * * *");
  await boss.work("emails-envoi", async () => {
    const { releverEnvois } = await import("@/domaine/emailing/envoi");
    await releverEnvois();
  });
  // F10 : remise, rejets et ouvertures des envois récents, toutes les 15 minutes.
  await boss.createQueue("emails-suivi").catch(() => undefined);
  await boss.schedule("emails-suivi", "*/5 * * * *");
  await boss.work("emails-suivi", async () => {
    const { suivreEnvois } = await import("@/domaine/emailing/suivi");
    await suivreEnvois();
  });
  // F10 : paniers en attente, chaque heure.
  await boss.createQueue("emails-paniers").catch(() => undefined);
  await boss.schedule("emails-paniers", "20 * * * *");
  await boss.work("emails-paniers", async () => {
    const { traiterPaniers } = await import("@/domaine/emailing/scenarios");
    await traiterPaniers();
  });
  // F10 : scénarios quotidiens (réapprovisionnement, relances d'impayés).
  await boss.createQueue("emails-scenarios").catch(() => undefined);
  await boss.schedule("emails-scenarios", "30 8 * * *");
  await boss.work("emails-scenarios", async () => {
    const { traiterScenariosQuotidiens } = await import("@/domaine/emailing/scenarios");
    await traiterScenariosQuotidiens();
  });
  // F04 : copie des demandes de financement en opportunités, quand Odoo était injoignable.
  const { FILE_OPPORTUNITES, copierEnOpportunite } = await import("@/domaine/financement/demande");
  await traiterFile<{ demandeId: string }>(FILE_OPPORTUNITES, async ({ demandeId }) => {
    if (!(await copierEnOpportunite(demandeId, { depuisFile: true }))) throw new Error("Odoo injoignable : copie de la demande reportée.");
  });
  await traiterFile<{ compteId: string }>(FILE_FICHE_CLIENT, async ({ compteId }) => {
    await creerFicheClient(compteId);
  });
  const { FILE_COORDONNEES } = await import("@/domaine/comptes/profil");
  const { registre } = await import("@/connecteurs/registre");
  await traiterFile<{ ref: string; coordonnees: Record<string, unknown> }>(FILE_COORDONNEES, async ({ ref, coordonnees }) => {
    await registre.odoo().clients.mettreAJourCoordonnees(ref, coordonnees);
  });
  if (process.env.SITE_MODE !== "prod" && process.env.SITE_MODE !== "recette" && process.env.CONNECTOR_STRIPE !== "real") {
    const { FILE_CONFIRMATIONS_TARDIVES, envoyerAuGestionnaire } = await import(
      "@/connecteurs/stripe/demo/emission"
    );
    // Confirmations de paiement tardives de la page de démonstration (FR-028).
    await traiterFile<{ contenu: string; signature: string }>(FILE_CONFIRMATIONS_TARDIVES, async ({ contenu, signature }) => {
      const statut = await envoyerAuGestionnaire(contenu, signature);
      if (statut >= 500) throw new Error(`Gestionnaire des paiements : réponse ${statut}.`);
    });
  }
}
