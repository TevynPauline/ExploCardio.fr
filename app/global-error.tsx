"use client";

import "./globals.css";
import { SiteIndisponible } from "@/ui/SiteIndisponible";

// Erreur au niveau de la mise en page (en-tête, pied de page) : c'est le cas d'une base de
// données injoignable. Page autonome, sans aucune donnée lue.
export default function ErreurGlobale() {
  return (
    <html lang="fr">
      <head>
        <title>Site momentanément indisponible — ExploCardio.fr</title>
        <meta name="robots" content="noindex, nofollow" />
      </head>
      <body>
        <main id="contenu">
          <SiteIndisponible />
        </main>
      </body>
    </html>
  );
}
