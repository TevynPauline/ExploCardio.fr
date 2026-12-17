import { expect, test, type Page } from "@playwright/test";
import { verifierAccessibilite } from "../axe";
import { COMPTES, connecterNavigateur } from "../session";
import { requete } from "./outils";

// T033 (US6, FR-036, FR-037, FR-040, SC-008). Article de test : Mobil-O-Graph, remis en état à la fin.

test.describe.configure({ mode: "serial", timeout: 180_000 });

const REF = "EC-IEM-MOBILOGRAPH";
const ADMIN = `/admin/catalogue/${REF}`;
const FICHE = "/holter-tensionnel/iem-mobil-o-graph";
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=", "base64");

async function enregistrer(page: Page) {
  await page.getByRole("button", { name: "Enregistrer le contenu" }).click();
}

test("liste des articles d'Odoo et de l'état de leur contenu ; données d'Odoo en lecture seule", async ({ page }) => {
  await connecterNavigateur(page.context(), COMPTES.admin);
  await page.goto("/admin/catalogue");
  await verifierAccessibilite(page);
  const ligne = page.getByRole("row", { name: /SunTech Oscar 2/ });
  await expect(ligne).toContainText("Publié");
  await expect(page.getByRole("row", { name: /Tensiomètre électronique/ })).toContainText("En préparation");

  await page.goto(ADMIN);
  await verifierAccessibilite(page);
  await expect(page.getByText("Ces informations se gèrent dans Odoo")).toBeVisible();
  // Aucun champ de prix, stock, référence, configuration ou formule (US6-4).
  for (const nom of ["prix", "prixHt", "stock", "quantite", "defaultCode", "configuration", "formules"]) {
    await expect(page.locator(`[name="${nom}"]`)).toHaveCount(0);
  }
});

