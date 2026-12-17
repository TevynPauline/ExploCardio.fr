# Feature Specification: F29 — Retours sur les fiches produits et le back-office

**Feature Branch**: `029-retours-fiches-produits`

**Created**: 2026-12-17

**Status**: Draft

**Input**: Point de Pauline avec Régis, validé point par point le 2026-12-17. Neuf
ajustements des fiches produits, de la navigation et du back-office, constatés sur le site
de recette branché sur le vrai Odoo : prix et total trop bavards, titre « Acheter » inutile,
variantes illisibles (8 pilules pour un brassard), fil d'Ariane incohérent avec le menu,
photos et documents non réordonnables, titre de fiche disproportionné, « Produits associés »
trop technique, kits affichés « Indisponible » faute de stock propre. Deux autres points
restent ouverts avec Régis et sont hors périmètre.

## Contexte

| N° | Sujet | Lot |
|---|---|---|
| 1 | Prix, total et disponibilité sur la fiche accessoires et consommables | A |
| 2 | Titre de formule « Acheter » quand il n'y a rien à choisir | A |
| 3 | Variantes en menus déroulants, une caractéristique par menu | D |
| 4 | Types de documents et ordre des photos et documents au back-office | C |
| 5 | Fil d'Ariane calé sur le menu ; ECG de repos en rubrique à part | B |
| 6 | Photo rattachée à une valeur de caractéristique | D |
| 7 | Mise en page de la fiche (titre, cadre de prix, photo) | A |
| 8 | « Produits associés » renommé | A |
| 9 | Disponibilité des kits calculée depuis leurs composants | E |

Les lots se livrent dans l'ordre A, B, C, D, E ; chacun est testable et livrable seul.
Le point 3 suppose un amendement de la constitution (principe VII : « sélecteurs d'options à
onglets ou pilules ») : menus déroulants pour les variantes, pilules pour la formule.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Une fiche produit claire et sans répétition (Priority: P1) — lot A

Un cardiologue ouvre la fiche d'un câble HDMI. Il voit le nom du produit sur une ou deux
lignes, le prix TTC avec le HT en dessous, la référence, la quantité, une seule ligne de
disponibilité (« Expédié sous 7 jours ») et le bouton « Ajouter au panier ». S'il passe à
3 câbles, une ligne « Total pour 3 » apparaît. Aucun titre « Acheter » ne flotte au-dessus
du prix. En bas, la section « Pour compléter votre équipement » propose les accessoires
compatibles.

**Why this priority**: c'est ce que voient tous les médecins sur toutes les fiches ; les
répétitions actuelles rendent le prix « incompréhensible » (Pauline).

**Independent Test**: ouvrir une fiche de consommable sans prix dégressif, une avec prix
dégressifs, un appareil vendu seulement à l'achat et un appareil à plusieurs formules ;
vérifier chaque libellé ci-dessous à quantité 1, 2 et au seuil d'un palier.

**Acceptance Scenarios**:

1. **Given** un article sans prix dégressif, **When** la quantité vaut 1, **Then** le prix
   n'apparaît qu'une fois (TTC en principal, HT dessous) et aucune ligne « Prix appliqué »
   ni total n'est affichée.
2. **Given** le même article, **When** la quantité passe à 3, **Then** une ligne
   « Total pour 3 : X € TTC » apparaît, avec « soit Y € HT » en dessous, et elle est annoncée
   aux lecteurs d'écran.
3. **Given** un article avec paliers (par exemple 1 à 4 et 5 et plus), **When** la fiche
   s'affiche, **Then** un tableau « Quantité / Prix à l'unité » liste chaque tranche en TTC
   avec le HT en plus discret, et la tranche de la quantité choisie est mise en avant.
4. **Given** cet article, **When** la quantité atteint un palier, **Then** la tranche mise en
   avant change et le total indique « au lieu de Z € » (prix sans palier × quantité).
5. **Given** un article sans stock avec un délai de réassort, **When** la fiche, une carte
   du catalogue ou un résultat de recherche s'affiche, **Then** la disponibilité se lit
   « Expédié sous N jours », une seule fois.
