import { modeDuSite } from "@/lib/config";
import { dbSite } from "@/lib/db/site";

// F28 — Offres activables à l'ouverture (contracts/offres.md). Cinq paramètres de
// fonctionnement du site (thème « Offres du site ») : une offre inactive reste présentée,
// avec « Demander un devis » (location, Cloud, financement), ou est masquée (fidélité,
// prélèvement SEPA). Jamais réglée : active en démonstration, inactive en recette et en
// production (research R2).
//
// Appelé à l'affichage (fiches, panier, paiement, Mon compte, pages d'offre, emails) et aux
// points d'entrée serveur (exigerOffre) : ajout au panier au mois, prolongation et passage à
// l'achat d'une location, souscription d'un logiciel, demande de financement, usage des bons,
// achat d'assistance, session de paiement ; tâches planifiées de fidélité (research R3, R8).

export type Offre = "location" | "cloud" | "financement" | "fidelite" | "sepa";
export type EtatOffres = Record<Offre, boolean>;

export const OFFRES: readonly Offre[] = ["location", "cloud", "financement", "fidelite", "sepa"];

export const LIBELLES_OFFRES: Record<Offre, string> = {
  location: "location au mois",
  cloud: "accès Cloud",
  financement: "financement",
  fidelite: "fidélité",
  sepa: "prélèvement SEPA",
};

const cle = (offre: Offre) => `offres.${offre}`;

/** Valeur d'une offre jamais réglée : active en démonstration seulement. */
export function offreParDefaut(): boolean {
  return modeDuSite() === "demo";
}

/** Les cinq réglages, en une requête. */
export async function lireOffres(): Promise<EtatOffres> {
  const lignes = await dbSite().parametre.findMany({ where: { cle: { in: OFFRES.map(cle) } } });
  const enregistre = new Map(lignes.map((l) => [l.cle, l.valeur]));
  const defaut = offreParDefaut();
  return Object.fromEntries(
    OFFRES.map((o) => {
      const v = enregistre.get(cle(o));
      return [o, v === undefined ? defaut : v === "true"];
    }),
  ) as EtatOffres;
}

export async function offreActive(offre: Offre): Promise<boolean> {
  return (await lireOffres())[offre];
}

/** Refus d'une action sur une offre inactive ; le message s'affiche au médecin. */
export class OffreInactive extends Error {
  constructor(readonly offre: Offre) {
    super("Cette offre se demande sur devis pour le moment.");
    this.name = "OffreInactive";
  }
}

export function estOffreInactive(e: unknown): e is OffreInactive {
  return e instanceof OffreInactive;
}

/** Garde serveur (FR-008) : refuse et journalise toute action sur une offre inactive. */
export async function exigerOffre(offre: Offre, contexte: string): Promise<void> {
  if (await offreActive(offre)) return;
  await dbSite().journalAction.create({
    data: { auteur: "site (garde des offres)", action: "offre.refusee", objet: offre, detail: { contexte } },
  });
  throw new OffreInactive(offre);
}

export type SujetOffre = "location" | "cloud" | "financement";

/** Texte « besoin » prérempli de la demande de devis (data-model.md). */
export function besoinDevis(sujet: SujetOffre, article?: { nom: string; reference?: string | null }): string {
  if (sujet === "location") return article ? `Location au mois : ${article.nom}${article.reference ? ` (réf. ${article.reference})` : ""}` : "Location au mois";
  if (sujet === "cloud") return article ? `Accès Cloud : ${article.nom}` : "Accès Cloud";
  return article ? `Financement : ${article.nom}` : "Financement de mon panier";
}
