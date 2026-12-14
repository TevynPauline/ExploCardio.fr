# Research — F28

## R1 — Où ranger les réglages

- **Decision**: cinq paramètres booléens dans la table `parametre`, nouveau thème
  « Offres du site » du catalogue des paramètres (F13), modifiables par l'administrateur seul.
- **Rationale**: le mécanisme existe (types booléens, rôles, historique, journal,
  invalidation du cache des contenus) ; c'est la place des paramètres de fonctionnement du site
  (principe VI), comme « Offre de bienvenue active ».
- **Alternatives considered**: variables d'environnement Scalingo (redéploiement à chaque
  bascule, contraire à FR-002) ; réglage dans Odoo (ce n'est pas une règle commerciale chiffrée).

## R2 — Valeur par défaut selon le site

- **Decision**: tant qu'un réglage n'a jamais été enregistré, il vaut « actif » en mode
  `demo` et « inactif » en modes `recette` et `prod` (`modeSite()`).
- **Rationale**: la démonstration garde ses parcours sans réglage (SC-006) ; un site de
  production neuf démarre fermé sur ces offres sans manipulation (FR-003).
- **Alternatives considered**: remplir les paramètres au déploiement (oubli possible) ;
  défaut unique (casserait la démonstration ou ouvrirait la production).

## R3 — Garde côté serveur

- **Decision**: `exigerOffre(offre)` lève `OffreInactive` (erreur métier, message pour le
  médecin) aux points d'entrée : ajout au panier d'une formule `mise_a_disposition`,
  souscription d'un logiciel Cloud, demande de financement, usage de bons, création de la
  session de paiement (abonnement ou moyen SEPA), conversion « passer à l'achat » et
  prolongation de location. Les tâches planifiées de fidélité vérifient le réglage et ne font
  rien quand il est inactif.
- **Rationale**: un seul contrôle par point d'entrée, avant tout appel de connecteur (FR-008) ;
  les écrans peuvent mentir, pas le serveur.
- **Alternatives considered**: garde dans les connecteurs (mélange règle du site et service
  externe, contraire au principe III).

## R4 — Demande de devis réutilisée

- **Decision**: `SujetDevis` gagne `location`, `cloud`, `financement` ; l'objet enregistré
  devient « Devis location au mois », « Devis accès Cloud », « Devis financement » ; le champ
  « besoin » est prérempli avec l'offre et l'article (« Location au mois : Holter ECG DMS
  300-4L (réf. …) »), modifiable par le médecin.
- **Rationale**: la demande apparaît déjà au back-office (Demandes), est copiée en opportunité
  dans Odoo et prévient l'équipe (FR-006) ; aucune migration.
- **Alternatives considered**: nouveau modèle « demande d'offre » (doublon) ; réutiliser la
  demande de financement (champs propres au financement).

## R5 — Panier contenant une location devenue inactive

- **Decision**: à la lecture du panier, les lignes `mise_a_disposition` sont retirées quand la
  location est inactive, avec un message et un lien « Demander un devis » pour l'appareil.
- **Rationale**: FR-009 ; le panier reste payable pour le reste.

## R6 — SEPA

- **Decision**: quand `offres.sepa` est inactif, le choix « Prélèvement SEPA » disparaît de
  l'étape Paiement et la session de paiement ne demande que la carte ; une commande déjà
  marquée SEPA repasse à la carte.
- **Rationale**: FR-011 ; Stripe n'affiche que les moyens demandés par la session.

## R7 — Données structurées (F21)

- **Decision**: rien à faire dans F28. Aujourd'hui seule la page d'attente publie des données
  structurées (organisation). Le lot 1 de F21, qui ajoutera les données produit, devra lire
  `offres.location` pour ne pas déclarer d'offre mensuelle quand la location est inactive :
  note ajoutée à ses tâches au moment de l'implémenter. `src/lib/referencement/*` n'est pas
  modifié.

## R8 — Fidélité : périmètre

- **Decision**: le réglage couvre cagnotte, bons d'achat (affichage, usage au panier,
  gains à la commande), droits d'assistance (Mon compte › Assistance, achat d'assistance),
  promotions de fidélité sur les fiches, bandeau de fidélité, emails de gains, d'alerte de bons
  et de droits, et les rappels planifiés. Les codes promo et ventes flash (F06 promotions)
  ne sont pas concernés : ils dépendent d'Odoo et restent sans programme à l'ouverture.
