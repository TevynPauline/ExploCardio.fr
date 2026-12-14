import type { Metadata } from "next";
import Link from "next/link";
import { libelleJour } from "@/domaine/location/calendrier";
import { offresDepannage } from "@/domaine/location/offre";
import { Prix } from "@/ui/catalogue/Prix";
import { AppelContact } from "@/ui/AppelContact";
import { PagePresentation } from "@/ui/PagePresentation";
import { offreActive } from "@/domaine/offres";
import { BoutonDemandeDevis } from "@/ui/offres/BoutonDemandeDevis";

export const metadata: Metadata = { title: "Mise à disposition — Dépannage express" };
// Date de livraison et parc lus à chaque affichage (SC-006).
export const dynamic = "force-dynamic";

// « Dépannage express » (F05, US1, FR-005) : équipements proposés en mise à disposition, prix
// du premier mois et des mois suivants (HT puis TTC), date de livraison la plus proche.
export default async function MiseADisposition() {
  const [{ offres, indisponible, heureLimite }, location] = await Promise.all([offresDepannage(), offreActive("location")]);
  return (
    <PagePresentation
      texte="mise-a-disposition"
      surtitre="Services"
      apres={
        <>
          <section id="depannage-express" aria-labelledby="titre-depannage" className="flex scroll-mt-24 flex-col gap-4">
            <h2 id="titre-depannage" className="text-h2 font-light">Équipements disponibles en dépannage</h2>
            {location ? (
              <p className="max-w-2xl">
                Un appareil en panne ? Recevez un équipement prêt à l’emploi, sans engagement : commandé un jour ouvré avant {heureLimite}, il est expédié le
                jour même. Livraison prévue le lendemain, sous réserve de disponibilité et des délais du transporteur.
              </p>
            ) : (
              // F28 : location au mois sur devis tant que l'offre n'est pas ouverte en ligne.
              <p className="max-w-2xl">
                Un appareil en panne ? Nous vous proposons un équipement prêt à l’emploi, sans engagement. Demandez un devis : nous vous répondons rapidement avec
                une date de livraison.
              </p>
            )}
            {indisponible ? (
              <p role="status" className="ec-box--info p-4">
                Les disponibilités sont momentanément indisponibles. Réessayez dans quelques instants ou contactez-nous.
              </p>
            ) : null}
            {!indisponible && !offres.length ? <p className="text-muted">Aucun équipement n’est proposé en mise à disposition pour le moment.</p> : null}
            <ul className="grid list-none grid-cols-1 gap-4 p-0 md:grid-cols-2 xl:grid-cols-3">
              {offres.map((o) => (
                <li key={o.defaultCode} className="ec-card flex flex-col gap-3" aria-label={`${o.marque} ${o.nom}${o.configuration ? ` (${o.configuration})` : ""}`}>
                  <div>
                    <p className="text-small text-muted">{o.marque}</p>
                    <h3 className="text-h3 font-semibold">
                      {o.nom}
                      {o.configuration ? <span className="block text-body font-normal text-muted">{o.configuration}</span> : null}
                    </h3>
                  </div>
                  {location ? (
                    <p className={o.lendemain ? "font-semibold text-ink" : ""}>
                      {o.lendemain ? `Livraison prévue demain, ${libelleJour(o.premiereDate)}` : `Première livraison possible : ${libelleJour(o.premiereDate)}`}
                    </p>
                  ) : null}
                  <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1">
                    <dt>Premier mois</dt>
                    <dd className="text-right">
                      <Prix ht={o.premierMoisHt} ttc={o.premierMoisTtc} />
                    </dd>
                    <dt>Mois suivants</dt>
                    <dd className="text-right">
                      <Prix ht={o.moisSuivantsHt} ttc={o.moisSuivantsTtc} periode="/ mois" />
                    </dd>
                  </dl>
                  {o.contenuPack.length ? (
                    <ul className="list-disc pl-5 text-small">
                      {o.contenuPack.map((c) => (
                        <li key={c}>{c}</li>
                      ))}
                    </ul>
                  ) : null}
                  <p className="text-small text-muted">Sans engagement : résiliable à tout moment depuis votre compte.</p>
                  {location ? (
                    <Link href={o.chemin} className="ec-btn ec-btn--primary mt-auto self-start" aria-label={`Choisir ${o.nom}${o.configuration ? ` (${o.configuration})` : ""}`}>
                      Choisir
                    </Link>
                  ) : (
                    <div className="mt-auto flex flex-col gap-2">
                      <BoutonDemandeDevis
                        sujet="location"
                        article={{ nom: `${o.nom}${o.configuration ? ` (${o.configuration})` : ""}`, reference: o.defaultCode }}
                        identifiant={`mad-${o.defaultCode}`}
                      />
                      <Link href={o.chemin} className="inline-flex min-h-11 items-center self-start font-medium">
                        Voir la fiche
                      </Link>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </section>
          <AppelContact motif="Mise à disposition" libelle="Une question ? Nous contacter" />
        </>
      }
    />
  );
}
