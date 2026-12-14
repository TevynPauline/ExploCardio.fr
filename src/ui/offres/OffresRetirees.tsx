import type { LigneRetiree } from "@/domaine/catalogue/panier";
import { lireNoms } from "@/domaine/catalogue/lecture";
import { BoutonDemandeDevis } from "./BoutonDemandeDevis";

/** F28 (FR-009) : lignes retirées du panier, leur offre étant passée sur devis. */
export async function OffresRetirees({ lignes }: { lignes: LigneRetiree[] }) {
  if (!lignes.length) return null;
  const noms = await lireNoms();
  return (
    <section role="status" aria-labelledby="titre-offres-retirees" className="ec-box--info flex flex-col gap-3 p-4">
      <h2 id="titre-offres-retirees" className="font-semibold text-ink">
        {lignes.length > 1 ? "Ces offres se demandent sur devis pour le moment" : "Cette offre se demande sur devis pour le moment"}
      </h2>
      <p>Nous les avons retirées de votre panier. Demandez un devis : nous vous répondons rapidement.</p>
      <ul className="flex flex-col gap-4">
        {lignes.map((l) => {
          const nom = noms[l.defaultCode]?.nom ?? l.defaultCode;
          return (
            <li key={`${l.sujet}-${l.defaultCode}`} className="flex flex-col gap-2">
              <span className="font-medium">{nom}</span>
              <BoutonDemandeDevis sujet={l.sujet} article={{ nom, reference: l.defaultCode }} identifiant={`retire-${l.defaultCode}`} variante="secondaire" />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
