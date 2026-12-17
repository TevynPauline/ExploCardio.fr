import { montantsAffiches, type Tranche } from "@/domaine/catalogue/prix";
import { euros } from "@/lib/montants";
import { cx } from "../cx";

/**
 * Prix dégressifs (F29, FR-004) : une ligne par tranche de quantité, TTC d'abord et HT plus
 * discret (F22) ; la tranche de la quantité choisie est mise en avant.
 */
export function TableauPaliers({ tranches, active, tauxTva, parLot }: { tranches: Tranche[]; active: Tranche | null; tauxTva: number; parLot: boolean }) {
  const unite = parLot ? "le lot" : "l’unité";
  return (
    <table className="w-full border-collapse text-small">
      <caption className="mb-1 text-left font-semibold text-ink">Prix dégressifs</caption>
      <thead>
        <tr className="border-b border-line text-left text-muted">
          <th scope="col" className="py-1 pr-4 font-normal">Quantité{parLot ? " (lots)" : ""}</th>
          <th scope="col" className="py-1 font-normal">Prix {parLot ? "du lot" : "à l’unité"}</th>
        </tr>
      </thead>
      <tbody>
        {tranches.map((t) => {
          const { ttc, ht } = montantsAffiches({ ht: t.prixHt, tauxTva });
          const estActive = active?.de === t.de;
          return (
            <tr key={t.de} aria-current={estActive ? "true" : undefined} className={cx("border-b border-line last:border-0", estActive ? "bg-pale font-semibold" : "")}>
              <th scope="row" className={cx("py-2 pr-4 pl-2 text-left text-ink", estActive ? "font-semibold" : "font-normal")}>
                {t.a === null ? `${t.de} et plus` : t.a === t.de ? `${t.de}` : `${t.de} à ${t.a}`}
              </th>
              <td className="py-2 pr-2 text-ink">
                {euros(ttc)} TTC {/* Sur le fond pâle de la tranche active, le gris discret manquerait de contraste (WCAG AA). */}
                <span className={cx("font-normal", estActive ? "text-ink" : "text-muted")}>· {euros(ht)} HT</span>
                <span className="sr-only"> {unite}</span>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
