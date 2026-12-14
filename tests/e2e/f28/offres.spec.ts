import { expect, test, type Page } from "@playwright/test";
import { verifierAccessibilite } from "../axe";
import { requete } from "../bases";
import { COMPTES, connecterNavigateur } from "../session";

// T008, T021, T028 — F28 : offres désactivées au back-office (Paramètres › Offres du site),
// « Demander un devis » à la place de la location, de l'abonnement Cloud et du financement,
// fidélité et SEPA masqués, puis réactivation. Les réglages sont rétablis en fin de fichier.

test.describe.configure({ timeout: 300_000, mode: "serial" });

const CLES = ["offres.location", "offres.cloud", "offres.financement", "offres.fidelite", "offres.sepa"];

test.afterAll(async () => {
  await requete("site", `DELETE FROM parametre WHERE cle = ANY($1)`, [CLES]);
  await requete("site", `DELETE FROM demande_devis WHERE demandeur->>'email' LIKE 'test-f28-%'`);
});

const carte = (page: Page, cle: string) => page.locator(`#${cle.replace(/\./g, "-")}`);

async function regler(page: Page, actif: boolean) {
  await page.goto("/admin/parametres?theme=offres");
  await expect(page.getByRole("heading", { name: "Offres du site" })).toBeVisible();
  for (const cle of CLES) {
    const c = carte(page, cle);
    await c.getByRole("checkbox").setChecked(actif);
    await c.getByRole("button", { name: "Enregistrer" }).click();
    await expect(page.locator("main").getByRole("status")).toContainText("enregistré");
  }
}

test("offres inactives : demander un devis, fidélité et SEPA masqués ; réactivation", async ({ page, context }) => {
  await connecterNavigateur(context, COMPTES.admin);
  await regler(page, false);
  await verifierAccessibilite(page);
  const journal = await requete<{ n: number }>("site", `SELECT count(*)::int AS n FROM journal_action WHERE objet = 'offres.location'`);
  expect(journal[0]!.n).toBeGreaterThan(0);

  // Fiche d'un appareil proposé au mois : prix conservés, devis au lieu du panier.
  await page.goto("/holter-tensionnel/suntech-oscar-2?formule=mise-a-disposition");
  const main = page.locator("main");
  await expect(main).toContainText("le premier mois");
  await expect(main.getByRole("button", { name: "Ajouter la mise à disposition au panier" })).toHaveCount(0);
  const bouton = main.getByRole("button", { name: /^Demander un devis pour location au mois : / });
  await bouton.click();
  await expect(main.getByLabel("Modèle recherché ou besoin")).toHaveValue(/^Location au mois : /);
  await main.getByLabel("Nom", { exact: true }).fill("Dr Test F28");
  await main.getByLabel("Email", { exact: true }).fill(`test-f28-${Date.now()}@demo.explocardio.test`);
  await page.waitForTimeout(3500); // délai minimal anti-robots des formulaires
  await main.getByRole("button", { name: "Demander un devis", exact: true }).last().click();
  await expect(main.getByRole("status").filter({ hasText: "votre demande est transmise" })).toBeVisible();
  await verifierAccessibilite(page);

  await page.goto("/admin/devis");
  await expect(page.locator("main")).toContainText("Devis location au mois");

  // Mise à disposition et financement : devis, sans mensualités ni date de livraison.
  await page.goto("/mise-a-disposition");
  await expect(page.locator("main").getByRole("link", { name: /^Choisir / })).toHaveCount(0);
  await expect(page.locator("main").getByRole("button", { name: /^Demander un devis pour location au mois/ }).first()).toBeVisible();
  await page.goto("/financement");
  await expect(page.locator("main").getByRole("button", { name: /^Demander un devis pour financement/ })).toBeVisible();
  await page.goto("/financement/demande");
  await expect(page).toHaveURL(/\/financement$/);

  // Fidélité masquée dans Mon compte.
  await connecterNavigateur(context, COMPTES.clientDroits);
  await page.goto("/mon-compte");
  await expect(page.locator("main").getByRole("link", { name: /Bons d'achat/ })).toHaveCount(0);
  await expect(page.locator("main")).not.toContainText("droits d’assistance");
  await page.goto("/mon-compte/bons-achat");
  await expect(page).toHaveURL(/\/mon-compte$/);
  await page.goto("/mon-compte/logiciels");
  await expect(page.locator("main").getByRole("button", { name: "Souscrire l’abonnement" })).toHaveCount(0);

  // Réactivation : le parcours d'origine revient.
  await connecterNavigateur(context, COMPTES.admin);
  await regler(page, true);
  await page.goto("/holter-tensionnel/suntech-oscar-2?formule=mise-a-disposition");
  await expect(page.locator("main").getByRole("button", { name: "Ajouter la mise à disposition au panier" })).toBeVisible();
  await page.goto("/mise-a-disposition");
  await expect(page.locator("main").getByRole("link", { name: /^Choisir / }).first()).toBeVisible();
});
