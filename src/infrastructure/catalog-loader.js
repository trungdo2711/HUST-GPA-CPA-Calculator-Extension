// Layer: Infrastructure — Lazy-Loaded Singleton CSV Course Catalog Loader
// Depends ONLY on domain/constants.js and domain/course-index.js.

(function (root) {
  'use strict';

  const C = root.__hustGpa.domain.constants;
  const courseIndex = root.__hustGpa.domain.courseIndex;

  function createCatalogLoaderAdapter(customFetcher) {
    let cachedCatalog = null;
    let loadPromise = null;

    function resolveUrl() {
      if (typeof chrome !== 'undefined' && chrome.runtime && typeof chrome.runtime.getURL === 'function') {
        return chrome.runtime.getURL(C.CSV_PATH);
      }
      return C.CSV_PATH;
    }

    function loadCatalog() {
      if (cachedCatalog) return Promise.resolve(cachedCatalog);
      if (loadPromise) return loadPromise;

      const fetchText = customFetcher
        ? customFetcher
        : () =>
            fetch(resolveUrl()).then((r) => {
              if (!r.ok) throw new Error('HTTP ' + r.status);
              return r.text();
            });

      loadPromise = fetchText()
        .then((csvText) => {
          cachedCatalog = courseIndex.buildCourseCatalog(csvText);
          return cachedCatalog;
        })
        .catch((err) => {
          loadPromise = null;
          throw err;
        });

      return loadPromise;
    }

    function getCachedCatalog() {
      return cachedCatalog;
    }

    function preloadFromCsvText(csvText) {
      cachedCatalog = courseIndex.buildCourseCatalog(csvText);
      loadPromise = Promise.resolve(cachedCatalog);
      return cachedCatalog;
    }

    return Object.freeze({
      loadCatalog,
      getCachedCatalog,
      preloadFromCsvText,
    });
  }

  root.__hustGpa.infrastructure = root.__hustGpa.infrastructure || {};
  root.__hustGpa.infrastructure.catalogLoader = Object.freeze({
    createCatalogLoaderAdapter,
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
