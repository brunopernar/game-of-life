// Odds are handled as whole units of 0.000000000001, so 1 (certain survival) is a trillion units.
export const UNITS = 1_000_000_000_000;

/** Converts odds (0.000000000001 to 1) to units, or returns null if they are not valid. */
export function toUnits(odds: unknown): number | null {
  if (typeof odds !== "number" || !(odds >= 1 / UNITS && odds <= 1)) return null;
  return Math.round(odds * UNITS);
}

/** roll is a whole number from 0 to UNITS - 1. */
export const survives = (units: number, roll: number) => roll < units;

export const multiplier = (units: number) => UNITS / units;
