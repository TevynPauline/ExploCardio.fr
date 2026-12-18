// Coordonnées affichées quand la base de données ne répond pas (panne de l'hébergeur) : elles ne
// peuvent pas venir des paramètres du back-office. Le téléphone se règle dans Scalingo par
// NEXT_PUBLIC_TELEPHONE_SECOURS (lu à la construction du site) ; vide, seul le mail s'affiche.

export const EMAIL_SECOURS = "contact@explocardio.fr";

export function telephoneSecours(): string | null {
  const t = process.env.NEXT_PUBLIC_TELEPHONE_SECOURS?.trim();
  return t ? t : null;
}

/** Numéro composable par un lien tel: (chiffres et + seulement). */
export function lienTelephone(t: string): string {
  return `tel:${t.replace(/[^\d+]/g, "")}`;
}
