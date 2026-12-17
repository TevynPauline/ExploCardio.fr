// Variantes en menus déroulants (F29, lot D, FR-023 à FR-026 ; constitution 2.5.0, principe VII).
// Un menu par caractéristique d'Odoo (Taille, Raccord…), dans l'ordre d'Odoo. Sans
// caractéristique, un seul menu « Conditionnement » (consommables) ou « Configuration »
// (appareils) qui reprend le libellé de chaque variante. Une valeur est grisée quand elle
// n'existe avec aucune variante compatible avec les menus précédents.

export type VarianteChoix = { defaultCode: string; configuration: string | null; attributs?: Record<string, string> };

export type Menu = {
  nom: string;
  valeurs: { valeur: string; possible: boolean }[];
  choisie: string;
};

/** Caractéristiques d'une variante ; le libellé tient lieu de caractéristique s'il n'y en a pas. */
function axes(v: VarianteChoix, defaut: string): Record<string, string> {
  return v.attributs && Object.keys(v.attributs).length ? v.attributs : { [defaut]: v.configuration ?? "Standard" };
}

/** Noms des caractéristiques, dans l'ordre d'Odoo (ordre de première apparition). */
function noms(variantes: VarianteChoix[], defaut: string): string[] {
  const vus: string[] = [];
  for (const v of variantes) for (const n of Object.keys(axes(v, defaut))) if (!vus.includes(n)) vus.push(n);
  return vus;
}

/** Menus à afficher pour la variante choisie ; vide quand il n'y a qu'une variante. */
export function menusVariantes(variantes: VarianteChoix[], code: string, defaut: string): Menu[] {
  if (variantes.length < 2) return [];
  const courante = variantes.find((v) => v.defaultCode === code) ?? variantes[0]!;
  const choix = axes(courante, defaut);
  const liste = noms(variantes, defaut);
  return liste.map((nom, rang) => {
    const avant = liste.slice(0, rang);
    const valeurs: Menu["valeurs"] = [];
    for (const v of variantes) {
      const a = axes(v, defaut);
      const valeur = a[nom];
      if (valeur === undefined) continue;
      const possible = avant.every((p) => a[p] === choix[p]);
      const deja = valeurs.find((x) => x.valeur === valeur);
      if (deja) deja.possible ||= possible;
      else valeurs.push({ valeur, possible });
    }
    return { nom, valeurs, choisie: choix[nom] ?? "" };
  });
}

/**
 * Variante retenue quand on choisit `valeur` dans le menu `nom` : celle qui garde les menus
 * précédents et la nouvelle valeur, puis le plus possible des menus suivants.
 */
export function varianteApresChoix(variantes: VarianteChoix[], code: string, defaut: string, nom: string, valeur: string): string {
  const courante = variantes.find((v) => v.defaultCode === code) ?? variantes[0]!;
  const choix = { ...axes(courante, defaut), [nom]: valeur };
  const liste = noms(variantes, defaut);
  const rang = liste.indexOf(nom);
  const candidates = variantes.filter((v) => {
    const a = axes(v, defaut);
    return liste.slice(0, rang + 1).every((p) => a[p] === choix[p]);
  });
  if (!candidates.length) return courante.defaultCode;
  const score = (v: VarianteChoix) => {
    const a = axes(v, defaut);
    // Les menus les plus proches comptent davantage : Taille gardée avant Couleur.
    return liste.slice(rang + 1).reduce((s, p, i) => s + (a[p] === choix[p] ? 2 ** (liste.length - i) : 0), 0);
  };
  return [...candidates].sort((x, y) => score(y) - score(x))[0]!.defaultCode;
}

/**
 * Photos à montrer pour les caractéristiques choisies (FR-029) : celles des valeurs choisies
 * d'abord, puis les photos communes ; celles des autres valeurs sont écartées.
 */
export function photosPourChoix<P extends { valeur?: { attribut: string; valeur: string } }>(photos: P[], attributs: Record<string, string>): P[] {
  const propres = photos.filter((p) => p.valeur && attributs[p.valeur.attribut] === p.valeur.valeur);
  const communes = photos.filter((p) => !p.valeur);
  const liste = [...propres, ...communes];
  // Aucune photo commune ni propre : on garde toutes les photos plutôt qu'une galerie vide.
  return liste.length ? liste : photos;
}
