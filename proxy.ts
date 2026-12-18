import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_ACCES, cookieValide } from "@/lib/demo/acces";
import { CHEMIN_PAGE_ATTENTE, estHotePageAttente, estRessourcePageAttente } from "@/lib/page-attente";
import { COOKIE_ACTIVITE, COOKIES_SESSION, delaiInactivite, derniereActivite, estInactive, valeurActivite } from "@/lib/inactivite";

// Site de démonstration (US8, FR-034, FR-035) : aucune page n'est accessible sans le mot de
// passe de démonstration, et aucune réponse n'est indexable.
// Restent accessibles sans mot de passe : la page d'accès, le gestionnaire des événements de
// paiement (protégé par sa signature), les logos servis aux emails, robots.txt et les polices.
// F16 : les photos du back-office aussi (nom aléatoire de 24 caractères, images seulement) :
// l'optimiseur d'images de Next.js les lit par une requête interne, sans le cookie d'accès.
// Les documents PDF et les vidéos restent protégés.

const LIBRES = [
  /^\/demo\/acces$/,
  /^\/indisponible$/,
  /^\/api\/evenements\/paiement$/,
  /^\/marque\//,
  /^\/robots\.txt$/,
  /^\/fonts\//,
  /^\/stockage\/(produits|vignettes|marques|actualites|aide)\/[0-9a-f]{24}\.(png|jpg|webp)$/,
];

/**
 * Back-office (F13, D5) : une session de l'équipe inactive au-delà du délai est fermée ; sinon
 * l'heure d'activité est renouvelée.
 */
async function activiteEquipe(requete: NextRequest, reponse: NextResponse): Promise<NextResponse> {
  const { pathname, search } = requete.nextUrl;
  if (!pathname.startsWith("/admin")) return reponse;
  const session = COOKIES_SESSION.map((n) => requete.cookies.get(n)?.value).find(Boolean);
  if (!session) return reponse;
  const maintenant = Date.now();
  if (estInactive(derniereActivite(requete.cookies.get(COOKIE_ACTIVITE)?.value, session), maintenant, await delaiInactivite())) {
    const fin = new URL("/api/inactivite", requete.url);
    fin.searchParams.set("retour", `${pathname}${search}`);
    const redirection = NextResponse.redirect(fin);
    redirection.headers.set("X-Robots-Tag", "noindex, nofollow");
    return redirection;
  }
  reponse.cookies.set(COOKIE_ACTIVITE, valeurActivite(session, maintenant), { httpOnly: true, sameSite: "lax", secure: requete.nextUrl.protocol === "https:", path: "/", maxAge: 12 * 3600 });
  return reponse;
}

/**
 * Page d'attente (F17) : sur les adresses déclarées, « / » affiche la page d'attente, sans mot
 * de passe ; toute autre adresse y renvoie. Ni la démonstration, ni le back-office, ni l'API.
 * F21 (FR-001, FR-002) : « / », robots.txt et le plan du site sont indexables ; les autres
 * adresses renvoient définitivement (308) vers « / », sans être indexées.
 */
function pageAttente(requete: NextRequest): NextResponse {
  const { pathname } = requete.nextUrl;
  if (estRessourcePageAttente(pathname)) return NextResponse.next();
  if (pathname === "/") return NextResponse.rewrite(new URL(CHEMIN_PAGE_ATTENTE, requete.url));
  const reponse = NextResponse.redirect(new URL("/", requete.url), 308);
  reponse.headers.set("X-Robots-Tag", "noindex, nofollow");
  return reponse;
}

/**
 * Base de données injoignable (panne de l'hébergeur) pendant un contrôle du proxy : page « site
 * momentanément indisponible » au lieu d'une erreur brute ; l'API répond 503.
 */
function indisponible(requete: NextRequest): NextResponse {
  const reponse = requete.nextUrl.pathname.startsWith("/api/")
    ? NextResponse.json({ erreur: "Site momentanément indisponible." }, { status: 503, headers: { "Retry-After": "120" } })
    : NextResponse.rewrite(new URL("/indisponible", requete.url));
  reponse.headers.set("X-Robots-Tag", "noindex, nofollow");
  return reponse;
}

export async function proxy(requete: NextRequest) {
  if (estHotePageAttente(requete.headers.get("host"))) return pageAttente(requete);
  try {
    return await controler(requete);
  } catch (e) {
    console.error("[proxy] contrôle impossible, page d'indisponibilité servie", e);
    return indisponible(requete);
  }
}

async function controler(requete: NextRequest): Promise<NextResponse> {
  if (process.env.SITE_MODE === "prod") return activiteEquipe(requete, NextResponse.next());

  const { pathname, search } = requete.nextUrl;
  let reponse: NextResponse;
  if (LIBRES.some((r) => r.test(pathname)) || (await cookieValide(requete.cookies.get(COOKIE_ACCES)?.value))) {
    reponse = NextResponse.next();
  } else if (pathname.startsWith("/api/")) {
    reponse = NextResponse.json({ erreur: "Accès au site de démonstration requis." }, { status: 401 });
  } else {
    const acces = new URL("/demo/acces", requete.url);
    acces.searchParams.set("retour", `${pathname}${search}`);
    reponse = NextResponse.redirect(acces);
  }
  reponse.headers.set("X-Robots-Tag", "noindex, nofollow");
  return reponse.status === 200 ? activiteEquipe(requete, reponse) : reponse;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
