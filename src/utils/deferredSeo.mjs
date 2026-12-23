/**
 * Defer the large route-SEO vocabulary until after the Vue shell can mount.
 * Pre-rendered HTML keeps its original meta tags before this module arrives.
 * Only the latest successfully navigated route may mutate the document.
 */
export function createDeferredSeoScheduler(loadSeo, getCurrentFullPath, onError = () => {}) {
  if (typeof loadSeo !== "function" || typeof getCurrentFullPath !== "function") {
    throw new TypeError("deferred-seo-requires-functions");
  }
  let latestRequest = 0;
  let modulePromise = null;

  return (route) => {
    const request = ++latestRequest;
    if (!modulePromise) {
      modulePromise = Promise.resolve()
        .then(loadSeo)
        .catch((error) => {
          modulePromise = null; // A later navigation may retry a failed chunk.
          throw error;
        });
    }
    return modulePromise
      .then((module) => {
        if (
          latestRequest !== request ||
          !route ||
          getCurrentFullPath() !== route.fullPath
        ) {
          return false;
        }
        if (typeof module?.applySeoMeta !== "function") {
          throw new TypeError("deferred-seo-module-invalid");
        }
        module.applySeoMeta(route);
        return true;
      })
      .catch((error) => {
        onError(error);
        return false;
      });
  };
}