6. **Given** un produit dont l'achat est la seule formule, **When** la fiche s'affiche,
   **Then** aucun titre de formule n'apparaît au-dessus du bloc de prix.
7. **Given** un produit dont la seule formule est la mise à disposition ou l'abonnement,
   **When** la fiche s'affiche, **Then** le titre de la formule reste affiché.
8. **Given** un produit à plusieurs formules, **When** la fiche s'affiche, **Then** les
   pilules « Votre formule » sont inchangées.
9. **Given** une fiche sur grand écran, **When** le nom du produit fait 6 à 8 mots,
   **Then** il tient sur deux lignes au plus, et la photo reste visible pendant le
   défilement de la colonne de droite.
10. **Given** une fiche avec des produits liés, **When** on arrive en bas, **Then** la
    section s'intitule « Pour compléter votre équipement », suivie de « Accessoires et
    consommables compatibles, sélectionnés par notre équipe. ».

---

### User Story 2 - Le fil d'Ariane suit le menu (Priority: P1) — lot B

Le médecin ouvre le menu Produits, choisit la colonne « ECG de repos » puis « Aspiration
pour ECG », puis un produit. Le fil d'Ariane reprend exactement ce chemin : Accueil › ECG de
repos › Aspiration pour ECG › nom du produit. Chaque étape le ramène à la page du lien
correspondant du menu.

**Why this priority**: le fil actuel fait passer l'ECG de repos par Holter ECG, ce qui
contredit le menu et désoriente le médecin.

**Independent Test**: pour un produit de chaque rubrique, suivre le chemin du menu puis
comparer le fil d'Ariane ; ouvrir une ancienne adresse `/holter-ecg/ecg-de-repos/...`.

**Acceptance Scenarios**:

1. **Given** un produit rangé dans une sous-catégorie Odoo, **When** sa fiche s'affiche,
   **Then** le fil d'Ariane liste Accueil, la rubrique, la catégorie, la sous-catégorie puis
   le produit, chaque étape (sauf la dernière) étant un lien vers la même page que le menu.
2. **Given** une catégorie Odoo portant le même nom que l'étape précédente, **When** le fil
   s'affiche, **Then** ce nom n'apparaît qu'une fois.
3. **Given** la rubrique ECG de repos, **When** le médecin l'ouvre depuis le menu, **Then**
   son adresse est `/ecg-de-repos` et le fil d'Ariane ne mentionne pas Holter ECG.
4. **Given** une ancienne adresse `/holter-ecg/ecg-de-repos` ou `/holter-ecg/ecg-de-repos/<produit>`,
   **When** elle est ouverte, **Then** le navigateur et les moteurs sont redirigés de façon
   permanente vers l'adresse correspondante sous `/ecg-de-repos`.
5. **Given** la page Holter ECG, le catalogue et le plan du site, **When** ils citent l'ECG
   de repos, **Then** ils pointent vers `/ecg-de-repos`.

---

### User Story 3 - L'équipe range ses photos et ses documents (Priority: P2) — lot C

Au back-office, sur la fiche d'un produit, l'équipe ajoute plusieurs photos et documents.
Elle remonte une photo d'un cran avec ↑ : elle devient la « Photo principale », celle des
cartes du catalogue. Elle choisit le type d'un document dans une liste élargie (Brochure
commerciale, Déclaration de conformité CE…).

**Why this priority**: sans ordre réglable, la photo principale dépend de l'ordre d'ajout ;
il faut tout supprimer et recommencer pour la changer.

**Independent Test**: fiche avec 3 photos et 2 documents ; réordonner, enregistrer, vérifier
l'ordre sur la fiche publique et la photo de la carte du catalogue ; ajouter un document de
chaque nouveau type et vérifier son libellé sur la fiche et dans le centre d'aide.

**Acceptance Scenarios**:

1. **Given** une fiche avec plusieurs photos, **When** l'équipe clique ↑ sur la deuxième
   puis enregistre, **Then** elle devient la première sur la fiche publique et sur la carte
   du catalogue, et porte la mention « Photo principale » au back-office.
