import { PET_LABELS, SKILL_LABELS, type VisitView } from './models';

/* Short labels for what matters when choosing a cleaner: pets and required skills. */
export function visitTags(visit: VisitView): string[] {
  return [
    ...visit.customer.pets.map((p) => PET_LABELS[p]),
    ...visit.requiredSkills.map((s) => `vaatii: ${SKILL_LABELS[s]}`),
  ];
}

/** 3 -> '+3', 0 -> '0' */
export function formatPoints(points: number): string {
  return points > 0 ? `+${points}` : String(points);
}