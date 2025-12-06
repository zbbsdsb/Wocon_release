export function computeNewScore(current: number, rating: number): number {
  const x = Math.max(1, Math.min(5, Math.round(rating)))
  const M = x - 3
  const next = current + M
  return Math.max(0, Math.min(100, Math.round(next)))
}
