# Feature Specification: F28 — Offres activables à l'ouverture, « Demander un devis » à la place

**Feature Branch**: `028-ouverture-offres-devis`

**Created**: 2026-12-11

**Status**: Draft

**Input**: Décisions de Pauline et Régis du 2026-12-11. Le site public ouvre le lundi
4 janvier 2027 avec l'achat en ligne par carte des produits ; un salon professionnel a lieu
le 13 janvier. Plusieurs offres ne sont pas branchées à temps : elles restent présentées,
mais l'achat ou l'abonnement est remplacé par une demande de devis. La fidélité et le
prélèvement SEPA sont masqués. Chaque offre se réactive depuis le back-office, sans fermer
le site.

## Contexte

Le site sait aujourd'hui tout faire en démonstration : achat, location au mois (F05),
accès aux logiciels Cloud (F12), demande de financement (F04), fidélité, bons d'achat et
droits d'assistance (F06), paiement par carte ou par prélèvement SEPA (F24). En réel, seul
l'achat de produits par carte est branché de bout en bout.

| Offre | État à l'ouverture | Ce que voit le médecin |
|---|---|---|
| Achat de produits | Branché (Odoo, Stripe carte) | Inchangé : panier, paiement par carte |
| Location / mise à disposition au mois | Non branchée (abonnements Odoo, lot 4 de F14) | Offre et prix présentés ; bouton « Demander un devis » |
| Accès aux logiciels Cloud HDS | Non branché (abonnement logiciel, droits PCA) | Offre et prix présentés ; bouton « Demander un devis » |
| Financement longue durée | Partenaire financier non confirmé | Offre présentée ; bouton « Demander un devis » |
| Fidélité, bons d'achat, droits d'assistance | Non branchés (programmes Odoo) | Aucune mention |
| Prélèvement SEPA | Refusé par Régis (2026-11-16) | Carte bancaire seule |

Le virement reste possible hors du site (RIB communiqué) : il est traité à part.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Une offre non branchée se demande sur devis (Priority: P1)

Un cardiologue consulte la page « Mise à disposition au mois », une fiche d'appareil proposé
au mois, la page « Informatique médicale » ou la page « Financement ». Il voit l'offre, ses
conditions et ses prix quand Odoo les fournit. À la place du bouton de commande ou
d'abonnement, il trouve « Demander un devis ». Le formulaire s'ouvre avec le sujet déjà
rempli (par exemple « Location au mois : Holter ECG DMS 300-4L »). Il l'envoie ; l'équipe
reçoit la demande au back-office et par email.

**Why this priority**: sans cela, le site ouvrirait avec des boutons qui mènent à un
paiement ou à un abonnement impossible à honorer, ou bien sans ces offres, qui sont au cœur
de la présentation au salon.

**Independent Test**: offres désactivées, parcourir chaque page concernée, envoyer une
demande depuis chacune, la retrouver au back-office avec le bon sujet ; vérifier qu'aucun
bouton ne mène au paiement d'une location ou d'un abonnement.

**Acceptance Scenarios**:

