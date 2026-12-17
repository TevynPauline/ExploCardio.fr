# Implementation Plan: F29 — Retours sur les fiches produits et le back-office

**Branch**: `main` (petits lots commités l'un après l'autre) | **Date**: 2026-12-17 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/029-retours-fiches-produits/spec.md`

## Summary

Neuf ajustements validés par Pauline, livrés en cinq lots indépendants. Le lot A ne touche que
l'affichage de la fiche produit (composants client et serveur du catalogue). Le lot B déplace
la rubrique ECG de repos et refait le fil d'Ariane à partir des catégories Odoo déjà lues.
Le lot C ajoute un rang réglable aux photos et documents (JSON existants, sans migration) et
élargit la liste des types. Le lot D remplace les pilules de variantes par des menus par
caractéristique et rattache des photos à une valeur. Le lot E lit les nomenclatures « kit »
d'Odoo, en lecture seule, pour calculer la disponibilité des kits.

## Technical Context

**Language/Version**: TypeScript 5, Node 24

**Primary Dependencies**: Next.js 16 (App Router), React, Tailwind (tokens ExploCardio), Prisma 7

**Storage**: base du site (PostgreSQL, Prisma) pour les contenus de fiche ; Odoo (lecture) via le connecteur

**Testing**: Vitest (unitaires, contrats des connecteurs), Playwright + axe (e2e, accessibilité)

**Target Platform**: site web, Scalingo (osc-fr1)

**Project Type**: application web Next.js monorépertoire (`app/`, `src/`)

**Performance Goals**: mise à jour du total et de la variante sans rechargement, < 250 ms (SC-005 de F16 conservé)

**Constraints**: aucune écriture dans Odoo ; mêmes données et erreurs en démonstration et en réel ;
WCAG 2.2 AA ; pas de valeur de couleur ou de police en dur (tokens)

**Scale/Scope**: ~35 modèles réels, ~60 variantes ; 6 composants de fiche, 1 formulaire de back-office

## Constitution Check

| Principe | Vérification | Statut |
|---|---|---|
| II. Simplicité et transparence (TTC d'abord) | Les prix restent affichés par le composant `Prix` (TTC principal, HT dessous) ; le total et les paliers aussi | OK |
| III. Connecteurs | Lot E : lecture des nomenclatures ajoutée au connecteur Odoo, avec son équivalent démo et un test de contrat commun | OK |
| III. Aucune donnée fictive vers Odoo | Lecture seule | OK |
| VI. Règles au bon endroit | Délais et stocks viennent d'Odoo ; le site n'applique que la règle d'affichage | OK |
| VII. Identité visuelle | Sélecteurs de variantes en menus déroulants : **contraire au texte actuel** (« onglets ou pilules ») → amendement 2.5.0 au lot D (FR-036), avant le code du lot D | À amender |
| VIII. Accessibilité | `select` natifs étiquetés, options désactivées annoncées, tableau des paliers avec `th`, boutons ↑/↓ nommés, `aria-live` du total conservé ; contrôle axe sur les e2e touchés | OK |
| IX. Ton | Libellés validés par Pauline | OK |
| X. Petits incréments | 5 lots, chacun testé et commité seul | OK |

Pas d'écart non justifié. Re-vérifié après conception : inchangé.

## Project Structure

### Documentation (this feature)

```text
specs/029-retours-fiches-produits/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── checklists/requirements.md
└── tasks.md            # /speckit-tasks
```

### Source Code (repository root) — fichiers touchés

```text
src/ui/catalogue/
├── ChoixConditionnement.tsx   # A : total, tableau des paliers ; D : menus de variantes
├── SelecteurFormule.tsx       # A : titre « Acheter » ; D : menus de configuration
├── Disponibilite.tsx          # A : « Expédié sous N jours »
├── AjoutPanier.tsx            # A : message de délai aligné
├── Fiche.tsx                  # A : titre, colonne photo collante, produits liés ; B : fil d'Ariane
├── Galerie.tsx                # D : photos selon la valeur choisie
├── PageCategorie.tsx          # B : fil d'Ariane
├── TableauPaliers.tsx         # A : nouveau
└── MenusVariantes.tsx         # D : nouveau
src/ui/commande/LignePanier.tsx          # A : message de délai aligné
src/domaine/catalogue/prix.ts            # A : tranches de paliers (fonction pure)
src/domaine/catalogue/variantes.ts       # D : nouveau, combinaisons (fonction pure)
src/domaine/catalogue/fiches.ts          # B : chaîne de catégories ; D : attributs ; C : ordre
src/domaine/familles.ts, pages.ts, liens.ts, navigation.ts   # B : /ecg-de-repos
app/(public)/ecg-de-repos/               # B : rubrique déplacée
proxy.ts ou next.config.ts               # B : redirections permanentes
app/(back-office)/admin/catalogue/[reference]/   # C, D : ↑/↓, types, « Afficher pour »
src/domaine/catalogue/documents.ts       # C : nouveau, liste unique des types
src/connecteurs/odoo/{interfaces,demo,real}/     # E : nomenclatures de kits
tests/unit, tests/contract, tests/e2e/f03, f22  # mis à jour et complétés
.specify/memory/constitution.md          # D : amendement principe VII
```

**Structure Decision**: structure existante conservée ; deux composants et deux modules de
domaine purs ajoutés, testés unitairement.

## Lot A — détail

1. **Disponibilité** (`Disponibilite.libelleDispo`) : `delai` → « Expédié sous N jours ».
   Messages d'ajout au panier et ligne de panier : « Expédié sous N jours. » au lieu de
   « Délai : N jours. ». Suppression de la ligne « Commandable : … » dans `ChoixConditionnement`.
2. **Paliers** : fonction pure `tranchesPaliers(variante)` dans `prix.ts` → `[{ de, a|null, prixHt }]`
   (prix de base de 1 à premier seuil − 1, puis chaque palier). Composant `TableauPaliers`
   (`table` avec `caption` masquée, `th scope`), ligne active marquée (`aria-current`, fond pâle).
   Remplace la liste « Prix dégressifs » et la ligne « Soit … l'unité » reste pour les lots.
3. **Total** (`ChoixConditionnement`) : zone `aria-live` conservée (`data-testid="total-consommable"`) ;
   vide à quantité 1 ; à partir de 2 : « Total pour N » + `Prix` ; si palier appliqué :
   « au lieu de » + TTC sans palier.
4. **Formule unique** (`SelecteurFormule`) : le `<p>` titre n'est rendu que si la formule
   unique n'est pas `achat`.
5. **Mise en page** (`Fiche`) : `h1` en `text-h2` (token `--ec-fs-h2`, 36 px au plus), Light ; colonne galerie `lg:sticky lg:top-24 lg:self-start` ; espacement
   du cadre `gap-3` → `gap-2` et regroupement prix + référence.
   **Référence** : elle dépend de la variante choisie (composant client) ; elle reste dans le cadre,
   juste sous le prix, en petit (voir research R3).
6. **Produits liés** : titre « Pour compléter votre équipement » + phrase, sur les fiches
   d'équipement ; même titre sans la phrase sur les fiches de consommables (R4).
7. **Tests** : unitaires `tranchesPaliers` ; e2e f03 consommables, disponibilité, onglets et f22
   catalogue mis à jour ; contrôle axe des fiches.

## Lots B à E — décisions

- **B** : déplacer `app/(public)/holter-ecg/ecg-de-repos` vers `app/(public)/ecg-de-repos` ;
  `familles.ts` change le chemin, ce qui met à jour le plan du site sans toucher
  `src/lib/referencement`. Redirections 308 des anciennes adresses (avec paramètres) dans la
  configuration Next. Fil d'Ariane : fonction pure `etapesFil(rubrique, cheminCategories, produit?)`
  qui reprend les liens du méga-menu (`navigation.ts`) et fusionne les libellés consécutifs égaux.
- **C** : `images` et `documents` sont des tableaux JSON ordonnés → l'ordre du tableau est le rang ;
  le formulaire ajoute ↑/↓ (boutons `type="button"`, focus conservé). Types : constante unique
  `TYPES_DOCUMENT` (clé → libellé) ; `notice` et `fiche_technique` gardent leur clé.
- **D** : `variantes.ts` calcule, à partir de `attributs` (déjà lus dans Odoo), la liste ordonnée
  des caractéristiques, les valeurs et leur compatibilité. `MenusVariantes` (`select` natifs)
  remplace les pilules de `ChoixConditionnement` et de « Configuration ». Image : champ
  facultatif `valeur: { attribut, valeur }` dans chaque entrée JSON. Amendement de la
  constitution 2.4.0 → 2.5.0 avant le code.
- **E** : connecteur Odoo « catalogue » : lecture de `mrp.bom` (type `phantom`) et de ses lignes
  dans l'instantané ; calcul de `achat` des kits à partir des composants (règle FR-032) ;
  `reserver` applique la même règle. Démo : deux ou trois kits fictifs. Test de contrat commun.

## Complexity Tracking

Aucune complexité non justifiée.
