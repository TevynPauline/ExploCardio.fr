# Tasks: F29 — Retours sur les fiches produits et le back-office

**Input**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md)

**Tests**: demandés par la constitution (X) : unitaires pour les fonctions pures, e2e mis à jour.

## Phase 1: Setup

- [X] T001 Vérifier que la base de démonstration locale contient un consommable à paliers (`/holter-ecg/electrodes-holter`) et un appareil à formule unique, pour les captures avant/après (quickstart.md)

## Phase 2: Foundational

Aucune tâche commune bloquante : chaque lot est indépendant.

## Phase 3: User Story 1 — Fiche claire (P1, lot A) 🎯 MVP

**Goal**: FR-001 à FR-011. **Independent Test**: quickstart.md, lot A.

- [X] T002 [P] [US1] Ajouter `tranchesPaliers(variante)` → `[{ de, a, prixHt }]` triées dans src/domaine/catalogue/prix.ts
- [X] T003 [P] [US1] Tests unitaires de `tranchesPaliers` (sans palier, paliers désordonnés, lot) dans tests/unit/catalogue/prix.test.ts
- [X] T004 [P] [US1] Créer le tableau des paliers (caption masquée, en-têtes, ligne active `aria-current`, TTC + HT discret, « le lot » / « l'unité ») dans src/ui/catalogue/TableauPaliers.tsx
- [X] T005 [US1] Dans src/ui/catalogue/ChoixConditionnement.tsx : supprimer « Prix appliqué » et « Commandable : … » ; remplacer la liste des paliers par `TableauPaliers` ; total seulement à partir de 2 (« Total pour N », `Prix`, « au lieu de » si palier), zone `aria-live` et `data-testid="total-consommable"` conservés ; espacements resserrés
- [X] T006 [P] [US1] « Délai N jours » → « Expédié sous N jours » dans src/ui/catalogue/Disponibilite.tsx ; « Délai : N jours. » → « Expédié sous N jours. » dans src/ui/catalogue/AjoutPanier.tsx et src/ui/commande/LignePanier.tsx
- [X] T007 [P] [US1] Ne plus rendre le titre de formule unique quand c'est `achat` dans src/ui/catalogue/SelecteurFormule.tsx
- [X] T008 [US1] Dans src/ui/catalogue/Fiche.tsx : `h1` en `text-h2 font-light` ; colonne galerie collante sur grand écran ; titre des produits liés « Pour compléter votre équipement » + phrase sur les équipements (R4)
- [X] T009 [US1] Mettre à jour tests/e2e/f03/consommables.spec.ts, tests/e2e/f03/disponibilite.spec.ts, tests/e2e/f03/onglets.spec.ts, tests/e2e/f22/catalogue.spec.ts ; ajouter : pas de total à quantité 1, pas de titre « Acheter » sur formule unique
- [X] T010 [US1] Lint, types, unitaires, e2e f03 puis f22 (une suite à la fois) ; captures avant/après ordinateur et mobile pour Pauline

**Checkpoint**: lot A livrable seul (commit après accord de Pauline).

## Phase 4: User Story 2 — Fil d'Ariane et ECG de repos (P1, lot B)

**Goal**: le fil d'Ariane suit les niveaux du méga-menu ; l'ECG de repos devient une rubrique à `/ecg-de-repos`.

**Independent Test**: `/holter-ecg/ecg-de-repos[/slug]` redirige (301/308) vers `/ecg-de-repos[/slug]` ; une fiche montre Accueil › rubrique › catégorie › sous-catégorie › produit, sans doublon.

- [X] T011 [US2] Fonction pure `etapesCatalogue` (rubrique, branche de la catégorie d'Odoo, produit ; fusion des doublons consécutifs) dans src/domaine/catalogue/fil-ariane.ts
- [X] T012 [P] [US2] Tests unitaires de `etapesCatalogue` dans tests/unit/f29/fil-ariane.test.ts
- [X] T013 [US2] Fil d'Ariane des fiches (src/ui/catalogue/Fiche.tsx, `categorieDetail` ajouté à la fiche dans src/domaine/catalogue/fiches.ts) et des pages de rubrique (src/ui/catalogue/PageCategorie.tsx)
- [X] T014 [US2] Rubrique ECG de repos déplacée : app/(public)/ecg-de-repos/, chemins dans src/domaine/familles.ts, src/domaine/pages.ts, src/domaine/liens.ts, app/(public)/holter-ecg/page.tsx, app/(public)/catalogue/page.tsx
- [X] T015 [US2] Redirections permanentes des anciennes adresses dans next.config.ts
- [X] T016 [US2] Tests e2e : adresses mises à jour (f01, f03, accessibilité, no-egress) et nouveau test F29 dans tests/e2e/f16/navigation.spec.ts

## Phase 5: User Story 3 — Ordre et types au back-office (P2, lot C)

**Goal**: types de documents élargis (liste unique) et ordre des photos et des documents réglable au back-office.

**Independent Test**: au back-office, ajouter deux photos, monter la seconde, enregistrer : elle devient « Photo principale » et la première image de la fiche ; un document « Déclaration de conformité CE » s'affiche avec ce libellé sur la fiche.

- [X] T017 [US3] Liste unique `TYPES_DOCUMENT` (clés `notice` et `fiche_technique` conservées), `libelleTypeDocument`, `reordonner` dans src/domaine/catalogue/documents.ts
- [X] T018 [US3] Type `DocumentProduit` élargi (src/domaine/catalogue/publication.ts, src/domaine/aide/lecture.ts) ; libellés lus depuis la liste (src/ui/catalogue/OngletsFiche.tsx, app/(public)/aide/page.tsx)
- [X] T019 [US3] Ordre enregistré : `ordrePhotos`, `ordreDocuments` dans src/domaine/catalogue/administration.ts et app/(back-office)/admin/catalogue/actions.ts
- [X] T020 [US3] Boutons ↑/↓, mention « Photo principale », menu des types dans app/(back-office)/admin/catalogue/[reference]/FormulaireContenu.tsx
- [X] T021 [US3] Test e2e F29 (ordre, types, fiche) dans tests/e2e/f03/back-office-catalogue.spec.ts ; libellé « Notice d'utilisation » dans tests/e2e/f03/onglets.spec.ts

## Phase 6: User Story 4 — Variantes en menus, photo par valeur (P2, lot D)

**Goal**: variantes en menus déroulants (un par caractéristique d'Odoo), combinaisons impossibles grisées ; photo rattachée à une valeur.

**Independent Test**: sur le brassard Orbit de démonstration, « Baïonnette » est grisé en 18-26 cm ; en 26-34 cm + Baïonnette, référence, prix, adresse et photo suivent.

- [X] T022 [US4] Constitution 2.5.0, principe VII (commit séparé d39459d) — FR-036
- [X] T023 [US4] Logique des menus et des photos par valeur (`menusVariantes`, `varianteApresChoix`, `photosPourChoix`) dans src/domaine/catalogue/variantes.ts, tests dans tests/unit/f29/variantes.test.ts
- [X] T024 [US4] Composant src/ui/catalogue/MenusVariantes.tsx (select natifs) branché dans ChoixConditionnement.tsx (« Conditionnement » sans caractéristique) et SelecteurFormule.tsx (« Configuration ») ; `attributs` ajouté à `VarianteFiche` (src/domaine/catalogue/fiches.ts)
- [X] T025 [US4] Galerie liée à la variante affichée (src/ui/catalogue/varianteAffichee.ts, Galerie.tsx, Fiche.tsx)
- [X] T026 [US4] « Afficher pour » au back-office : champ `valeur` des photos (publication.ts, administration.ts, actions.ts, FormulaireContenu.tsx, page.tsx)
- [X] T027 [US4] Démonstration : caractéristiques Taille et Raccord du brassard Orbit, deux variantes baïonnette (prisma/demo/seed/catalogue.ts)
- [X] T028 [US4] Tests e2e : menus (f03/consommables, f03/fiche-equipement, f03/disponibilite, f22/catalogue), photo par valeur (f03/back-office-catalogue)

## Phase 7: User Story 5 — Disponibilité des kits (P3, lot E)

**Goal**: un kit (nomenclature « kit » d'Odoo) affiche une disponibilité calculée depuis ses composants, sans rien écrire dans Odoo.

**Independent Test**: tests du mode réel avec un faux Odoo : tous composants en stock → disponible ; composant manquant avec délai → « Expédié sous N jours » (N le plus long) ; sans délai → indisponible et refusé avant paiement.

- [X] T029 [US5] Règle commune `disponibiliteKit`, `kitsEnStock`, `delaiReassortKit` dans src/connecteurs/odoo/kits.ts, tests dans tests/unit/f29/kits.test.ts
- [X] T030 [US5] Lecture seule de `mrp.bom` (phantom), `mrp.bom.line`, stock et fournisseurs des composants non publiés ; calcul de la disponibilité des variantes kit dans src/connecteurs/odoo/real/instantane.ts
- [X] T031 [US5] Vérification avant paiement par composant et quantité (src/connecteurs/odoo/real/stock.ts) — FR-033
- [X] T032 [US5] Démonstration : un pack ne compte plus son propre stock, seulement ses composants (src/connecteurs/odoo/demo/disponibilite.ts) — FR-034
- [X] T033 [US5] Tests du mode réel avec faux Odoo dans tests/unit/odoo-reel/kits.test.ts

## Dependencies & Execution Order

- Lots A, B, C, E indépendants ; D après l'amendement de la constitution, et après A (même composant).
- Dans le lot A : T002–T004, T006, T007 en parallèle ; T005 après T002 et T004 ; T008 seul ; T009–T010 à la fin.

## Implementation Strategy

Lot A d'abord (MVP visible par tous les médecins), validation de Pauline, commit, puis B, C, D, E.
