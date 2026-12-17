// Types de documents d'une fiche produit (F29, lot C, FR-018) : liste unique, modifiable ici
// seulement (back-office, fiche, centre d'aide la lisent). Les clés « notice » et
// « fiche_technique » existent déjà dans les contenus enregistrés : ne pas les renommer.

export const TYPES_DOCUMENT = {
  notice: "Notice d'utilisation",
  fiche_technique: "Fiche technique",
  brochure: "Brochure commerciale",
  declaration_ce: "Déclaration de conformité CE",
  guide_installation: "Guide d'installation",
  guide_demarrage: "Guide de démarrage rapide",
  certificat: "Certificat ou attestation",
} as const;

export type TypeDocument = keyof typeof TYPES_DOCUMENT;

export function estTypeDocument(v: string): v is TypeDocument {
  return Object.hasOwn(TYPES_DOCUMENT, v);
}

/** Libellé d'un type ; « Document » pour un type inconnu (contenu ancien ou retiré de la liste). */
export function libelleTypeDocument(type: string): string {
  return estTypeDocument(type) ? TYPES_DOCUMENT[type] : "Document";
}

/** Remet une liste dans l'ordre des clés données ; éléments absents de l'ordre gardés à la fin. */
export function reordonner<T>(liste: T[], cle: (x: T) => string, ordre: string[]): T[] {
  if (!ordre.length) return liste;
  const rang = new Map(ordre.map((c, i) => [c, i]));
  return liste
    .map((x, i) => ({ x, r: rang.get(cle(x)) ?? ordre.length + i }))
    .sort((a, b) => a.r - b.r)
    .map(({ x }) => x);
}
