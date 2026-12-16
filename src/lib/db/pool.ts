// Taille des groupes de connexions PostgreSQL (une base Scalingo de petite taille n'accepte que
// quelques dizaines de connexions). Pendant `next build`, plusieurs processus pré-rendent les pages
// en parallèle : 2 connexions chacun suffisent. Réglable par DB_POOL_MAX.

export function tailleDuGroupe(): number {
  const reglee = Number.parseInt(process.env.DB_POOL_MAX ?? "", 10);
  if (Number.isInteger(reglee) && reglee > 0) return reglee;
  return process.env.NEXT_PHASE === "phase-production-build" ? 2 : 5;
}

/**
 * Réglages communs des groupes de connexions du site : une connexion introuvable en 10 s échoue
 * au lieu de bloquer la page indéfiniment ; les connexions inactives sont rendues au bout de 30 s
 * et les connexions mortes (coupure réseau, maintenance de la base) sont détectées.
 */
export function optionsDuGroupe(connectionString: string) {
  return {
    connectionString,
    max: tailleDuGroupe(),
    connectionTimeoutMillis: 10_000,
    idleTimeoutMillis: 30_000,
    keepAlive: true,
  };
}
