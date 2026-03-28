/** Stable id for a DM between two users (order-independent). */
export function dmKeyForUserPair(a: string, b: string): string {
  return [a, b].sort().join("_");
}
