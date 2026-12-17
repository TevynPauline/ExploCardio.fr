"use client";

import { useId } from "react";
import { menusVariantes, varianteApresChoix, type VarianteChoix } from "@/domaine/catalogue/variantes";

// Variantes en menus déroulants natifs (F29, lot D, FR-023 à FR-026 ; constitution 2.5.0) :
// un menu par caractéristique d'Odoo ; une valeur sans variante compatible avec les menus
// précédents reste visible, grisée et non sélectionnable.

export const NON_DISPONIBLE = "non disponible dans cette combinaison";

export function MenusVariantes({ variantes, code, defaut, onChoix }: { variantes: VarianteChoix[]; code: string; defaut: string; onChoix: (code: string) => void }) {
  const id = useId();
  const menus = menusVariantes(variantes, code, defaut);
  if (!menus.length) return null;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {menus.map((m, i) => (
        <div key={m.nom} className="flex flex-col gap-2">
          <label htmlFor={`${id}-${i}`} className="font-semibold text-ink">{m.nom}</label>
          {/* Flèche dessinée par le site, un peu en retrait du bord (la flèche native est collée à droite). */}
          <div className="relative">
            <select
              id={`${id}-${i}`}
              value={m.choisie}
              onChange={(e) => onChoix(varianteApresChoix(variantes, code, defaut, m.nom, e.target.value))}
              className="min-h-11 w-full appearance-none rounded-sm border border-muted bg-surface pr-11 pl-3 text-ink"
            >
              {m.valeurs.map((x) => (
                <option key={x.valeur} value={x.valeur} disabled={!x.possible}>
                  {x.possible ? x.valeur : `${x.valeur} — ${NON_DISPONIBLE}`}
                </option>
              ))}
            </select>
            <svg aria-hidden="true" viewBox="0 0 16 16" className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-ink">
              <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      ))}
    </div>
  );
}
