import type { Categorie } from "@/connecteurs/odoo/interfaces";
import type { EtapeFil } from "@/ui/FilAriane";

// Fil d'Ariane du catalogue (F29, lot B, FR-012 à FR-014) : il suit les niveaux du méga-menu
// Produits — rubrique, catégorie d'Odoo, sous-catégorie — puis le produit. Chaque étape mène à
// la même adresse que le lien du menu ; deux étapes consécutives de même nom n'en font qu'une.

/** Branche d'une catégorie, du niveau 1 jusqu'à elle (la rubrique, niveau 0, exclue). */
function branche(arbre: Categorie[], code: string | null): Categorie[] {
  const parCode = new Map(arbre.map((c) => [c.code, c]));
  const chaine: Categorie[] = [];
  let c = code ? parCode.get(code) : undefined;
  while (c && c.niveau > 0 && chaine.length < 3) {
    chaine.unshift(c);
    c = c.parentCode ? parCode.get(c.parentCode) : undefined;
  }
  return chaine;
}

const normaliser = (s: string) => s.trim().toLocaleLowerCase("fr");

/**
 * Étapes après « Accueil » : rubrique, branche de `categorie`, puis `produit` s'il est donné.
 * La dernière étape n'a pas de lien (page courante).
 */
export function etapesCatalogue(
  rubrique: { libelle: string; chemin: string },
  arbre: Categorie[],
  categorie: string | null,
  produit?: string,
): EtapeFil[] {
  const brutes: EtapeFil[] = [
    { libelle: rubrique.libelle, href: rubrique.chemin },
    ...branche(arbre, categorie).map((c) => ({ libelle: c.nom, href: `${rubrique.chemin}?categorie=${encodeURIComponent(c.code)}` })),
    ...(produit ? [{ libelle: produit }] : []),
  ];
  // Même nom deux fois de suite (« ECG de repos › ECG de repos ») : on garde la plus précise.
  const etapes = brutes.filter((e, i) => !brutes[i + 1] || normaliser(brutes[i + 1]!.libelle) !== normaliser(e.libelle));
  const derniere = etapes.at(-1)!;
  return [...etapes.slice(0, -1), { libelle: derniere.libelle }];
}
