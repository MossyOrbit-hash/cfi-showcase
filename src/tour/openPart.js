// After an update of the site, the files of the version before are gone. A page that was already open then asks for
// files that no longer exist, so it is loaded again, which brings the new version.

const KEY = "cfi-new-version";

/** Loads the page again, but not twice within half a minute. False means that nothing happens and the error has to be shown. */
export function reloadForNewVersion() {
  if (navigator.onLine === false) return false;
  try {
    if (Date.now() - Number(sessionStorage.getItem(KEY)) < 30000) return false;
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    return false; // without this note the page could reload for ever
  }
  window.location.reload();
  return true;
}

/** For React's lazy(): openPart(() => import("./Part")) */
export const openPart = (load) => () => load().catch((error) => {
  if (reloadForNewVersion()) return new Promise(() => {}); // stay as it is until the page is loaded again
  throw error;
});
