"use client";

import { useState } from "react";
import { photosPourChoix } from "@/domaine/catalogue/variantes";
import type { PhotoProduit as Photo } from "@/domaine/catalogue/publication";
import { cx } from "../cx";
import { PhotoProduit } from "./PhotoProduit";
import { useVarianteAffichee } from "./varianteAffichee";

/** Galerie de la fiche (FR-010, FR-042) : photo principale et vignettes utilisables au clavier. */
export function Galerie({ photos: toutes, nom, attributsInitiaux = {} }: { photos: Photo[]; nom: string; attributsInitiaux?: Record<string, string> }) {
  // F29 (FR-029) : photos de la valeur choisie d'abord, puis photos communes.
  const attributs = useVarianteAffichee() ?? attributsInitiaux;
  const photos = photosPourChoix(toutes, attributs);
  const cle = JSON.stringify(attributs);
  const [choix, setChoix] = useState({ cle, i: 0 });
  // Autre variante : retour à la première photo.
  const actuelle = choix.cle === cle ? choix.i : 0;
  const setActuelle = (i: number) => setChoix({ cle, i });
  const photo = photos[actuelle] ?? null;
  return (
    <div className="flex flex-col gap-3">
      <PhotoProduit photo={photo} nom={nom} prioritaire />
      {photos.length > 1 ? (
        <ul className="flex list-none flex-wrap gap-2 p-0" aria-label="Photos du produit">
          {photos.map((p, i) => (
            <li key={p.chemin}>
              <button
                type="button"
                onClick={() => setActuelle(i)}
                aria-pressed={i === actuelle}
                aria-label={`Photo ${i + 1} sur ${photos.length} : ${p.texteRemplacement}`}
                className={cx("size-16 overflow-hidden rounded-sm border-2 bg-bg p-0", i === actuelle ? "border-action" : "border-line")}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- vignette décorative, déjà nommée par le bouton */}
                <img src={p.chemin} alt="" className="size-full object-contain" loading="lazy" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
