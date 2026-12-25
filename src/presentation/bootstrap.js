// Layer: Presentation — Composition Root & Lifecycle Bootstrapper
// Wires Infrastructure Adapters -> Application Store/Controllers -> Presentation Views.

(function (root) {
  'use strict';

  const HG = root.__hustGpa;
  const infra = HG.infrastructure;
  const appLayer = HG.application;
  const uiLayer = HG.presentation;

  function createExtensionRuntime(overrides = {}) {
    const sessionStorageAdapter =
      overrides.sessionStorageAdapter || infra.storageAdapter.createSessionStorageAdapter();
    const localStorageAdapter =
      overrides.localStorageAdapter || infra.storageAdapter.createLocalStorageAdapter();
    const jsonFileAdapter =
      overrides.jsonFileAdapter || infra.storageAdapter.createJsonFileAdapter();
    const scraper = overrides.scraper || infra.qldtScraper.createQldtScraperAdapter();
    const catalogLoader = overrides.catalogLoader || infra.catalogLoader.createCatalogLoaderAdapter();
    const exportAdapter = overrides.exportAdapter || infra.exportAdapter.createExportAdapter();

    const store = appLayer.stateStore.createStateStore({
      sessionStorageAdapter,
      localStorageAdapter,
    });

    const app = appLayer.controllers.createAppControllers({
      store,
      scraper,
      catalogLoader,
      jsonFileAdapter,
      exportAdapter,
    });

    const charts = uiLayer.charts;
    const calcTab = uiLayer.calcTab.createCalcTabView(app, charts);
    const lookupTab = uiLayer.lookupTab.createLookupTabView(app);
    const miTab = uiLayer.miTab.createMiTabView(app);
    const plannerTab = uiLayer.plannerTab.createPlannerTabView(app);
    const modalShell = uiLayer.modalShell.createModalShell(app, {
      charts,
      calcTab,
      lookupTab,
      miTab,
      plannerTab,
    });

    let activeObserver = null;

    function init() {
      if (document.getElementById('hust-gpa-fab')) return;
      if (scraper.findTranscriptTable()) {
        modalShell.buildFloatingButton();
        return;
      }
      if (activeObserver) activeObserver.disconnect();
      activeObserver = new MutationObserver(() => {
        if (scraper.findTranscriptTable()) {
          modalShell.buildFloatingButton();
          activeObserver.disconnect();
          activeObserver = null;
        }
      });
      if (document.body) {
        activeObserver.observe(document.body, { childList: true, subtree: true });
      }
    }

    return Object.freeze({
      app,
      store,
      scraper,
      catalogLoader,
      modalShell,
      init,
    });
  }

  HG.createExtensionRuntime = createExtensionRuntime;

  // Auto-bootstrap inside live Chrome extension page (skipped during unit test harness via flag)
  if (typeof document !== 'undefined' && !root.__HUST_GPA_DISABLE_AUTOBOOT__) {
    const runtime = createExtensionRuntime();
    HG.runtime = runtime;
    // Convenient DevTools debug shortcuts
    HG.change = HG.domain.scoring.change;
    HG.convertScale4To10 = HG.domain.scoring.convertScale4To10;
    HG.openModal = runtime.modalShell.openModal;
    runtime.init();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
