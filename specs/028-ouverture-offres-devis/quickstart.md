# Quickstart — vérifier F28

## Phase 1 (démonstration, sur votre poste)

```bash
npx vitest run tests/unit/offres
```

Attendu : défauts selon le mode du site, garde qui refuse chaque point d'entrée, besoin
prérempli, panier nettoyé.

```bash
npx playwright test tests/e2e/f28
```

Attendu, offres désactivées au back-office (Paramètres › Offres du site) :

1. Fiche d'un appareil proposé au mois : achat possible, « Au mois » avec « Demander un
   devis » ; envoi → demande visible dans Demandes avec « Location au mois : … ».
2. Informatique médicale et Mon compte › Logiciels : « Demander un devis », aucune
   souscription.
3. Financement : « Demander un devis », aucune mensualité.
4. Commande complète d'un produit : aucune mention de fidélité ; paiement par carte seule.
5. Appel direct de l'ajout au panier en formule « au mois » : refusé, panier inchangé.
6. Réactivation : chaque parcours revient comme avant.

Les suites de bout en bout existantes passent sans changement (démonstration tout actif).

## Phase 3 (site de recette)

Sans aucun réglage enregistré, les cinq offres sont inactives : vérifier les points 1 à 5 sur
les produits réels, puis activer et désactiver une offre et constater l'effet en moins d'une
minute.
