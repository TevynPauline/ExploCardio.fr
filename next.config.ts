import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Aucune ressource externe : polices et logos sont servis par le site (FR-042).
  poweredByHeader: false,
  reactStrictMode: true,
  typedRoutes: false,
  // Images du back-office : 2 Mo ; documents PDF : 10 Mo ; vidéos du centre d'aide : 50 Mo
  // (src/lib/stockage.ts). Actions réservées à l'équipe pour les gros fichiers.
  // Construction : 2 processus pour le pré-rendu (limite de connexions de la base, voir src/lib/db/pool.ts).
  experimental: { serverActions: { bodySizeLimit: "52mb" }, cpus: 2 },
  // Site de démonstration : aucune réponse indexable, fichiers statiques compris (FR-035).
  // F21 (FR-001) : sauf sur les adresses de la page d'attente, dont le proxy règle l'indexation.
  // F27 (FR-039) : l'ancienne page Hébergement est fondue dans « Informatique médicale ».
  async redirects() {
    return [
      { source: "/services/hebergement-donnees-sante", destination: "/informatique-medicale#hebergement", permanent: true },
      // F29 (FR-016) : l'ECG de repos n'est plus rangé sous Holter ECG ; les paramètres suivent.
      { source: "/holter-ecg/ecg-de-repos", destination: "/ecg-de-repos", permanent: true },
      { source: "/holter-ecg/ecg-de-repos/:slug", destination: "/ecg-de-repos/:slug", permanent: true },
    ];
  },
  async headers() {
    if (process.env.SITE_MODE === "prod") return [];
    const domaines = (process.env.DOMAINES_PAGE_ATTENTE ?? "")
      .split(",")
      .map((d) => d.trim().toLowerCase())
      .filter(Boolean)
      .map((d) => d.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    const horsAttente = domaines.length ? [{ type: "host" as const, value: `(?:${domaines.join("|")})` }] : [];
    return [{ source: "/:chemin*", missing: horsAttente, headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }];
  },
};

export default nextConfig;
