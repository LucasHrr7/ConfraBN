/** A pessoa pediu ao aparelho para reduzir movimento. */
export function semMovimento(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
