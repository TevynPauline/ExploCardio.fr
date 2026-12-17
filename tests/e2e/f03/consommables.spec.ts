import { expect, test } from "@playwright/test";
import { verifierAccessibilite } from "../axe";

// T025 (US3, FR-022 à FR-024, SC-006).

test.describe.configure({ timeout: 90_000 });

const ELECTRODES = "/holter-ecg/electrodes-holter";

test("fiche consommable : prix unitaire et par lot, conditionnements, paliers ; quantité → prix et total", async ({ page }) => {
  await page.goto(ELECTRODES);
  await verifierAccessibilite(page);
  const main = page.locator("main");
  await expect(main.getByLabel("Conditionnement")).toHaveValue("Boîte de 50"); // F29 : menu déroulant
  await expect(main).toContainText("le lot de 50");
  await expect(main).toContainText("l’unité");
  await expect(main).toContainText("Prix dégressifs");
  await expect(main.getByRole("table", { name: "Prix dégressifs" })).toContainText("5 à 9");

  const total = page.getByTestId("total-consommable");
  const quantite = main.getByRole("spinbutton", { name: /Quantité/ });
  // F29 (FR-001, FR-002) : à quantité 1, ni « Prix appliqué » ni total.
  await expect(main).not.toContainText("Prix appliqué");
  await expect(total).toBeEmpty();
  await quantite.fill("4");
  await expect(total).toContainText("Total pour 4 lots");
  await expect(total).toContainText("72,00 € HT"); // 4 × 18,00
  await quantite.fill("10");
  await expect(total).toContainText("au lieu de"); // F29 (FR-005)
  await expect(main.getByRole("row", { name: /10 et plus/ })).toHaveAttribute("aria-current", "true");
  await expect(total).toContainText("150,00 € HT"); // 10 × 15,00

  await main.getByLabel("Conditionnement").selectOption("Carton de 500");
  await expect(main).toContainText("le lot de 500");
});

test("quantité supérieure au stock : quantité disponible et délai pour le reste", async ({ page }) => {
  await page.goto(`${ELECTRODES}?config=EC-ELEC-HOLTER-500`);
  await page.locator("main").getByRole("spinbutton", { name: /Quantité/ }).fill("999");
  await expect(page.locator("main")).toContainText(/\d+ disponibles immédiatement ; le reste sous \d+ jours\./);
});

test("ajout rapide : confirmation sans quitter la page ; équipements compatibles", async ({ page }) => {
  await page.goto(ELECTRODES);
  const url = page.url();
  await page.locator("main").getByRole("button", { name: "Ajouter au panier" }).click();
  await expect(page.locator("main").getByRole("status").filter({ hasText: "Ajouté au panier" })).toBeVisible();
  expect(page.url()).toBe(url);
  await page.getByRole("tab", { name: "Équipements compatibles" }).click();
  await page.getByRole("tabpanel").getByRole("link", { name: /DMS 300-4L/ }).click();
  await expect(page).toHaveURL(/\/holter-ecg\/dms-300-4l(\?|$)/);
});

test("SC-006 : un consommable compatible trouvé depuis un équipement et ajouté en moins de 60 secondes", async ({ page }) => {
  const debut = Date.now();
  await page.goto("/");
  await page.goto("/holter-ecg");
  await page.locator("main article").filter({ hasText: "DMS 300-4L" }).getByRole("link").click();
  await page.getByRole("tab", { name: "Consommables compatibles" }).click();
  const ligne = page.getByRole("tabpanel").locator("li").filter({ hasText: "Électrodes Holter — Boîte de 50" });
  await ligne.getByRole("button", { name: "Ajouter au panier" }).click();
  await expect(ligne.getByRole("status")).toContainText("Ajouté au panier");
  expect(Date.now() - debut).toBeLessThan(60_000);
  await page.goto("/panier");
  await expect(page.locator("main")).toContainText("Électrodes Holter");
});

test("F29 : un menu par caractéristique d'Odoo, combinaison impossible grisée, photo et adresse suivent", async ({ page }) => {
  await page.goto("/holter-tensionnel/suntech-brassard-mapa-orbit");
  const main = page.locator("main");
  const taille = main.getByLabel("Taille");
  const raccord = main.getByLabel("Raccord");
  await expect(main.getByLabel("Conditionnement")).toHaveCount(0);
  await expect(taille).toHaveValue("18-26 cm");
  // FR-024 : baïonnette n'existe pas en 18-26 cm.
  await expect(raccord.locator("option", { hasText: "Baïonnette" })).toBeDisabled();
  await expect(raccord.locator("option", { hasText: "Baïonnette" })).toContainText("non disponible dans cette combinaison");
  await taille.selectOption("26-34 cm");
  await raccord.selectOption("Baïonnette");
  // FR-025 : référence, prix et adresse suivent.
  await expect(main).toContainText("Réf. EC-SUN-ORBIT-M-BAI");
  await expect(page).toHaveURL(/config=EC-SUN-ORBIT-M-BAI/);
  // Taille sans baïonnette : on revient au raccord qui existe.
  await taille.selectOption("42-55 cm");
  await expect(raccord).toHaveValue("Luer");
  await verifierAccessibilite(page);
});
