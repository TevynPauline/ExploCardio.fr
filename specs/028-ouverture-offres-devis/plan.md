# Implementation Plan: F28 — Offres activables à l'ouverture, « Demander un devis » à la place

**Branch**: `028-ouverture-offres-devis` | **Date**: 2026-12-11 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/028-ouverture-offres-devis/spec.md`

## Summary

Cinq paramètres de fonctionnement du site, nouveau thème « Offres du site » des Paramètres
du back-office : `offres.location`, `offres.cloud`, `offres.financement`, `offres.fidelite`,
`offres.sepa`. Leur valeur par défaut dépend du mode du site : actifs en démonstration,
inactifs en recette et en production. Un module unique (`src/domaine/offres.ts`) les lit et
fournit deux usages :

- **à l'affichage** : les composants et pages remplacent l'action par « Demander un devis »
  (location, Cloud, financement) ou masquent la fidélité et le SEPA ;
- **côté serveur** : une garde `exigerOffre()` placée aux points d'entrée (actions et
  domaine) refuse toute création de location, d'abonnement, de demande de financement, d'usage
  de bon ou de paiement SEPA d'une offre inactive, et les tâches planifiées de fidélité ne
  tournent pas.

« Demander un devis » réutilise la demande de devis existante (F03 / F13) : trois nouveaux
sujets (`location`, `cloud`, `financement`) et un texte « besoin » prérempli avec l'offre et
l'article. Aucune migration de base : la demande garde son `objet`, le besoin porte
l'article.

## Technical Context

**Language/Version**: TypeScript 5, Node.js 24

**Primary Dependencies**: Next.js 16 (App Router, actions serveur), Prisma 7 (base du site),
React 19 ; connecteurs Odoo / Stripe existants, inchangés

**Storage**: table `parametre` de la base du site (existante) ; `demande_devis` (existante)

**Testing**: Vitest (unitaires et contrats), Playwright (bout en bout, démonstration)

**Target Platform**: Scalingo (sites de démonstration, de recette et de production)

**Project Type**: application web Next.js (monorepo unique)

**Performance Goals**: un changement de réglage visible en moins d'une minute (SC-005) ;
lecture des cinq réglages en une requête par rendu

**Constraints**: aucune modification de `src/lib/referencement/*` ; la démonstration garde
tous ses parcours (SC-006) ; aucun prix masqué (principe II)

**Scale/Scope**: environ 25 fichiers d'affichage touchés (fidélité surtout), 8 points
d'entrée serveur gardés

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principe | Vérification | État |
|---|---|---|
| I. Spécialisation | Aucune fonction généraliste ajoutée | OK |
| II. Simplicité et transparence | Les prix restent affichés quand Odoo les fournit ; jamais « prix sur demande » ; la demande de devis tient en deux actions | OK |
| III. Connecteurs | Aucun appel direct à un service ; la garde coupe en amont des connecteurs ; même comportement en démonstration (réglages actifs par défaut) | OK |
| IV. Aucune donnée patient | Le formulaire de devis ne demande aucune donnée de santé | OK |
| V. Sécurité | Modification réservée à l'administrateur, journalisée ; garde serveur contre les appels directs | OK |
| VI. Règles paramétrables | Activation d'une offre = paramètre de fonctionnement du site, sans montant, comme l'offre de bienvenue | OK |
| VII. Identité visuelle | Bouton d'action unique (`--ec-deep-strong`), composants existants | OK |
| VIII. Accessibilité | Bouton et formulaire existants, nom accessible explicite (« Demander un devis pour … ») | OK |
| X. Petits incréments | Quatre user stories livrables séparément, tests de chacune | OK |

Aucune violation : pas de suivi de complexité.

## Project Structure

### Documentation (this feature)

```text
specs/028-ouverture-offres-devis/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── offres.md
└── tasks.md            (créé par /speckit-tasks)
```

### Source Code (repository root)

```text
src/domaine/offres.ts                 # lecture des réglages, garde, sujets de devis (nouveau)
src/domaine/parametres/catalogue.ts   # thème « Offres du site » et ses 5 paramètres
src/domaine/catalogue/devis.ts        # sujets location / cloud / financement
src/actions/devis.ts                  # sujet et article transmis par le formulaire
src/ui/offres/BoutonDevis.tsx         # « Demander un devis » + formulaire prérempli (nouveau)
src/ui/catalogue/*                    # fiche, sélecteur de formule, ajout au panier
src/ui/fidelite/*, src/ui/BandeauPromo.tsx
src/actions/{panier,logiciels,financement,locations,commande}.ts   # gardes
src/domaine/commande/{tunnel,paiement,effets,devis}.ts             # SEPA, bons, panier
src/file-attente/travailleurs.ts      # tâches de fidélité suspendues
src/emails/*                          # mentions de fidélité conditionnelles
app/(public)/{mise-a-disposition,financement,informatique-medicale,panier,commande/*,mon-compte/*}
tests/unit/offres/*.test.ts           # nouveau
tests/e2e/f28/*.spec.ts               # nouveau
```

**Structure Decision**: application Next.js unique existante ; un module de domaine
`offres` central, appelé par l'affichage et par les points d'entrée serveur.

## Complexity Tracking

Aucune violation de la constitution à justifier.