1. **Given** la location au mois désactivée, **When** le médecin ouvre une fiche d'appareil
   proposé au mois, **Then** l'achat reste possible, l'option « au mois » affiche ses prix
   (s'ils sont connus) et un bouton « Demander un devis », et aucun bouton n'ajoute la
   location au panier.
2. **Given** le Cloud désactivé, **When** le médecin ouvre la page d'un logiciel Cloud ou
   la page « Informatique médicale », **Then** il voit l'offre et un bouton « Demander un
   devis » à la place de l'abonnement.
3. **Given** le financement désactivé, **When** le médecin ouvre la page « Financement », une
   fiche ou son panier, **Then** la demande de financement est remplacée par « Demander un
   devis », sans mensualités chiffrées.
4. **Given** une demande de devis envoyée depuis une de ces pages, **When** l'équipe ouvre
   le back-office, **Then** la demande figure dans Demandes avec son sujet (offre et
   article), les coordonnées du médecin, et l'équipe a été prévenue par email.
5. **Given** une offre désactivée, **When** quelqu'un tente de créer une location, un
   abonnement ou un paiement pour cette offre par un appel direct au serveur, **Then** la
   demande est refusée, rien n'est créé dans Stripe ni dans Odoo, et la tentative est
   journalisée.

---

### User Story 2 - Aucune trace de la fidélité quand elle est désactivée (Priority: P2)

Le médecin parcourt le site, son compte, son panier et ses emails : il ne voit ni cagnotte,
ni bons d'achat, ni droits d'assistance, ni promesse d'un programme de fidélité.

**Why this priority**: promettre un avantage qui n'existe pas encore crée des réclamations ;
moins urgent que les parcours d'achat, mais visible dès la première commande.

**Independent Test**: fidélité désactivée, passer une commande complète et parcourir Mon
compte, l'accueil, les pages et les emails reçus : aucune mention, aucun montant de bon.

**Acceptance Scenarios**:

1. **Given** la fidélité désactivée, **When** le médecin ouvre Mon compte, **Then** les
   rubriques « Bons d'achat » et « Assistance » n'apparaissent pas.
2. **Given** la fidélité désactivée, **When** il paie une commande, **Then** aucun bon n'est
   proposé ni gagné, et ni le récapitulatif ni l'email de confirmation n'en parlent.
3. **Given** la fidélité désactivée, **When** le site tourne ses tâches planifiées, **Then**
   aucun gain, rappel d'expiration ni droit d'assistance n'est calculé ni envoyé.

---

### User Story 3 - Carte bancaire seule au paiement (Priority: P2)

Au moment de payer, le médecin ne se voit proposer que la carte bancaire.

**Why this priority**: Régis refuse le prélèvement SEPA via Stripe ; un choix proposé puis
refusé serait pire que l'absence de choix.

**Independent Test**: SEPA désactivé, aller au paiement d'une commande : seule la carte est
proposée, sur le site comme sur la page de paiement hébergée.

**Acceptance Scenarios**:

1. **Given** le SEPA désactivé, **When** le médecin arrive au paiement, **Then** seule la
   carte est proposée et aucun texte ne mentionne le prélèvement.

---

### User Story 4 - L'équipe réactive une offre quand elle est prête (Priority: P3)

Un administrateur ouvre les paramètres du back-office, rubrique « Offres du site », et
active ou désactive chaque offre. L'effet est immédiat sur le site, sans le fermer.

**Why this priority**: permet d'ouvrir sans tout attendre, puis d'ajouter les offres une à
une ; utile après l'ouverture plutôt qu'avant.

**Independent Test**: basculer chaque réglage et constater le changement sur le site en
moins d'une minute ; retrouver la modification dans le journal.

**Acceptance Scenarios**:

1. **Given** la location désactivée, **When** un administrateur l'active, **Then** les
   boutons de location au mois réapparaissent sur le site en moins d'une minute.
2. **Given** un membre de l'équipe sans rôle administrateur, **When** il ouvre les
   paramètres, **Then** il voit l'état des offres mais ne peut pas le modifier.
3. **Given** une modification d'un réglage, **When** on consulte le journal du back-office,
   **Then** on y lit qui a changé quel réglage, quand, avant et après.

---

### Edge Cases

- Un panier contient une location ajoutée avant la désactivation : à l'ouverture du panier,
  la ligne est retirée avec un message, et une demande de devis est proposée pour cet
  appareil ; le reste du panier est conservé.
- Un paiement de location ou d'abonnement est en cours au moment de la désactivation : il
  est refusé à son retour, sans rien créer, et le médecin est invité à demander un devis.
- Un médecin arrive directement sur une adresse du tunnel de location ou d'abonnement (lien
  gardé, moteur de recherche) : il est renvoyé vers la page de l'offre avec son bouton
  « Demander un devis ».
- Les prix de mise à disposition ne sont pas encore renseignés dans Odoo : l'offre est
  présentée sans montant, avec « Demander un devis » ; aucun texte « prix sur demande ».
- La recherche du site, le menu et l'accueil mènent toujours aux pages de ces offres : elles
  restent trouvables, seul le passage à l'acte change.
- Les données lisibles par les moteurs de recherche ne déclarent pas de prix mensuel pour une
  offre qu'on ne peut pas commander en ligne.
- Le site de démonstration garde toutes les offres actives ; ses parcours de démonstration
  ne changent pas.
