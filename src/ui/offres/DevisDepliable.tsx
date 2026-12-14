"use client";

import { useId, useState } from "react";
import { Button } from "../Button";
import { FormulaireDevis } from "../catalogue/FormulaireDevis";

type Prerempli = { nom: string; email: string; telephone: string; cabinet: string };

/** Bouton « Demander un devis » qui déplie le formulaire sur place (F28, contracts/offres.md). */
export function DevisDepliable({
  sujet,
  besoin,
  jeton,
  prerempli,
  prefixe,
  nomAccessible,
  variante,
}: {
  sujet: "location" | "cloud" | "financement";
  besoin: string;
  jeton: string;
  prerempli: Prerempli;
  prefixe: string;
  nomAccessible: string;
  variante: "primaire" | "secondaire";
}) {
  const [ouvert, setOuvert] = useState(false);
  const panneau = useId();
  return (
    <div className="flex flex-col gap-4">
      <div>
        <Button
          type="button"
          variante={variante === "primaire" ? "principal" : "secondaire"}
          aria-expanded={ouvert}
          aria-controls={panneau}
          aria-label={nomAccessible}
          onClick={() => setOuvert((o) => !o)}
        >
          Demander un devis
        </Button>
      </div>
      <div id={panneau} hidden={!ouvert} className="ec-card">
        {ouvert ? <FormulaireDevis jeton={jeton} prerempli={prerempli} sujet={sujet} besoin={besoin} prefixe={prefixe} /> : null}
      </div>
    </div>
  );
}
