/**
 * Tiny className combiner. Filters falsy values and joins with a space.
 * Keeps the bundle dependency-free (no clsx/tailwind-merge needed for our scale).
 */
export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ')
}
