import { afterEach, describe, expect, it, vi } from "vitest";
import { optionsDuGroupe } from "@/lib/db/pool";

// Groupes de connexions du site : jamais d'attente sans fin d'une connexion (panne recette 14/12/2026).

describe("optionsDuGroupe", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("borne l'attente d'une connexion et détecte les connexions mortes", () => {
    const o = optionsDuGroupe("postgres://exemple");
    expect(o).toMatchObject({
      connectionString: "postgres://exemple",
      connectionTimeoutMillis: 10_000,
      keepAlive: true,
    });
    expect(o.idleTimeoutMillis).toBeGreaterThan(0);
  });

  it("garde la taille réglée par DB_POOL_MAX", () => {
    vi.stubEnv("DB_POOL_MAX", "7");
    expect(optionsDuGroupe("postgres://exemple").max).toBe(7);
  });
});
