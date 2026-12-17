import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { compteConnecte } from "@/domaine/comptes/session";
import { FORMULE_PAR_SLUG, lireFiche } from "@/domaine/catalogue/fiches";
import { etapesCatalogue } from "@/domaine/catalogue/fil-ariane";
import { lireCategories } from "@/domaine/catalogue/lecture";
import type { CleFamille } from "@/domaine/familles";
import { modeDuSite } from "@/lib/config";
import { Kicker } from "../Kicker";
import { CarteProduit } from "./CarteProduit";
import { FicheConsommable } from "./FicheConsommable";
import { gainsDe } from "@/domaine/fidelite/gains";
import { GainsFidelite } from "../fidelite/Gains";
import { ContactWhatsApp } from "../contact/ContactWhatsApp";
import { AideDuModele } from "../aide/AideDuModele";
import { PromotionsFiche } from "../fidelite/PromotionsFiche";
import { Galerie } from "./Galerie";
import { OngletsFiche } from "./OngletsFiche";
import { SelecteurFormule } from "./SelecteurFormule";
import { lireOffres } from "@/domaine/offres";
import { BoutonDemandeDevis } from "../offres/BoutonDemandeDevis";
import { FilAriane } from "@/ui/FilAriane";
import { MentionMetropole } from "../commande/MentionMetropole";

type Props = { cle: CleFamille; slug: string; parametres: Record<string, string | string[] | undefined> };

function un(v: string | string[] | undefined) {
  return Array.isArray(v) ? v[0] : v;
}

/** Titre et description de la fiche, sans données propres au client. */
export async function metadonneesFiche(cle: CleFamille, slug: string): Promise<Metadata> {
  const r = await lireFiche(cle, slug, null);
  if (!r) return { title: "Produit introuvable" };
  if (r.type === "retire") return { title: `${r.nom} n’est plus proposé`, robots: { index: false } };
  if (r.type === "redirection") return {};
  const f = r.fiche;
  const marque = f.marque && !f.nom.toLowerCase().includes(f.marque.toLowerCase()) ? `${f.marque} ` : "";
  return { title: `${marque}${f.nom}`, description: f.textes.descriptionCourte };
}

/** Fiche équipement ou consommable (F03, US2 à US5), commune à toutes les catégories. */
/** F28 : boutons « Demander un devis » des offres inactives de cette fiche. */
async function devisDesOffres(nom: string, reference: string | null) {
  const offres = await lireOffres();
  const article = { nom, reference };
  return {
    location: offres.location ? undefined : <BoutonDemandeDevis sujet="location" article={article} identifiant="fiche-location" />,
    cloud: offres.cloud ? undefined : <BoutonDemandeDevis sujet="cloud" article={article} identifiant="fiche-cloud" />,
    financement: offres.financement ? undefined : <BoutonDemandeDevis sujet="financement" article={article} identifiant="fiche-financement" />,
  };
}

