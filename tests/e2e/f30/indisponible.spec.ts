import { expect, test } from "@playwright/test";
import { verifierAccessibilite } from "../axe";

// Panne de l'hébergeur (incident Scalingo du 18/12/2026) : la page servie quand la base de
// données ne répond pas ne lit aucune donnée et donne les coordonnées de secours.

test("page « site momentanément indisponible » : message, mail de secours, non indexable, accessible", async ({
  page,
}) => {
  await page.goto("/indisponible");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Le site revient dans un instant",
  );
  await expect(page.getByRole("link", { name: /contact@explocardio\.fr/ })).toHaveAttribute(
    "href",
    "mailto:contact@explocardio.fr",
  );
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await verifierAccessibilite(page);
});
