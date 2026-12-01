/* Raíz de composición del portal docente. */
document.addEventListener("DOMContentLoaded", () => {
  const NS = window.HorarioUTP;
  const { Dom, config } = NS;
  const $ = (sel, root) => Dom.$(sel, root);

  const local = new NS.BrowserStorage("localStorage");
  const session = new NS.BrowserStorage("sessionStorage");
  const store = new NS.StateStore(new NS.StateRepository(local, config.STATE_KEY), NS.createSeedState);
  store.load();
  const queries = new NS.CatalogQueries(store);
  const schedule = new NS.ScheduleService(store, queries);
  const proposals = new NS.ProposalService(store, queries, schedule);
  const toast = new NS.Toast({ id: "profToastMsg" });

  const model = new NS.PortalModel({ queries, schedule, proposals, drafts: new NS.DraftRepository(local), preferences: local });
  const portal = new NS.PortalController({
    model, notifier: toast,
    ui: {
      profile: {
        sheetEl: $("#profSheet"), avatarEl: $("#profileBtn"), profileMenuEl: $("#profileDropdown"),
        viewAsEl: $("#viewAsSelect"), notifMenuEl: $("#notifDropdown"), notifDotEl: $("#notifDot"),
      },
      courses: { chipsEl: $("#courseChips"), listEl: $("#courseList"), countEl: $("#chosenCount") },
      grid: { table: $("#profTable"), tbody: $("#profTableBody"), history: $("#historyView") },
      toolbar: { root: $("#availToolbar"), fillMenu: $("#fillMenu") },
      tabButtons: Dom.$$(".day-switch button"),
      title: $("#mainTitle"), subtitle: $("#mainSub"), banner: $("#profBanner"),
      totals: { a: $("#totA"), aLabel: $("#totALabel"), b: $("#totB"), bLabel: $("#totBLabel") },
      note: $("#noteInput"), send: $("#btnSend"), discard: $("#btnDiscard"), submitBar: $("#submitBar"),
    },
  });

  const menus = new NS.NavMenus([
    [$("#profileBtn"), $("#profileDropdown")],
    [$("#notifBtn"), $("#notifDropdown")],
  ]);
  const workspace = $(".admin-workspace");
  const gate = new NS.SessionGate({
    storage: session, key: config.SESSION_KEYS.profSignedOut,
    navbar: $(".navbar"), signedOutPanel: $(".signed-out"), menus, focusOnReturn: $("#profileBtn"),
    onChange: (out) => { workspace.hidden = out; },
  });

  // Coordinación pudo decidir sobre una propuesta desde otra pestaña
  NS.onExternalChange(config.STATE_KEY, (raw) => {
    const statuses = () => proposals.ofProfessor(model.me.id).map((p) => p.status).join();
    const before = statuses();
    if (!store.replaceFromRaw(raw)) return;
    model.refreshFromStore();
    portal.renderAll();
    if (before !== statuses()) toast.notify("Coordinación actualizó el estado de tus propuestas.");
  });

  portal.renderAll();
  gate.apply();
});
