import { expect, test } from "@playwright/test";
import { verifierAccessibilite } from "../axe";
import { PAGES_F01 } from "./outils";

// T018 (FR-038, FR-046) : chaque page de F01 existe, sans erreur ; les familles listent
// leurs articles avec prix HT.

test("chaque page de F01 s'affiche sans erreur et reste accessible", async ({ page }) => {
  test.setTimeout(120_000);
  for (const chemin of PAGES_F01) {
    const reponse = await page.goto(chemin);
    expect(reponse?.status(), chemin).toBe(200);
    await expect(page.getByRole("heading", { level: 1 }), chemin).toBeVisible();
    await verifierAccessibilite(page);
  }
});

test("les pages de familles listent les articles avec leur prix HT (pages catégorie de F03)", async ({ page }) => {
  await page.goto("/holter-tensionnel");
  const oscar = page.locator("main article").filter({ has: page.getByRole("heading", { name: "Oscar 2", exact: true }) });
  await expect(oscar).toContainText("HT");
  await page.goto("/holter-tensionnel/suntech-brassard-mapa-orbit?config=EC-SUN-ORBIT-M");
  await expect(page.locator("main")).toContainText("98-0239-22");
});

test("la page Holter ECG mène à la rubrique ECG de repos (F29 : /ecg-de-repos)", async ({ page }) => {
  await page.goto("/holter-ecg");
  await page.getByRole("link", { name: /ECG de repos/ }).first().click();
  await expect(page).toHaveURL(/\/ecg-de-repos$/);
});

test("une page inexistante affiche la page introuvable à la charte", async ({ page }) => {
  const r = await page.goto("/page-qui-n-existe-pas");
  expect(r?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Cette page n’existe pas");
  await expect(page.getByRole("link", { name: "Accueil", exact: true })).toBeVisible();
});
