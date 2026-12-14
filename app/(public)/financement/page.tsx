import type { Metadata } from "next";
import { AppelContact } from "@/ui/AppelContact";
import { TarifService } from "@/ui/catalogue/TarifService";
import { PagePresentation } from "@/ui/PagePresentation";
import { offreActive } from "@/domaine/offres";
import { BoutonDemandeDevis } from "@/ui/offres/BoutonDemandeDevis";

export const metadata: Metadata = { title: "Financement" };

// Le parcours de demande de financement arrive avec F04 : en attendant, formulaire de contact.
export default async function Financement() {
  // F28 : financement inactif → sur devis, sans tarif indicatif.
  if (!(await offreActive("financement"))) {
    return <PagePresentation texte="financement" surtitre="Services" apres={<BoutonDemandeDevis sujet="financement" identifiant="page-financement" />} />;
  }
  return <PagePresentation texte="financement" surtitre="Services" apres={
        <>
          <TarifService cle="financement" />
          <AppelContact motif="Financement" libelle="Demander mon financement" />
        </>
      } />;
}
