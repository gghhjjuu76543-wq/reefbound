/** No adverts in the browser. */
export async function startAds() {}
export function betweenRuns(next: () => void) {
  next();
}
export async function privacyRequired(): Promise<boolean> {
  return false;
}
export function privacyOptions() {}
