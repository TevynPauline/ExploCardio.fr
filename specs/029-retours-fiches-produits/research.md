# Research — F29

## R1. Tranches de prix dégressifs

- **Decision**: fonction pure qui transforme `prixHt` + `paliers` en tranches « 1 à 4 », « 5 et plus »,
  triées par seuil ; la tranche active est celle de la quantité saisie.
- **Rationale**: affichage testable unitairement ; même source que `prixPourQuantite`.
- **Alternatives considered**: liste texte actuelle (jugée illisible par Pauline).

## R2. « au lieu de » dans le total

- **Decision**: affiché seulement si un palier s'applique ; montant = prix de base × quantité, en TTC.
- **Rationale**: montre l'économie sans ligne supplémentaire.

## R3. Place de la référence (FR-009)

- **Decision**: la référence reste dans le cadre de prix, juste sous le prix, car elle change avec la
  variante choisie (choix fait côté navigateur) ; le titre et la marque sont rendus côté serveur.
- **Rationale**: la remonter près de la marque obligerait à partager l'état de la variante entre la
  colonne d'informations et l'en-tête, pour un gain visuel faible. Le cadre est resserré autrement.
- **Alternatives considered**: référence sous la marque (complexité d'état, risque d'afficher une
  référence périmée).

## R4. Titre des produits liés sur les consommables

- **Decision**: « Pour compléter votre équipement » partout ; la phrase « Accessoires et
  consommables compatibles, sélectionnés par notre équipe. » seulement sur les fiches d'équipement.
- **Rationale**: sur un consommable, les produits liés peuvent être des appareils ; la phrase
  serait inexacte.

## R5. Taille du titre de fiche

- **Decision**: classe `text-h2` (token `--ec-fs-h2`, 28 à 36 px selon l'écran), poids Light, pour le `h1`
  des fiches ; aucun token ajouté.
- **Rationale**: principe VII, pas de valeur en dur ; la taille visée (~36 px) existe déjà.

## R6. Redirections ECG de repos (lot B)

- **Decision**: redirections permanentes déclarées dans la configuration Next (`redirects`), avec
  la capture du slug et des paramètres.
- **Alternatives considered**: page `permanentRedirect` dans l'ancienne route (garde du code mort).

## R7. Ordre des photos et documents (lot C)

- **Decision**: l'ordre du tableau JSON est le rang ; pas de champ `rang`, pas de migration.

## R8. Variantes par caractéristique (lot D)

- **Decision**: `select` natifs, un par caractéristique ; valeurs incompatibles `disabled` avec le
  suffixe « (non disponible dans cette combinaison) ».
- **Rationale**: accessibles sans travail supplémentaire, lisibles sur mobile.

## R9. Kits (lot E)

- **Decision**: lire `mrp.bom` de type `phantom` et `mrp.bom.line` (produit, quantité) dans
  l'instantané Odoo ; stock libre et délai des composants déjà lus.
- **Rationale**: Odoo calcule déjà le stock d'un kit à partir des composants, mais pas son délai.
