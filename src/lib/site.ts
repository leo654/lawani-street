/** Path prefix the site is served from ("" locally, "/lawani-street" on GitHub Pages). */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";

/** Public address of the live site, used for canonical and social links. */
export const SITE_URL = "https://leo654.github.io/lawani-street";

/** Absolute URL for a file in /public, including the base path. */
export function asset(path: string) {
  return `${BASE_PATH}/${path.replace(/^\//, "")}`;
}
