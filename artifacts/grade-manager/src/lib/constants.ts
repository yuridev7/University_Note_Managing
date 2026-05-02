export const CYCLE_LABELS: Record<string, string> = {
  licence: "Licence",
  master: "Master",
};

export const TYPE_LABELS: Record<string, string> = {
  jour: "Cours du Jour",
  soir: "Cours du Soir",
};

export const NIVEAU_LABELS: Record<string, string> = {
  L1: "Licence 1ère Année",
  L2: "Licence 2ème Année",
  L3: "Licence 3ème Année",
  M1: "Master 1ère Année",
  M2: "Master 2ème Année",
};

export const NIVEAU_SHORT: Record<string, string> = {
  L1: "L1",
  L2: "L2",
  L3: "L3",
  M1: "M1",
  M2: "M2",
};

export const LICENCE_NIVEAUX = ["L1", "L2", "L3"] as const;
export const MASTER_NIVEAUX = ["M1", "M2"] as const;

export function getNiveauxForCycle(cycle: string): string[] {
  if (cycle === "licence") return [...LICENCE_NIVEAUX];
  if (cycle === "master") return [...MASTER_NIVEAUX];
  return [...LICENCE_NIVEAUX, ...MASTER_NIVEAUX];
}

export function getCycleFromNiveau(niveau: string): "licence" | "master" {
  return niveau.startsWith("L") ? "licence" : "master";
}

export const PARCOURS_SUGGESTIONS = [
  "CCA",
  "Économie",
  "Gestion",
  "Finance",
  "Droit",
  "Marketing",
  "Informatique de Gestion",
  "Banque & Finance",
  "Commerce International",
];

export const PARCOURS_LABELS: Record<string, string> = {
  CCA: "CCA — Comptabilité, Contrôle, Audit",
  "Économie": "Économie",
  "Gestion": "Gestion",
  "Finance": "Finance",
  "Droit": "Droit",
  "Marketing": "Marketing",
  "Informatique de Gestion": "Informatique de Gestion",
  "Banque & Finance": "Banque & Finance",
  "Commerce International": "Commerce International",
};
