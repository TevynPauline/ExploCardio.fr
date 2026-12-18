import { EMAIL_SECOURS, lienTelephone, telephoneSecours } from "@/lib/contact-secours";
import { Kicker } from "./Kicker";
import { Logo } from "./Logo";

/**
 * Site momentanément indisponible (panne de l'hébergeur ou de la base de données) : aucune
 * donnée lue, seulement le logo et les coordonnées de secours pour commander ou être aidé.
 */
export function SiteIndisponible() {
  const telephone = telephoneSecours();
  return (
    <div className="mx-auto flex max-w-page flex-col gap-6 px-4 py-16">
      <Logo />
      <Kicker>Site momentanément indisponible</Kicker>
      <h1 className="text-display font-light">Le site revient dans un instant</h1>
      <p>
        Notre hébergeur rencontre un incident technique. Vos données et vos commandes sont en
        sécurité. Réessayez dans quelques minutes.
      </p>
      <p>Pour une commande ou une question urgente, notre équipe reste joignable :</p>
      <ul className="flex flex-wrap gap-2">
        {telephone ? (
          <li>
            <a href={lienTelephone(telephone)} className="ec-btn ec-btn--primary">
              Appeler le {telephone}
            </a>
          </li>
        ) : null}
        <li>
          <a
            href={`mailto:${EMAIL_SECOURS}`}
            className={telephone ? "ec-btn ec-btn--secondary" : "ec-btn ec-btn--primary"}
          >
            Écrire à {EMAIL_SECOURS}
          </a>
        </li>
      </ul>
    </div>
  );
}
