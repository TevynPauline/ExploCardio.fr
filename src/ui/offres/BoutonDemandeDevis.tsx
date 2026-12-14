import { jetonAffichage } from "@/domaine/anti-robots";
import { compteConnecte } from "@/domaine/comptes/session";
import { besoinDevis, LIBELLES_OFFRES, type SujetOffre } from "@/domaine/offres";
import { dbSite } from "@/lib/db/site";
import { DevisDepliable } from "./DevisDepliable";

/** Coordonnées d'un client connecté, pour préremplir la demande (comme l'ECG de repos, F03). */
async function coordonnees() {
  const compte = await compteConnecte();
  if (!compte) return { nom: "", email: "", telephone: "", cabinet: "" };
  const c = await dbSite().compteClient.findUnique({ where: { id: compte.id }, include: { utilisateur: true } });
  return { nom: c?.utilisateur.name ?? "", email: c?.utilisateur.email ?? "", telephone: c?.utilisateur.telephone ?? "", cabinet: c?.nomCabinet ?? "" };
}

/**
 * F28 (FR-005) : « Demander un devis » à la place de la commande d'une offre inactive (location,
 * Cloud, financement). Le formulaire de devis existant se déplie sur place, sujet et besoin
 * préremplis ; la demande arrive au back-office (Demandes) et l'équipe est prévenue.
 */
export async function BoutonDemandeDevis({
  sujet,
  article,
  identifiant,
  variante = "primaire",
}: {
  sujet: SujetOffre;
  article?: { nom: string; reference?: string | null };
  /** Unique sur la page : préfixe des champs du formulaire. */
  identifiant: string;
  variante?: "primaire" | "secondaire";
}) {
  const prerempli = await coordonnees();
  const libelleOffre = LIBELLES_OFFRES[sujet];
  return (
    <DevisDepliable
      sujet={sujet}
      besoin={besoinDevis(sujet, article)}
      jeton={jetonAffichage()}
      prerempli={prerempli}
      prefixe={`devis-${identifiant}`}
      nomAccessible={`Demander un devis pour ${article ? `${libelleOffre} : ${article.nom}` : libelleOffre}`}
      variante={variante}
    />
  );
}