- Un médecin non connecté peut demander un devis : le formulaire lui demande ses
  coordonnées, comme le formulaire existant de l'ECG de repos.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Le back-office DOIT proposer cinq réglages indépendants, « actif » ou
  « inactif » : location au mois, accès Cloud, financement, fidélité (bons d'achat et
  droits d'assistance compris), prélèvement SEPA. Seul un administrateur peut les modifier ;
  chaque modification est journalisée (auteur, date, avant, après).
- **FR-002**: Un changement de réglage DOIT s'appliquer sur tout le site en moins d'une
  minute, sans redémarrage ni fermeture.
- **FR-003**: Le site de démonstration DOIT avoir les cinq réglages actifs par défaut ; les
  sites de recette et de production DOIVENT démarrer avec les cinq réglages inactifs.
- **FR-004**: Quand la location, le Cloud ou le financement est inactif, ses pages, ses
  fiches, ses entrées de menu, ses tuiles d'accueil et ses résultats de recherche DOIVENT
  rester affichés ; seul le bouton d'action change.
- **FR-005**: À la place de chaque bouton de location, d'abonnement ou de demande de
  financement d'une offre inactive, le site DOIT afficher « Demander un devis », qui ouvre
  un formulaire de demande de devis avec le sujet prérempli : offre et article concernés.
- **FR-006**: La demande de devis DOIT être enregistrée au back-office dans Demandes, avec
  son sujet, copiée en opportunité dans Odoo quand Odoo est joignable, et signalée à
  l'équipe par email, comme la demande de devis existante.
- **FR-007**: Les prix d'une offre inactive DOIVENT rester affichés quand Odoo les fournit
  (TTC puis HT, principe II) ; sinon l'offre est présentée sans montant. Le texte « prix sur
  demande » NE DOIT PAS apparaître. Les mensualités de financement indicatives NE DOIVENT
  PAS être affichées quand le financement est inactif.
- **FR-008**: Quand une offre est inactive, le serveur DOIT refuser toute création de
  location, d'abonnement, de paiement ou d'écriture dans Odoo liée à cette offre, y compris
  par un appel direct ; la tentative est journalisée.
- **FR-009**: Une ligne de location présente dans un panier quand la location devient
  inactive DOIT être retirée à l'ouverture du panier, avec un message et un lien vers la
  demande de devis de cet appareil.
- **FR-010**: Quand la fidélité est inactive, le site NE DOIT afficher aucune mention de
  cagnotte, bons d'achat, droits d'assistance ou programme de fidélité (pages, Mon compte,
  panier, récapitulatif, emails, accueil), NE DOIT proposer ni accepter aucun bon, et NE
  DOIT calculer ni envoyer aucun gain, rappel ou droit.
- **FR-011**: Quand le SEPA est inactif, seul le paiement par carte DOIT être proposé, sur
  le site et sur la page de paiement hébergée ; aucun texte ne mentionne le prélèvement.
- **FR-012**: Les textes éditables qui annoncent ces offres (accueil, panneaux du menu,
  pages de services) DOIVENT pouvoir être ajustés au back-office ; leurs textes par défaut
  ne promettent pas de commande en ligne pour une offre inactive.
- **FR-013**: Les données lisibles par les moteurs de recherche NE DOIVENT PAS déclarer
  d'offre commandable ni de prix mensuel pour une offre inactive.
- **FR-014**: Réactiver une offre DOIT rétablir exactement le parcours d'avant, sans autre
  intervention.

### Key Entities

- **Réglage d'offre** : une offre (location au mois, Cloud, financement, fidélité, SEPA),
  son état actif ou inactif, sa date de modification et son auteur. Paramètre de
  fonctionnement du site, sans montant (principe VI).
- **Demande de devis** : existe déjà (F03, F13) ; reçoit un sujet structuré (offre, article)
  en plus de l'objet libre.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Avec les cinq réglages inactifs, aucun parcours du site ne permet de payer une
  location, un abonnement Cloud ou un financement, ni de payer par prélèvement : vérifié sur
  100 % des pages et actions concernées, y compris les appels directs au serveur.
- **SC-002**: Un médecin envoie une demande de devis depuis n'importe quelle offre inactive
  en moins d'une minute et en deux actions au plus (bouton, envoi du formulaire prérempli).
- **SC-003**: 100 % des demandes de devis envoyées depuis une offre inactive apparaissent au
  back-office avec leur offre et leur article.
- **SC-004**: Avec la fidélité inactive, une commande complète (navigation, panier, paiement,
  emails, Mon compte) ne montre aucune mention de fidélité, de bon ou d'assistance.
- **SC-005**: Un changement de réglage est visible sur le site en moins d'une minute.
- **SC-006**: Le site de démonstration garde tous ses parcours : ses tests de bout en bout
  existants passent sans modification de comportement.

## Assumptions

- L'achat de produits par carte, la création des commandes dans Odoo et la page de paiement
  Stripe sont prêts (F14 lots 2 et 3, F24) ; F28 ne les modifie pas.
- Les droits d'assistance sont rattachés à la fidélité (F06) et suivent son réglage.
- Le formulaire de demande de devis existant (ECG de repos) sert de base ; il ne demande pas
  de compte et ne collecte aucune donnée de patient (principe IV).
- Les prix de mise à disposition et des abonnements Cloud viennent d'Odoo quand ils y sont
  renseignés ; F28 ne les crée pas.
- Le virement hors du site (affichage du RIB) est traité dans une évolution séparée.
- Le branchement réel de la location (lot 4 de F14), du Cloud et du financement est hors
  périmètre ; F28 permet seulement d'ouvrir sans eux et de les activer ensuite.