test("publication refusée avec la liste de ce qui manque ; rédaction, photo, publication, recherche, adresse modifiée", async ({ page }) => {
  await connecterNavigateur(page.context(), COMPTES.admin);
  const [avant] = await requete<{ textes: { descriptionCourte?: string }; slug: string }>("site", `SELECT textes, slug FROM contenu_produit WHERE "defaultCode" = $1`, [REF]);
  const debut = Date.now();
  try {
    await page.goto(ADMIN);
    await page.getByRole("button", { name: "Remettre en préparation" }).click();
    await expect(page.getByRole("status").filter({ hasText: "remis en préparation" })).toBeVisible();
    expect((await page.request.get(FICHE)).status()).toBe(404);
    await page.goto("/holter-tensionnel");
    await expect(page.locator("main")).not.toContainText("Mobil-O-Graph");

    await page.goto(ADMIN);
    await page.getByLabel(/Description courte/).fill("");
    await enregistrer(page);
    await expect(page.getByRole("status").filter({ hasText: "Contenu enregistré." })).toBeVisible();
    await page.getByRole("button", { name: "Publier" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Publication impossible" })).toContainText("La description courte.");

    // Photo sans texte de remplacement : refusée, saisie conservée.
    await page.getByLabel(/Description courte/).fill("Holter tensionnel et mesure de la rigidité artérielle (texte de test).");
    await page.getByLabel("Ajouter une photo").setInputFiles({ name: "photo.png", mimeType: "image/png", buffer: PNG });
    await enregistrer(page);
    await expect(page.getByRole("alert").filter({ hasText: "texte de remplacement" }).first()).toBeVisible();
    await expect(page.getByLabel(/Description courte/)).toHaveValue(/rigidité artérielle/);

    await page.getByLabel("Ajouter une photo").setInputFiles({ name: "photo.png", mimeType: "image/png", buffer: PNG });
    await page.getByLabel("Texte de remplacement de la nouvelle photo").fill("Enregistreur Mobil-O-Graph (photo de test)");
    await page.getByLabel("Adresse de la fiche").fill("iem-mobil-o-graph-test");
    await enregistrer(page);
    await expect(page.getByRole("status").filter({ hasText: "Contenu enregistré." })).toBeVisible();
    await page.getByRole("button", { name: "Publier" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Produit publié" })).toBeVisible();
    expect(Date.now() - debut).toBeLessThan(10 * 60_000); // SC-008

    await page.goto("/holter-tensionnel/iem-mobil-o-graph-test");
    await expect(page.getByRole("img", { name: "Enregistreur Mobil-O-Graph (photo de test)" })).toBeVisible();
    await page.goto(FICHE);
    await expect(page).toHaveURL(/iem-mobil-o-graph-test/); // ancienne adresse redirigée
    await page.goto("/recherche?q=mobil");
    await expect(page.locator("main").getByRole("link", { name: /Mobil-O-Graph/ }).first()).toHaveAttribute("href", /iem-mobil-o-graph-test/);
    const journal = await requete("site", `SELECT 1 FROM journal_action WHERE objet = $1 AND action IN ('catalogue.contenu', 'catalogue.publication')`, [REF]);
    expect(journal.length).toBeGreaterThanOrEqual(2);
  } finally {
    // Remise en état par l'écran (invalide les caches) : adresse, description, photo retirée, publié.
    await page.goto(ADMIN);
    await page.getByLabel("Adresse de la fiche").fill(avant!.slug);
    await page.getByLabel(/Description courte/).fill(avant!.textes.descriptionCourte ?? "");
    for (const c of await page.getByRole("checkbox", { name: "Retirer" }).all()) await c.check();
    await enregistrer(page);
    await expect(page.getByRole("status").filter({ hasText: "Contenu enregistré." })).toBeVisible();
    if (await page.getByRole("button", { name: "Publier" }).isVisible()) {
      await page.getByRole("button", { name: "Publier" }).click();
      await expect(page.getByRole("status").filter({ hasText: "Produit publié" })).toBeVisible();
    }
    await requete("site", `UPDATE contenu_produit SET "anciensSlugs" = '{}' WHERE "defaultCode" = $1`, [REF]);
  }
});

test("F29 : ordre des photos et des documents, types de documents élargis", async ({ page }) => {
  await connecterNavigateur(page.context(), COMPTES.admin);
  const PDF = Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n");
  try {
    await page.goto(ADMIN);
    for (const texte of ["Photo A (test)", "Photo B (test)"]) {
      await page.getByLabel("Ajouter une photo").setInputFiles({ name: "photo.png", mimeType: "image/png", buffer: PNG });
      await page.getByLabel("Texte de remplacement de la nouvelle photo").fill(texte);
      await enregistrer(page);
      await expect(page.getByRole("img", { name: texte })).toBeVisible({ timeout: 15_000 });
    }
    // FR-018 : la liste des types vient de la liste unique.
    const types = page.getByLabel("Type", { exact: true });
    await expect(types.locator("option")).toHaveText([
      "Notice d'utilisation", "Fiche technique", "Brochure commerciale", "Déclaration de conformité CE",
      "Guide d'installation", "Guide de démarrage rapide", "Certificat ou attestation",
    ]);
    for (const [titre, type] of [["Doc 1 (test)", "brochure"], ["Doc 2 (test)", "declaration_ce"]] as const) {
      await page.getByLabel("Ajouter un document").setInputFiles({ name: "doc.pdf", mimeType: "application/pdf", buffer: PDF });
      await page.getByLabel("Titre du document").fill(titre);
      await types.selectOption(type);
      await enregistrer(page);
      await expect(page.getByRole("button", { name: `Descendre « ${titre} »` })).toBeVisible({ timeout: 15_000 });
    }
    await verifierAccessibilite(page);

    // FR-019, FR-020 : la photo montée devient la photo principale, ordre enregistré.
    const textes = page.getByLabel(/^Texte de remplacement de la photo \d+$/);
    const nbPhotos = await textes.count();
    await expect(textes.nth(nbPhotos - 1)).toHaveValue("Photo B (test)");
    for (let i = nbPhotos - 1; i > 0; i--) await page.getByRole("button", { name: `Monter la photo ${i + 1}` }).click();
    await expect(textes.first()).toHaveValue("Photo B (test)");
    await page.getByRole("button", { name: "Monter « Doc 2 (test) »" }).click();
    await expect(page.getByRole("button", { name: "Monter « Doc 2 (test) »" })).toBeDisabled();
    await enregistrer(page);
    await expect(page.getByRole("button", { name: "Enregistrer le contenu" })).toBeEnabled();
    await page.reload();
    await expect(textes.first()).toHaveValue("Photo B (test)");
    await expect(page.getByText("Photo principale", { exact: true })).toBeVisible();

    await page.goto(FICHE);
    await expect(page.locator("main img").first()).toHaveAttribute("alt", "Photo B (test)");
    await page.getByRole("tab", { name: /Documents/ }).click().catch(() => {});
    const docs = page.locator("main").getByText(/Doc [12] \(test\)/);
    await expect(docs.first()).toHaveText(/Doc 2/);
    await expect(page.locator("main")).toContainText("Déclaration de conformité CE");
  } finally {
    await page.goto(ADMIN);
    for (const c of await page.getByRole("checkbox", { name: "Retirer" }).all()) await c.check();
    await enregistrer(page);
    await expect(page.getByRole("checkbox", { name: "Retirer" })).toHaveCount(0);
  }
});

test("F29 : photo rattachée à une valeur de caractéristique (« Afficher pour »)", async ({ page }) => {
  await connecterNavigateur(page.context(), COMPTES.admin);
  const ORBIT = "/admin/catalogue/EC-SUN-ORBIT-S";
  const [avant] = await requete<{ photos: unknown }>("site", `SELECT photos FROM contenu_produit WHERE "defaultCode" = 'EC-SUN-ORBIT-S'`, []);
  try {
    await page.goto(ORBIT);
    for (const [texte, valeur] of [["Brassard Orbit (photo commune, test)", ""], ["Brassard Orbit baïonnette (test)", "Raccord : Baïonnette"]] as const) {
      await page.getByLabel("Ajouter une photo").setInputFiles({ name: "photo.png", mimeType: "image/png", buffer: PNG });
      await page.getByLabel("Texte de remplacement de la nouvelle photo").fill(texte);
      if (valeur) await page.locator("#nouvellePhotoValeur").selectOption({ label: valeur });
      await enregistrer(page);
      await expect(page.getByRole("img", { name: texte })).toBeVisible({ timeout: 15_000 });
    }
    await page.reload();
    const derniere = page.locator('select[name="photoValeur"]').last();
    await expect(derniere.locator("option:checked")).toHaveText("Raccord : Baïonnette");

    // FR-029 : la photo de la valeur n'apparaît que pour cette valeur, en premier.
    await page.goto("/holter-tensionnel/suntech-brassard-mapa-orbit?config=EC-SUN-ORBIT-M");
    const galerie = page.locator("main img").first();
    await expect(page.locator("main").getByRole("img", { name: "Brassard Orbit baïonnette (test)" })).toHaveCount(0);
    await page.locator("main").getByLabel("Raccord").selectOption("Baïonnette");
    await expect(galerie).toHaveAttribute("alt", "Brassard Orbit baïonnette (test)");
    await page.locator("main").getByLabel("Raccord").selectOption("Luer");
    await expect(galerie).not.toHaveAttribute("alt", "Brassard Orbit baïonnette (test)");
  } finally {
    await requete("site", `UPDATE contenu_produit SET photos = $1 WHERE "defaultCode" = 'EC-SUN-ORBIT-S'`, [JSON.stringify(avant?.photos ?? [])]);
  }
});

test("retrait du catalogue : l'adresse indique que le produit n'est plus proposé", async ({ page }) => {
  await connecterNavigateur(page.context(), COMPTES.admin);
  try {
    await page.goto(ADMIN);
    await page.getByRole("button", { name: "Retirer du catalogue" }).click();
    await expect(page.getByRole("status").filter({ hasText: "retiré du catalogue" })).toBeVisible();
    await page.goto(FICHE);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("n’est plus proposé");
    await expect(page.getByRole("link", { name: /Voir les produits/ })).toHaveAttribute("href", "/holter-tensionnel");
  } finally {
    await page.goto(ADMIN);
    await page.getByRole("button", { name: "Publier" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Produit publié" })).toBeVisible();
  }
});

test("le support n'a pas accès au catalogue", async ({ page }) => {
  await connecterNavigateur(page.context(), COMPTES.support);
  await page.goto("/admin/catalogue");
  await expect(page).toHaveURL(/\/admin\?acces=refuse/);
});

