/** Whether the full loader plays this page-load (decided once at import time). */
export const loaderWillPlay = (() => {
  try {
    return !sessionStorage.getItem("ng-seen");
  } catch {
    return true;
  }
})();

export const markLoaderSeen = () => {
  try {
    sessionStorage.setItem("ng-seen", "1");
  } catch {
    /* private mode */
  }
};

/** Delay content entrances so they start as the loader wipes away. */
export const introDelay = () => (loaderWillPlay ? 2.0 : 0.45);