2. **Given** la première photo, **When** le back-office s'affiche, **Then** son bouton ↑ est
   inactif ; de même pour ↓ sur la dernière.
3. **Given** plusieurs documents, **When** l'équipe les réordonne et enregistre, **Then** la
   fiche publique les présente dans ce nouvel ordre.
4. **Given** le choix du type d'un document, **When** l'équipe ouvre la liste, **Then** elle
   propose Notice d'utilisation, Fiche technique, Brochure commerciale, Déclaration de
   conformité CE, Guide d'installation, Guide de démarrage rapide, Certificat ou attestation.
5. **Given** des documents existants de type Notice ou Fiche technique, **When** la liste
   change, **Then** ils gardent leur type et s'affichent comme avant.
6. **Given** les boutons ↑/↓, **When** on les utilise au clavier, **Then** ils fonctionnent
   et le focus reste sur l'élément déplacé.

---

### User Story 4 - Choisir une variante caractéristique par caractéristique (Priority: P2) — lot D

Sur la fiche du brassard Orbit, le médecin choisit « Taille 3 (32-44 cm) » dans le menu
Taille, puis « Raccord Bayonette » dans le menu Raccord. Le prix, la référence et la
disponibilité se mettent à jour. Sur un produit décliné en couleurs, choisir « Rouge »
affiche la photo du produit rouge.

**Why this priority**: une pilule par combinaison devient illisible dès deux
caractéristiques (8 pilules pour le brassard Orbit).

**Independent Test**: produit à deux caractéristiques dont une combinaison n'existe pas ;
produit à une caractéristique ; appareil à plusieurs configurations ; produit avec une photo
rattachée à une valeur.

**Acceptance Scenarios**:

1. **Given** un produit dont les variantes ont des caractéristiques (Taille, Raccord),
   **When** la fiche s'affiche, **Then** un menu déroulant par caractéristique apparaît,
   titré du nom de la caractéristique, dans l'ordre d'Odoo, avec la variante actuelle
   présélectionnée.
2. **Given** un choix dans chaque menu, **When** la combinaison existe, **Then** prix,
   référence, disponibilité et bouton d'ajout correspondent à cette variante, sans
   rechargement de la page.
3. **Given** une valeur qui n'existe pas avec les choix déjà faits, **When** le médecin
   ouvre le menu, **Then** elle est grisée avec la mention « non disponible dans cette
   combinaison » et ne peut pas être choisie.
4. **Given** un produit à une seule caractéristique, **When** la fiche s'affiche, **Then** un
   seul menu déroulant est présenté.
5. **Given** un appareil à plusieurs configurations, **When** sa fiche s'affiche, **Then** le
   bloc « Configuration » suit la même logique de menus ; les pilules « Votre formule »
   restent des pilules.
6. **Given** un consommable vendu en boîte ou en carton sans autre caractéristique, **When**
   la fiche s'affiche, **Then** le titre « Conditionnement » est conservé.
7. **Given** une photo rattachée à la valeur « Couleur : Rouge » au back-office, **When** le
   médecin choisit Rouge, **Then** la grande photo devient cette photo ; les vignettes
   montrent les photos de la valeur choisie puis les photos communes, sans celles des
   autres valeurs.
8. **Given** une valeur sans photo rattachée, **When** elle est choisie, **Then** la fiche
   montre la photo principale.
9. **Given** une carte du catalogue, **When** elle s'affiche, **Then** elle montre toujours
   la photo principale.
10. **Given** l'adresse d'une fiche avec une variante précise, **When** elle est ouverte,
    **Then** les menus sont positionnés sur cette variante.

---

### User Story 5 - Les kits affichent une vraie disponibilité (Priority: P3) — lot E

Le kit « Holter ECG DMS CS11 + 1 DMS 300-3A » n'a pas de stock propre : il est assemblé à
partir de ses composants. Le médecin voit « Disponible » si tous les composants sont en
stock, sinon « Expédié sous N jours », et peut le commander.

**Why this priority**: les kits sont faits pour être vendus en ligne ; aujourd'hui ils
affichent « Indisponible » et « Nous contacter ».

