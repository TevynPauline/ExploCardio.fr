import type { Metadata } from "next";
import { SiteIndisponible } from "@/ui/SiteIndisponible";

// Page servie par le proxy quand la base de données ne répond pas : rien n'y lit la base.
export const metadata: Metadata = {
  title: "Site momentanément indisponible",
  robots: { index: false, follow: false },
};
export const dynamic = "force-static";

export default function Indisponible() {
  return (
    <main id="contenu">
      <SiteIndisponible />
    </main>
  );
}
