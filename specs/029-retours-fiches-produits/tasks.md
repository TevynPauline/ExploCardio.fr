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

Réservé : à détailler avant le lot (FR-018 à FR-022).

## Phase 6: User Story 4 — Variantes en menus, photo par valeur (P2, lot D)

Réservé : à détailler avant le lot (FR-023 à FR-030, FR-036 amendement de la constitution d'abord).

## Phase 7: User Story 5 — Disponibilité des kits (P3, lot E)

Réservé : à détailler avant le lot (FR-031 à FR-034).

## Dependencies & Execution Order

- Lots A, B, C, E indépendants ; D après l'amendement de la constitution, et après A (même composant).
- Dans le lot A : T002–T004, T006, T007 en parallèle ; T005 après T002 et T004 ; T008 seul ; T009–T010 à la fin.

## Implementation Strategy

Lot A d'abord (MVP visible par tous les médecins), validation de Pauline, commit, puis B, C, D, E.