**Independent Test**: kit dont tous les composants sont en stock ; un composant manquant
avec délai fournisseur ; deux composants manquants avec délais différents ; un composant
manquant sans délai.

**Acceptance Scenarios**:

1. **Given** un kit dont chaque composant a le stock libre nécessaire, **When** sa fiche
   s'affiche, **Then** il est « Disponible » et peut être ajouté au panier.
2. **Given** un ou plusieurs composants sans stock suffisant, tous avec un délai
   fournisseur, **When** la fiche s'affiche, **Then** elle indique « Expédié sous N jours »,
   N étant le plus long délai des composants manquants.
3. **Given** un composant manquant sans délai fournisseur, **When** la fiche s'affiche,
   **Then** le kit est « Indisponible » avec « Nous contacter ».
4. **Given** un kit commandé, **When** la commande est créée, **Then** la vérification de
   disponibilité avant paiement applique la même règle.

---

### Edge Cases

- Paliers dégressifs mal ordonnés dans Odoo : les tranches s'affichent triées par quantité.
- Article vendu par lot (boîte de 50) avec paliers : le tableau et le total s'expriment
  « le lot », comme aujourd'hui.
- Quantité saisie supérieure au stock d'un article disponible : le message actuel
  (« N disponibles immédiatement ; le reste sous … ») est conservé.
- Variante dont une caractéristique manque (attribut absent sur une seule variante) : la
  valeur manquante est traitée comme « sans précision » et reste choisissable.
- Plus de 3 caractéristiques ou plus de 20 valeurs : les menus restent utilisables, sans
  limite imposée.
- Adresse avec une configuration inconnue ou retirée : la première variante est choisie.
- Photo rattachée à une valeur qui n'existe plus dans Odoo : elle est traitée comme une
  photo commune et signalée au back-office.
- Kit dont un composant n'est pas publié sur le site : il compte quand même dans le calcul.
- Kit dont la nomenclature demande plusieurs unités d'un composant : le stock nécessaire
  tient compte de cette quantité.
- Odoo injoignable : la disponibilité reste « momentanément indisponible », sans
  affirmation.
- Anciennes adresses ECG de repos avec paramètres de filtre : les paramètres sont conservés
  dans la redirection.

## Requirements *(mandatory)*

### Functional Requirements

**Lot A — fiche produit**

- **FR-001**: La fiche d'un accessoire ou consommable MUST NOT afficher de ligne « Prix
  appliqué ».
- **FR-002**: À quantité 1, la fiche MUST afficher le prix une seule fois (TTC principal, HT
  dessous, F22).
- **FR-003**: À partir de 2, la fiche MUST afficher « Total pour N : X € TTC » avec
  « soit Y € HT » dessous, annoncé aux lecteurs d'écran à chaque changement.
- **FR-004**: Si l'article a des paliers, la fiche MUST afficher un tableau des tranches
  (« 1 à 4 », « 5 et plus ») avec le prix à l'unité (ou au lot) en TTC et le HT en plus
  discret, et MUST mettre en avant la tranche de la quantité choisie.
- **FR-005**: Quand un palier s'applique, le total MUST indiquer « au lieu de Z € TTC », Z
  étant le prix sans palier multiplié par la quantité.
- **FR-006**: Le libellé de disponibilité « Délai N jours » MUST devenir « Expédié sous N
  jours » partout où la pastille de disponibilité est affichée ; la ligne « Commandable :
  expédié sous N jours » MUST disparaître.
- **FR-007**: La fiche MUST NOT afficher de titre de formule quand l'achat est la seule
  formule ; elle MUST garder le titre quand la seule formule est la mise à disposition ou
  l'abonnement ; les pilules « Votre formule » restent inchangées quand plusieurs formules
  existent.
- **FR-008**: Le nom du produit MUST utiliser une taille de titre plus petite que la taille
  d'affichage des pages de rubrique (environ 36 px sur grand écran), en Light ; les titres
  des pages de rubrique ne changent pas.
- **FR-009**: Le cadre de prix MUST être resserré (espacements réduits, aucune information
  dupliquée) ; la référence, propre à la variante choisie, MUST rester dans le cadre, juste
  sous le prix (research R3).
