"use client";

import Link from "next/link";
import { useState } from "react";
import type { VarianteFiche } from "@/domaine/catalogue/fiches";
import { prixPourQuantite, prixTexte, prixTtc, trancheActive, tranchesPaliers } from "@/domaine/catalogue/prix";
import { euros } from "@/lib/montants";
import { ChampQuantite } from "../ChampQuantite";
import { AjoutPanier } from "./AjoutPanier";
import { Disponibilite } from "./Disponibilite";
import { Prix } from "./Prix";
import { TableauPaliers } from "./TableauPaliers";

// Fiche consommable (F03, US3, FR-022 à FR-024) : conditionnement, quantité, prix unitaire et
// par lot, paliers dégressifs, total mis à jour sans rechargement, ajout rapide.
// F29 (lot A) : tableau des paliers, total à partir de 2, disponibilité dite une seule fois.

const classePilule =
  "flex min-h-11 cursor-pointer items-center rounded-pill border border-line bg-surface px-4 text-ink has-[:checked]:border-action has-[:checked]:bg-pale has-[:checked]:font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-action";

export function ChoixConditionnement({ nom, variantes, configInitiale }: { nom: string; variantes: VarianteFiche[]; configInitiale: string | null }) {
  const [code, setCode] = useState(variantes.some((v) => v.defaultCode === configInitiale) ? configInitiale! : variantes[0]!.defaultCode);
  const [saisie, setSaisie] = useState("1");
  const variante = variantes.find((v) => v.defaultCode === code) ?? variantes[0]!;
  const quantite = Math.min(999, Math.max(1, Math.trunc(Number(saisie)) || 1));
  const prix = prixPourQuantite(variante, quantite);
  const dispo = variante.achat;
  const parLot = variante.quantiteParLot > 1;
  const tranches = tranchesPaliers(variante);
  const sansPalierHt = variante.prixHt * quantite;

  return (
    <div className="flex flex-col gap-5">
      {variantes.length > 1 ? (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 font-semibold text-ink">Conditionnement</legend>
          <div className="flex flex-wrap gap-2">
            {variantes.map((v) => (
              <label key={v.defaultCode} className={classePilule}>
                <input type="radio" name="conditionnement" value={v.defaultCode} checked={code === v.defaultCode} onChange={() => setCode(v.defaultCode)} className="sr-only" />
                {v.configuration ?? "À l’unité"}
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}

      <div className="ec-card flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <Prix ht={variante.prixHt} tauxTva={variante.tauxTva} taille="grand" periode={parLot ? `le lot de ${variante.quantiteParLot}` : undefined} />
          {parLot ? <p className="text-small text-muted">Soit {prixTexte({ ht: Math.round(variante.prixHt / variante.quantiteParLot), tauxTva: variante.tauxTva }, { periode: "l’unité" })}.</p> : null}
          <p className="text-small text-muted">Réf. {variante.referenceFabricant ?? variante.defaultCode}</p>
        </div>
        {tranches.length ? <TableauPaliers tranches={tranches} active={trancheActive(tranches, quantite)} tauxTva={variante.tauxTva} parLot={parLot} /> : null}

        <ChampQuantite
          id={`quantite-${variante.defaultCode}`}
          libelle={`Quantité${parLot ? " (lots)" : ""}`}
          libelleArticle={variante.configuration ? `${nom} (${variante.configuration})` : nom}
          valeur={saisie}
          max={999}
          onChange={setSaisie}
        />
        {/* F29 (FR-002, FR-003, FR-005) : total seulement à partir de 2, économie si un palier s'applique. */}
        <div aria-live="polite" className="flex flex-col gap-1 empty:hidden" data-testid="total-consommable">
          {quantite > 1 ? (
            <>
              <p className="text-ink" data-prix-ttc={prixTtc(prix.totalHt, variante.tauxTva)}>
                Total pour {quantite}{parLot ? " lots" : ""} : <span className="font-semibold">{euros(prixTtc(prix.totalHt, variante.tauxTva))} TTC</span>
                {prix.palier && sansPalierHt > prix.totalHt ? <span className="text-muted"> au lieu de {euros(prixTtc(sansPalierHt, variante.tauxTva))}</span> : null}
              </p>
              <p className="text-small text-muted">soit {euros(prix.totalHt)} HT</p>
            </>
          ) : null}
        </div>
        <Disponibilite etat={dispo} />
        {dispo?.etat === "disponible" && variante.quantiteDisponible !== null && quantite > variante.quantiteDisponible ? (
          <p role="status" className="text-small text-ink">
            {variante.quantiteDisponible} disponible{variante.quantiteDisponible > 1 ? "s" : ""} immédiatement ;{" "}
            {variante.delaiReassortJours ? `le reste sous ${variante.delaiReassortJours} jours.` : "le reste n’est pas disponible pour le moment."}
          </p>
        ) : null}
        {dispo && dispo.etat !== "indisponible" ? (
          <AjoutPanier key={`${variante.defaultCode}-${quantite}`} defaultCode={variante.defaultCode} quantite={quantite} prixAffiche={prix.prixLotHt === variante.prixHt ? variante.prixHt : undefined} />
        ) : (
          <Link href="/qui-sommes-nous?motif=Information%20produit#contact" className="ec-btn ec-btn--secondary self-start">Nous contacter</Link>
        )}
      </div>
    </div>
  );
}
