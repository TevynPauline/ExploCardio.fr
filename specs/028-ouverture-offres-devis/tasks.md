# Tasks: F28 — Offres activables à l'ouverture, « Demander un devis » à la place

**Input**: Design documents from `specs/028-ouverture-offres-devis/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/offres.md, quickstart.md

**Tests**: demandés (unitaires et bout en bout, principe X).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: parallélisable (fichiers différents, aucune dépendance en cours)
- **[Story]**: user story de spec.md (US1 à US4)

---

## Phase 1: Setup

- [X] T001 Relire les points d'entrée listés dans research.md R3 et R8 et noter, en tête de `src/domaine/offres.ts`, la liste des fichiers qui l'appellent (commentaire de module)

---

## Phase 2: Foundational (bloquant pour toutes les stories)

- [X] T002 Tests unitaires du module `offres` dans `tests/unit/offres/offres.test.ts` : défaut `true` en mode `demo`, `false` en `recette` et `prod` tant que rien n'est enregistré ; valeur enregistrée `"true"`/`"false"` prioritaire ; `exigerOffre` lève `OffreInactive` et journalise ; `besoinDevis` produit « Location au mois : <nom> (réf. <référence>) », « Accès Cloud : <nom> », « Financement : <nom> » ou « Financement de mon panier »
- [X] T003 Créer `src/domaine/offres.ts` selon `contracts/offres.md` : type `Offre`, `lireOffres()` (une requête sur les clés `offres.location`, `offres.cloud`, `offres.financement`, `offres.fidelite`, `offres.sepa`), défaut par `modeDuSite()` de `src/lib/config.ts`, `offreActive()`, `exigerOffre(offre, contexte)` (journal `offre.refusee`), classe `OffreInactive` (message « Cette offre se demande sur devis pour le moment. »), `besoinDevis()`
- [X] T004 Ajouter le thème `offres` (« Offres du site », description de data-model.md) et ses cinq paramètres booléens, modifiables par l'administrateur seul, dans `src/domaine/parametres/catalogue.ts` ; sans `defaut` statique (le défaut vient du mode du site) ; vérifier que la page Paramètres du back-office affiche l'état effectif

**Checkpoint**: réglages lisibles et modifiables, garde disponible.

---

## Phase 3: User Story 1 — Une offre non branchée se demande sur devis (Priority: P1) 🎯 MVP

**Goal**: location, Cloud et financement présentés, action remplacée par « Demander un devis » ; aucune création possible côté serveur.

**Independent Test**: offres désactivées, demander un devis depuis chaque offre, retrouver la demande au back-office ; appel direct refusé.

### Tests

- [X] T005 [P] [US1] Tests unitaires de la demande de devis aux nouveaux sujets dans `tests/unit/offres/devis.test.ts` : objets « Devis location au mois », « Devis accès Cloud », « Devis financement », besoin conservé, opportunité et notification comme le sujet `ecg`
- [X] T006 [P] [US1] Tests unitaires des gardes dans `tests/unit/offres/gardes.test.ts` : ajout au panier en formule `mise_a_disposition`, souscription d'un logiciel, demande de financement, prolongation et passage à l'achat d'une location refusés quand l'offre est inactive, sans appel de connecteur ; acceptés quand elle est active
- [X] T007 [P] [US1] Test unitaire du nettoyage du panier dans `tests/unit/offres/panier.test.ts` : lignes `mise_a_disposition` retirées et signalées quand la location est inactive, lignes d'achat conservées
- [X] T008 [P] [US1] Parcours de bout en bout `tests/e2e/f28/devis.spec.ts` : réglages désactivés au back-office ; fiche d'appareil au mois, Mise à disposition, Informatique médicale, Mon compte › Logiciels, Financement → « Demander un devis », envoi, demande visible dans Demandes avec son besoin ; réactivation → parcours d'origine

### Implementation

- [X] T009 [US1] Étendre `SujetDevis` à `location`, `cloud`, `financement` (objets de data-model.md) dans `src/domaine/catalogue/devis.ts`, et transmettre le sujet depuis le formulaire dans `src/actions/devis.ts` (valeurs admises seulement, sinon `ecg`)
- [X] T010 [US1] Créer `src/ui/offres/BoutonDemandeDevis.tsx` : bouton « Demander un devis » (nom accessible « Demander un devis pour <offre> : <article> »), qui déplie sur place `src/ui/catalogue/FormulaireDevis.tsx` avec sujet et besoin préremplis ; adapter `FormulaireDevis` pour recevoir `sujet` et `besoin` initial
- [X] T011 [US1] Gardes serveur : `exigerOffre("location")` dans `ajouterAuPanier` (formule `mise_a_disposition`, appareil) de `src/domaine/catalogue/panier.ts` — point de passage commun de l'ajout au panier et de la souscription Cloud — et dans `actionProlonger` de `src/actions/locations.ts` (« Passer à l'achat » reste permis : c'est un achat) ; `exigerOffre("cloud")` dans `actionSouscrireLogiciel` de `src/actions/logiciels.ts` ; `exigerOffre("financement")` dans `actionDemandeFinancement` de `src/actions/financement.ts` ; message `OffreInactive` renvoyé au médecin
- [X] T012 [US1] Garde à la création de la session de paiement dans `src/domaine/commande/paiement.ts` : une commande contenant une location ou un abonnement d'une offre inactive est refusée avant tout appel Stripe ou Odoo
- [X] T013 [US1] Panier : retirer les lignes `mise_a_disposition` quand la location est inactive, avec message et lien de devis (`src/domaine/commande/tunnel.ts`, affichage dans `app/(public)/panier/page.tsx` et `src/ui/commande/LignePanier.tsx`)
- [X] T014 [P] [US1] Fiche produit : dans `src/ui/catalogue/SelecteurFormule.tsx` et `src/ui/catalogue/AjoutPanier.tsx`, formule « Au mois » avec ses prix (s'ils sont connus) et `BoutonDemandeDevis` au lieu de l'ajout au panier quand la location est inactive ; mensualités de financement et lien de demande remplacés par `BoutonDemandeDevis` quand le financement est inactif
- [X] T015 [P] [US1] Page `app/(public)/mise-a-disposition/page.tsx` : actions de location et de dépannage express remplacées par `BoutonDemandeDevis` (sujet `location`) quand la location est inactive
- [X] T016 [P] [US1] Cloud : `app/(public)/informatique-medicale/page.tsx`, `src/ui/accueil/OffreDigitale.tsx`, `src/ui/catalogue/OngletsFiche.tsx` (fiches de logiciel) et `app/(public)/mon-compte/logiciels/page.tsx` : souscription remplacée par `BoutonDemandeDevis` (sujet `cloud`) quand le Cloud est inactif ; la page Informatique médicale fonctionne déjà par questionnaire, sans abonnement en ligne : inchangée
- [X] T017 [P] [US1] Financement : `app/(public)/financement/page.tsx`, `app/(public)/financement/demande/page.tsx` (redirection vers la page Financement), `src/ui/financement/FormulaireFinancement.tsx` et le panier : demande et mensualités remplacées par `BoutonDemandeDevis` (sujet `financement`) quand le financement est inactif
- [X] T018 [P] [US1] Mon compte : rubriques « Locations » et « Financements » de `src/ui/comptes/FilMonCompte.tsx` et `app/(public)/mon-compte/page.tsx` masquées quand l'offre est inactive et que le client n'a rien dans la rubrique
- [X] T019 [US1] Adresses du tunnel de location ou d'abonnement atteintes directement (`app/(public)/commande/*`) avec une offre inactive : renvoi vers la page de l'offre

**Checkpoint**: US1 testable seule : le site peut ouvrir sans location, Cloud ni financement.

---

## Phase 4: User Story 2 — Aucune trace de la fidélité (Priority: P2)

**Goal**: fidélité, bons et assistance absents des écrans, des emails et des calculs.

**Independent Test**: fidélité inactive, commande complète sans aucune mention.

- [X] T020 [P] [US2] Tests unitaires `tests/unit/offres/fidelite.test.ts` : usage des bons refusé, aucun gain enregistré à la commande, tâches `suivi-fidelite` et `rappels-fidelite` sans effet, emails de commande sans paragraphe de fidélité
- [X] T021 [P] [US2] Parcours de bout en bout `tests/e2e/f28/fidelite.spec.ts` : fidélité inactive, commande complète, aucune mention de bon, cagnotte ou assistance (pages, Mon compte, emails de démonstration)
- [X] T022 [US2] Garde et calculs : `exigerOffre("fidelite")` dans `actionUtiliserBons` et `actionAcheterAssistance` de `src/actions/panier.ts` ; aucun gain ni bon dans `src/domaine/commande/effets.ts`, `src/domaine/commande/devis.ts` et `src/domaine/commande/tunnel.ts` quand la fidélité est inactive
- [X] T023 [US2] Tâches planifiées `suivi-fidelite` et `rappels-fidelite` sans effet quand la fidélité est inactive (`src/file-attente/travailleurs.ts`)
- [X] T024 [P] [US2] Écrans : `src/ui/fidelite/BonsAchat.tsx`, `src/ui/fidelite/Gains.tsx`, `src/ui/fidelite/PromotionsFiche.tsx`, `src/ui/BandeauPromo.tsx`, `src/ui/catalogue/Fiche.tsx`, `app/(public)/panier/page.tsx`, `app/(public)/commande/confirmation/[ref]/page.tsx`, `app/(public)/mon-compte/page.tsx`, `app/(public)/mon-compte/donnees/page.tsx` : aucune mention quand la fidélité est inactive ; `app/(public)/mon-compte/bons-achat/page.tsx` et `app/(public)/mon-compte/assistance/page.tsx` renvoient à Mon compte
- [X] T025 [P] [US2] Emails : paragraphes de fidélité conditionnels dans `src/emails/modeles-emailing.tsx` et `src/emails/textes-par-defaut.ts` ; scénarios d'alerte de bons et de droits non envoyés (`src/emails/modeles-fidelite.tsx` appelés seulement si la fidélité est active)

**Checkpoint**: US2 testable seule.

---

## Phase 5: User Story 3 — Carte bancaire seule (Priority: P2)

**Goal**: aucun choix de prélèvement SEPA quand il est inactif.

**Independent Test**: SEPA inactif, étape Paiement avec la carte seule.

- [X] T026 [P] [US3] Tests unitaires `tests/unit/offres/sepa.test.ts` : session de paiement avec la carte seule, moyen SEPA d'une commande ramené à la carte
- [X] T027 [US3] `app/(public)/commande/paiement/page.tsx` : choix « Prélèvement SEPA » masqué quand le SEPA est inactif ; `src/domaine/commande/paiement.ts` et `src/actions/commande.ts` : moyen `sepa` refusé et ramené à `carte`

**Checkpoint**: US3 testable seule.

---

## Phase 6: User Story 4 — Réglages au back-office (Priority: P3)

**Goal**: l'équipe bascule chaque offre, effet en moins d'une minute, journalisé.

**Independent Test**: basculer chaque réglage, constater l'effet et le journal.

- [X] T028 [P] [US4] Parcours de bout en bout `tests/e2e/f28/reglages.spec.ts` : administrateur bascule chaque offre ; rôle non administrateur en lecture seule ; entrée au journal avec avant et après
- [X] T029 [US4] Invalidation des caches (catalogue, contenus) à l'enregistrement d'un paramètre `offres.*`, pour un effet immédiat (`src/domaine/parametres/index.ts`)

**Checkpoint**: toutes les stories fonctionnent.

---

## Phase 7: Polish & Cross-Cutting Concerns

- [X] T030 [P] Textes par défaut des panneaux de menu et de l'accueil qui promettent une commande en ligne (`src/domaine/navigation.ts`, `src/ui/accueil/*`) : formulation neutre (« Location au mois », « Sur devis » seulement là où aucun prix n'est connu, jamais « prix sur demande »)
- [X] T031 [P] Ajouter à la liste des tâches de F21 (`specs/021-referencement-naturel/tasks.md`) une note : les données produit ne déclarent pas d'offre mensuelle quand `offres.location` est inactif (research R7)
- [X] T032 Documenter les réglages dans `docs/deploiement-scalingo.md` (sites de recette et de production : offres inactives par défaut, comment les activer)
- [ ] T033 Lancer `npm run typecheck`, `npm run lint`, `npx vitest run tests/unit tests/contract` et les suites de bout en bout F05, F06, F12, F24, F27, F28 : la démonstration garde ses parcours (SC-006)
- [ ] T034 [Phase 3] Dérouler `quickstart.md` sur le site de recette

---

## Dependencies & Execution Order

- Phase 2 (T002 à T004) bloque tout le reste.
- US1 (P1) d'abord : c'est le minimum pour ouvrir le 4 janvier.
- US2 et US3 indépendantes de US1, après la Phase 2 ; US3 très courte.
- US4 après la Phase 2 ; T029 utile dès les premiers essais manuels.
- Polish après les stories.

### Parallel Opportunities

- T005 à T008 en parallèle (fichiers de test distincts).
- T014 à T018 en parallèle après T010 (composants et pages distincts).
- T020, T021, T024, T025 en parallèle ; T026 en parallèle de US2.

## Implementation Strategy

1. Phase 2, puis US1 complète : le site peut ouvrir avec achat par carte et devis.
2. US3 (une heure), puis US2.
3. US4 et le polish ; recette sur le site de recette (T034) pendant la recette Stripe du 17 au
   21 décembre.

## Notes de réalisation (2026-12-11)

- T019 : couvert par la garde de la session de paiement (T012) et le nettoyage du panier (T013) : une adresse du tunnel atteinte directement ne peut rien créer.
- T024 : `PromotionsFiche` et `BandeauPromo` ne sont pas touchés : ce sont les promotions et le bandeau éditable (F06, F01), pas la fidélité.
- T030 : textes du menu et de l'accueil relus, aucun ne promet de commande en ligne pour la location, le Cloud ou le financement : inchangés.