- **FR-010**: Sur grand écran, la colonne photo MUST rester visible pendant le défilement de
  la colonne d'informations ; sur mobile, l'ordre et le comportement restent inchangés.
- **FR-011**: La section des produits liés MUST s'intituler « Pour compléter votre
  équipement », suivie de « Accessoires et consommables compatibles, sélectionnés par notre
  équipe. ».

**Lot B — navigation**

- **FR-012**: Le fil d'Ariane d'une fiche MUST lister Accueil, la rubrique du menu, la
  catégorie et la sous-catégorie Odoo du produit lorsqu'elles existent, puis le nom du
  produit ; celui d'une page de rubrique filtrée sur une catégorie MUST suivre le même
  chemin.
- **FR-013**: Chaque étape du fil, sauf la dernière, MUST mener à la même page que le lien
  correspondant du méga-menu.
- **FR-014**: Deux étapes consécutives de même libellé MUST être fusionnées en une seule.
- **FR-015**: La rubrique ECG de repos MUST être servie à `/ecg-de-repos` et ses fiches à
  `/ecg-de-repos/<produit>`.
- **FR-016**: Les anciennes adresses `/holter-ecg/ecg-de-repos` et
  `/holter-ecg/ecg-de-repos/<produit>` MUST rediriger de façon permanente vers les nouvelles,
  en conservant les paramètres de l'adresse.
- **FR-017**: Les liens internes, le catalogue, la page Holter ECG, le plan du site et les
  adresses déclarées aux moteurs MUST utiliser les nouvelles adresses.

**Lot C — back-office**

- **FR-018**: Au back-office, chaque photo et chaque document d'une fiche MUST pouvoir monter
  ou descendre d'un rang (↑ / ↓), au clavier comme à la souris ; ↑ est inactif sur le
  premier élément, ↓ sur le dernier.
- **FR-019**: La première photo MUST porter la mention « Photo principale » et être la photo
  des cartes du catalogue et la grande photo par défaut de la fiche.
- **FR-020**: La fiche publique MUST présenter photos et documents dans l'ordre enregistré.
- **FR-021**: Les types de documents MUST être : Notice d'utilisation, Fiche technique,
  Brochure commerciale, Déclaration de conformité CE, Guide d'installation, Guide de
  démarrage rapide, Certificat ou attestation ; la liste MUST être tenue en un seul endroit
  et les documents existants (Notice, Fiche technique) MUST garder leur type.
- **FR-022**: Le libellé du type MUST s'afficher sur la fiche publique et dans le centre
  d'aide.

**Lot D — variantes et photos par valeur**

- **FR-023**: Quand les variantes d'un produit portent des caractéristiques Odoo, la fiche
  MUST présenter un menu déroulant par caractéristique, titré de son nom, dans l'ordre
  d'Odoo, pour les accessoires, les consommables et les configurations d'appareils.
- **FR-024**: Une valeur incompatible avec les choix déjà faits MUST être affichée grisée
  avec « non disponible dans cette combinaison » et MUST NOT pouvoir être choisie.
- **FR-025**: Le choix d'une combinaison existante MUST mettre à jour prix, paliers,
  référence, disponibilité, bouton d'ajout et adresse de la page, sans rechargement.
- **FR-026**: Le titre « Conditionnement » MUST être réservé aux articles dont les variantes
  ne diffèrent que par le conditionnement sans caractéristique Odoo.
- **FR-027**: La formule (Achat, Mise à disposition, Financement) MUST rester présentée en
  pilules.
- **FR-028**: Au back-office, chaque photo MUST avoir un choix « Afficher pour » : « Toutes
  les variantes » (par défaut, valeur des photos existantes) ou une valeur de
  caractéristique du produit (par exemple « Couleur : Rouge »).
- **FR-029**: Sur la fiche, quand une valeur est choisie, la grande photo MUST être la
  première photo rattachée à cette valeur s'il y en a une, sinon la photo principale ; les
  vignettes MUST montrer les photos rattachées aux valeurs choisies puis les photos
  communes, sans celles des autres valeurs.
