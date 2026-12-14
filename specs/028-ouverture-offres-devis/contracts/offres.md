# Contrat — module `src/domaine/offres.ts`

```ts
export type Offre = "location" | "cloud" | "financement" | "fidelite" | "sepa";
export type EtatOffres = Record<Offre, boolean>;

/** Les cinq réglages, lus en une requête ; défaut selon le mode du site (research R2). */
export function lireOffres(): Promise<EtatOffres>;
export function offreActive(offre: Offre): Promise<boolean>;

/** Garde serveur (FR-008) : lève OffreInactive si l'offre est inactive, journalise la tentative. */
export function exigerOffre(offre: Offre, contexte: string): Promise<void>;
export class OffreInactive extends Error { readonly offre: Offre }

/** Texte « besoin » prérempli de la demande de devis (data-model). */
export function besoinDevis(sujet: "location" | "cloud" | "financement", article?: { nom: string; reference?: string }): string;
```

## Contrat d'affichage

| Offre inactive | Élément | Comportement |
|---|---|---|
| location | Sélecteur de formule d'une fiche | « Au mois » montre ses prix (si connus) et « Demander un devis » ; pas d'ajout au panier |
| location | Page Mise à disposition, dépannage express | Présentation conservée ; actions remplacées par « Demander un devis » |
| location | Panier | Lignes au mois retirées, message + lien de devis |
| location | Mon compte › Locations | Rubrique masquée s'il n'y a aucune location |
| cloud | Informatique médicale, fiches de logiciel, Mon compte › Logiciels | Souscription remplacée par « Demander un devis » |
| financement | Page Financement, fiches, panier | Demande de financement et mensualités remplacées par « Demander un devis » |
| fidelite | Mon compte, panier, récapitulatif, confirmation, bandeau, fiches, emails | Aucune mention ; rubriques Bons d'achat et Assistance masquées |
| sepa | Étape Paiement, session de paiement | Carte seule |

Bouton : libellé visible « Demander un devis », nom accessible « Demander un devis pour
<offre> : <article> ». Il ouvre le formulaire de devis existant en place (même page), sujet et
besoin préremplis.

## Codes d'erreur côté serveur

- `OffreInactive` → message au médecin : « Cette offre se demande sur devis pour le moment. »
  avec le lien de demande de devis ; aucune écriture Stripe ni Odoo.
