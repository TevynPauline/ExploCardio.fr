# Data Model — F28

Aucune migration : F28 utilise les tables existantes `parametre` et `demande_devis`.

## Réglage d'offre (table `parametre`)

| Clé | Type | Défaut en démonstration | Défaut en recette / production | Modifiable par |
|---|---|---|---|---|
| `offres.location` | booléen | `true` | `false` | administrateur |
| `offres.cloud` | booléen | `true` | `false` | administrateur |
| `offres.financement` | booléen | `true` | `false` | administrateur |
| `offres.fidelite` | booléen | `true` | `false` | administrateur |
| `offres.sepa` | booléen | `true` | `false` | administrateur |

- Absent de la table → valeur par défaut du mode du site (research R2).
- Chaque enregistrement crée une ligne d'historique et une entrée au journal (F13, inchangé).
- Thème : « Offres du site » ; description : « Offres proposées en ligne. Une offre inactive
  reste présentée, avec un bouton « Demander un devis » (location, Cloud, financement) ou
  masquée (fidélité, prélèvement SEPA). »

## Demande de devis (table `demande_devis`, existante)

| Sujet | `objet` enregistré | `besoin` prérempli |
|---|---|---|
| `location` | Devis location au mois | « Location au mois : <nom de l'article> (réf. <référence>) » |
| `cloud` | Devis accès Cloud | « Accès Cloud : <nom du logiciel> » |
| `financement` | Devis financement | « Financement : <nom de l'équipement> » ou « Financement de mon panier » |

Le reste (demandeur, message, opportunité Odoo, notification de l'équipe) ne change pas.