- **FR-030**: Les cartes du catalogue MUST continuer d'afficher la photo principale.

**Lot E — kits**

- **FR-031**: Le site MUST lire dans Odoo, en lecture seule, la composition des produits
  vendus en kit (composants et quantités).
- **FR-032**: Un kit MUST être « Disponible » si chaque composant a un stock libre au moins
  égal à la quantité requise ; sinon « Expédié sous N jours » si chaque composant manquant a
  un délai fournisseur, N étant le plus long ; sinon « Indisponible ».
- **FR-033**: La vérification de disponibilité avant paiement MUST appliquer la même règle
  aux kits.
- **FR-034**: Ce calcul MUST NOT écrire de donnée dans Odoo ; le mode
  démonstration MUST fournir des kits fictifs couvrant les trois cas, avec le même
  comportement.

**Transverses**

- **FR-035**: Tous les nouveaux éléments MUST respecter WCAG 2.2 AA : menus déroulants
  étiquetés, valeurs grisées annoncées comme indisponibles, cibles de 44 px, focus visible,
  tableau des paliers avec en-têtes.
- **FR-036**: La constitution MUST être amendée (principe VII) : menus déroulants pour les
  variantes, pilules pour la formule.

### Key Entities

- **Caractéristique de variante** : nom (Taille, Raccord, Couleur…) et valeur, lus dans
  Odoo ; l'ordre est celui d'Odoo.
- **Photo de fiche** : fichier, texte de remplacement, rang, et rattachement facultatif à une
  valeur de caractéristique ; tenue au back-office du site.
- **Document de fiche** : fichier, type (liste fermée de sept), rang ; tenu au back-office.
- **Nomenclature de kit** : kit, composants et quantité de chaque composant ; lue dans Odoo.
- **Étape du fil d'Ariane** : libellé et lien, dérivés de la rubrique et des catégories Odoo.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Sur une fiche à quantité 1, le prix apparaît une seule fois et la
  disponibilité une seule fois (0 répétition, contre 2 et 2 aujourd'hui).
- **SC-002**: Le brassard Orbit (8 variantes, 2 caractéristiques) se choisit en 2 choix au
  lieu d'une liste de 8 pilules, et aucune combinaison inexistante ne peut être choisie.
- **SC-003**: Sur grand écran, 90 % des noms de produits du catalogue réel tiennent sur deux
  lignes au plus.
- **SC-004**: Pour 100 % des fiches publiées, le fil d'Ariane correspond au chemin du
  méga-menu et ne contient aucun libellé répété.
- **SC-005**: 100 % des anciennes adresses ECG de repos aboutissent, en une redirection
  permanente, à la page équivalente.
- **SC-006**: L'équipe change la photo principale d'une fiche en moins de 30 secondes, sans
  supprimer ni recharger de fichier.
- **SC-007**: Les kits dont les composants sont en stock ou réapprovisionnables sont
  commandables en ligne (0 kit « Indisponible » à tort).
- **SC-008**: Aucun écart d'accessibilité nouveau au contrôle automatique des pages fiche et
  back-office.

## Assumptions

- Les caractéristiques de variantes (attributs Odoo) sont déjà lues par le site ; leur
  ordre et leurs noms viennent d'Odoo et ne sont pas traduits.
- Les prix dégressifs sont ceux déjà lus (paliers) ; aucune nouvelle règle de prix.
- La photo principale reste la première de la liste ; aucun champ séparé n'est créé.
- La liste des types de documents est validée par Pauline (2026-12-17) et pourra évoluer sur
  demande, par une modification du code (solution 1).
- Les kits sont des nomenclatures Odoo de type « kit » ; les délais fournisseurs sont ceux de
  l'onglet Achats des composants, déjà lus pour les produits simples.
- La règle d'affichage des offres non branchées (F28, « Demander un devis ») s'applique
  toujours ; ce module ne la modifie pas.
- Les contenus (descriptions « test », photos manquantes, catégories Épreuve d'effort,
  délais des composants) sont saisis par Régis et hors périmètre.
- Les deux points encore ouverts avec Régis feront l'objet d'un ajout ultérieur.