export async function Fiche({ cle, slug, parametres }: Props) {
  const compte = await compteConnecte();
  const r = await lireFiche(cle, slug, compte?.id ?? null);
  if (!r) notFound();
  if (r.type === "redirection") permanentRedirect(r.chemin);

  if (r.type === "retire") {
    return (
      <div className="mx-auto flex max-w-page flex-col gap-4 px-4 py-10">
        <Kicker>{r.categorie.libelle}</Kicker>
        <h1 className="text-display font-light">{r.nom} n’est plus proposé</h1>
        <p>Ce produit ne fait plus partie de notre catalogue.</p>
        <p>
          <Link href={r.categorie.chemin} className="ec-btn ec-btn--primary">Voir les produits {r.categorie.libelle}</Link>
        </p>
      </div>
    );
  }

  // F29 (FR-012) : rubrique, catégorie et sous-catégorie d'Odoo, comme dans le méga-menu.
  const fil = (
    <FilAriane etapes={etapesCatalogue(r.fiche.categorie, r.type === "fiche" ? await lireCategories() : [], r.type === "fiche" ? r.fiche.categorieDetail : null, r.fiche.nom)} />
  );

  if (r.type === "indisponible") {
    const f = r.fiche;
    return (
      <div className="mx-auto flex max-w-page flex-col gap-6 px-4 py-10">
        {fil}
        <div className="grid gap-8 lg:grid-cols-2">
          <Galerie photos={f.photos} nom={f.nom} />
          <div className="flex flex-col gap-4">
            {f.marque ? <Kicker>{f.marque}</Kicker> : null}
            <h1 className="text-display font-light">{f.nom}</h1>
            {f.textes.descriptionCourte ? <p className="text-lead">{f.textes.descriptionCourte}</p> : null}
            <p role="status" className="ec-box--info p-4">
              Prix et disponibilité momentanément indisponibles. Réessayez dans quelques instants ou{" "}
              <Link href="/qui-sommes-nous?motif=Information%20produit#contact">contactez-nous</Link>.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const f = r.fiche;
  const formuleInitiale = FORMULE_PAR_SLUG[un(parametres.formule) ?? ""] ?? null;
  return (
    <div className="mx-auto flex max-w-page flex-col gap-10 px-4 py-10">
      {fil}
      <div className="grid gap-8 lg:grid-cols-2">
        {/* F29 (FR-010) : la photo reste visible pendant le défilement des informations. */}
        <div className="lg:sticky lg:top-32 lg:self-start">
          <Galerie photos={f.photos} nom={f.nom} attributsInitiaux={(f.variantes.find((v) => v.defaultCode === un(parametres.config)) ?? f.variantes[0])?.attributs} />
        </div>
        <div className="flex min-w-0 flex-col gap-5">
          <div className="flex flex-col gap-2">
            <Kicker>{f.marque}</Kicker>
            <h1 className="text-h2 font-light break-words">{f.nom}</h1>
            {f.textes.descriptionCourte ? <p className="text-lead">{f.textes.descriptionCourte}</p> : null}
            {modeDuSite() === "demo" ? <p className="text-small text-muted">Version de démonstration : les prix affichés sont inventés.</p> : null}
          </div>
          <PromotionsFiche variantes={f.variantes} />
          {f.type === "equipement" ? (
            <SelecteurFormule
              nom={f.nom}
              formules={f.formules}
              variantes={f.variantes}
              contenuPackMad={f.textes.contenuPackMad ?? null}
              mentionFinancement={f.mentionFinancement}
              formuleInitiale={formuleInitiale}
              configInitiale={un(parametres.config) ?? null}
              devis={await devisDesOffres(f.nom, f.variantes[0]?.defaultCode ?? null)}
            />
          ) : (
            <>
              <FicheConsommable nom={f.nom} variantes={f.variantes} configInitiale={un(parametres.config) ?? null} />
              <GainsAchat compteId={compte?.id ?? null} defaultCode={f.variantes[0]!.defaultCode} />
            </>
          )}
          <MentionMetropole />
        </div>
      </div>
      <OngletsFiche fiche={f} />
      {/* F09 : aide de ce modèle (US3-5) et contact WhatsApp sur chaque fiche (FR-003). */}
      <AideDuModele references={f.variantes.map((v) => v.defaultCode)} />
      <ContactWhatsApp titre="Une question sur ce produit ?" />
      {f.associes.length ? (
        <section aria-labelledby="titre-associes" className="flex flex-col gap-4">
          {/* F29 (FR-011, research R4) */}
          <div className="flex flex-col gap-1">
            <h2 id="titre-associes" className="text-h2 font-light">Pour compléter votre équipement</h2>
            {f.type === "equipement" ? <p className="text-muted">Accessoires et consommables compatibles, sélectionnés par notre équipe.</p> : null}
          </div>
          <ul className="grid list-none gap-6 p-0 sm:grid-cols-2 lg:grid-cols-4">
            {f.associes.map((c) => (
              <li key={c.defaultCode} className="flex">
                <CarteProduit carte={c} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

/** F06 (FR-024) : ce qu'un achat de ce consommable rapporte (bons, droits, palier suivant). */
async function GainsAchat({ compteId, defaultCode }: { compteId: string | null; defaultCode: string }) {
  if (!(await lireOffres()).fidelite) return null;
  const gains = await gainsDe(compteId, [{ defaultCode, quantite: 1 }]);
  return gains ? <GainsFidelite gains={gains} titre="Cet achat compte pour vos avantages" /> : null;
}
