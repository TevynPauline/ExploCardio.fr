# Data model — F29

Aucune migration de base de données.

## Contenu de fiche (base du site, existant)

- `images` (JSON, ordonné) : `[{ url, texteRemplacement, valeur? }]`
  - **rang** = position dans le tableau (lot C) ; la première est la photo principale.
  - `valeur` (lot D, facultatif) : `{ attribut: string, valeur: string }` ; absent = toutes les variantes.
- `documents` (JSON, ordonné) : `[{ url, titre, type }]`
  - `type` ∈ `notice | fiche_technique | brochure | conformite_ce | guide_installation | demarrage_rapide | certificat` (lot C).
  - Libellés tenus dans une seule constante.

## Variante (lue dans Odoo, existant)

- `attributs: Record<nom, valeur>` — ordre des clés = ordre d'Odoo (lot D).

## Tranche de prix (calculée, lot A)

- `{ de: number, a: number | null, prixHt: Centimes }` ; dérivée de `prixHt` et `paliers`.

## Nomenclature de kit (lue dans Odoo, lot E)

- `{ kit: defaultCode, composants: [{ defaultCode, quantite }] }`
- Disponibilité du kit : `disponible` si ∀ composant `quantiteLibre ≥ quantite` ;
  sinon `delai` = max des délais des composants manquants, si tous en ont un ; sinon `indisponible`.
