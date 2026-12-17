# Quickstart — vérifier F29

Prérequis : site en mode démonstration en local (`npm run dev`), base de démonstration chargée.

## Lot A

1. `/holter-ecg/electrodes-holter` : à quantité 1, pas de total ni de « Prix appliqué » ; tableau
   des paliers ; quantité 4 → « Total pour 4 » ; quantité 10 → tranche « 10 et plus » mise en avant
   et « au lieu de ».
2. Fiche d'un article sans stock avec délai : une seule ligne « Expédié sous N jours ».
3. Fiche d'un appareil vendu seulement à l'achat : pas de titre « Acheter ».
4. `/holter-ecg/dms-300-3a` : pilules « Votre formule » inchangées.
5. Bas de fiche : « Pour compléter votre équipement ».
6. Grand écran : titre sur deux lignes au plus ; photo qui reste visible au défilement.

Tests : `npx vitest run tests/unit/catalogue` puis
`npx playwright test tests/e2e/f03 tests/e2e/f22` (une suite e2e à la fois).

## Lot B

`/holter-ecg/ecg-de-repos` → redirigé vers `/ecg-de-repos` ; fil d'Ariane d'une fiche = chemin du menu.

## Lot C

Back-office › Catalogue › une fiche : ↑/↓ sur photos et documents, nouveaux types.

## Lot D

Fiche du brassard (variantes Taille × Raccord) : deux menus, combinaison absente grisée.

## Lot E

Kit fictif de démonstration dans chacun des trois cas de FR-032.
