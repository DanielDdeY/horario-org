/* Raíz de composición del portal de administración: crea las piezas y las conecta. */
document.addEventListener("DOMContentLoaded", () => {
  const NS = window.HorarioUTP;
  const { Dom, config } = NS;
  const $ = (sel, root) => Dom.$(sel, root);

  // Infraestructura y dominio
  const local = new NS.BrowserStorage("localStorage");
  const session = new NS.BrowserStorage("sessionStorage");
  const store = new NS.StateStore(new NS.StateRepository(local, config.STATE_KEY), NS.createSeedState);
  store.load();
  const queries = new NS.CatalogQueries(store);
  const schedule = new NS.ScheduleService(store, queries);
  const catalog = new NS.CatalogService(store, queries, schedule);
  const proposals = new NS.ProposalService(store, queries, schedule);
  const toast = new NS.Toast({ id: "adminToastMsg" });
  const access = new NS.AccessControl({ storage: local, key: config.LOCAL_KEYS.adminRole, notifier: toast });
  access.apply();
  const insights = new NS.CycleInsights({ queries, schedule, proposals });

  // Planificador
  const planner = new NS.PlannerController({
    queries, schedule, notifier: toast, access,
    ui: {
      list: {
        listEl: $("#professorsList"), searchEl: $("#searchProfInput"),
        chipsEl: $("#facultyChips"), countEl: $("#totalProfsCountBadge"),
      },
      panel: { sheetEl: $("#activeProfDetails"), bannerEl: $("#currentProfAvailabilityBanner"), poolEl: $("#draggableCoursesContainer") },
      board: { table: $("#adminScheduleTable"), dailyEl: $("#dailySessions") },
      controls: {
        dayButtons: Dom.$$(".day-switch button"), clearBtn: $("#btnClearAdminTable"),
        autoBtn: $("#btnAutoGenerateSchedule"), boardRoot: $(".admin-main-area"),
      },
      totals: { slots: $("#assignedSlotsCountBadge"), hours: $("#assignedHoursCountBadge"), conflicts: $("#conflictCountBadge") },
    },
  });
  new NS.SidebarSplitter({
    sidebar: $(".admin-sidebar"), header: $(".admin-sidebar-header"),
    divider: $(".splitter"), list: $("#professorsList"), storage: local,
  });

  const pending = new NS.PendingIndicator({ countEl: $("#pendingCount"), notifEl: $("#notifProposals"), proposals });

  // Módulos
  const catalogView = new NS.CatalogView({
    root: $("#viewCatalog"), catalog, queries, notifier: toast, access,
    onChange: () => pending.render(),
    onReset: () => {
      store.reset();
      planner.activeId = queries.professors[0]?.id ?? null;
      catalogView.facultyFilter = "todas";
      pending.render();
      catalogView.render();
      toast.notify("Datos de demostración restaurados.");
    },
  });
  const router = new NS.ModuleRouter({
    buttons: Dom.$$("[data-module]"), storage: session, key: config.SESSION_KEYS.adminModule, defaultId: "home",
    modules: [
      { id: "home", element: $("#viewHome"), activate: () => homeView.render() },
      { id: "mof", element: $("#viewMof"), activate: () => mofView.render() },
      { id: "planner", element: $(".admin-workspace"), activate: () => planner.renderAll() },
      { id: "catalog", element: $("#viewCatalog"), activate: () => catalogView.render() },
      { id: "proposals", element: $("#viewProposals"), activate: () => proposalsView.render() },
    ],
  });
  const proposalsView = new NS.ProposalsView({
    root: $("#viewProposals"), proposals, queries, notifier: toast, access,
    onDecision: () => pending.render(),
    onOpenPlanner: (profId) => { planner.activeId = profId; router.show("planner"); },
  });

  const openPlannerFor = (profId) => {
    if (profId) planner.activeId = profId;
    router.show("planner");
    window.scrollTo({ top: 0 });
  };
  const homeView = new NS.HomeView({
    root: $("#viewHome"), insights, access,
    onNavigate: (moduleId, { profId }) => (moduleId === "planner" ? openPlannerFor(profId) : router.show(moduleId)),
  });
  const mofView = new NS.MofView({ root: $("#viewMof"), access, onUseRole: (id) => access.setRole(id) });

  // Rol activo: textos de la barra superior y del perfil (el rol se cambia desde "Roles y funciones")
  const paintRole = (role) => {
    $("#rolePill").textContent = role.short;
    $("#profileBtn").textContent = role.initials;
    $("#profileInitials").textContent = role.initials;
    $("#profileRoleName").textContent = role.name;
    $("#profileReports").textContent = `Depende de: ${role.reportsTo}`;
    $("#profileMission").textContent = role.mission;
  };
  access.onChange((role) => {
    paintRole(role);
    router.refreshCurrent();
    toast.notify(`Ahora usas la demo como ${role.name}.`);
  });
  paintRole(access.role);

  // Barra superior y sesión
  const menus = new NS.NavMenus([
    [$("#profileBtn"), $("#profileDropdown")],
    [$("#notifBtn"), $("#notifDropdown")],
  ]);
  $("#profileMofBtn").addEventListener("click", () => menus.close());
  new NS.SessionGate({
    storage: session, key: config.SESSION_KEYS.adminSignedOut,
    navbar: $(".navbar"), signedOutPanel: $(".signed-out"), menus, focusOnReturn: $("#profileBtn"),
    onChange: (out) => router.setHidden(out),
  }).apply();

  // Cambios hechos desde otra pestaña (p. ej. un docente envía una propuesta)
  NS.onExternalChange(config.STATE_KEY, (raw) => {
    const before = proposals.pendingCount();
    if (!store.replaceFromRaw(raw)) return;
    pending.render();
    router.refreshCurrent();
    if (proposals.pendingCount() > before) toast.notify("📨 Llegó una nueva propuesta docente.");
  });

  pending.render();
  router.restore();
});
