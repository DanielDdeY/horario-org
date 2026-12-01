/* Controlador del portal docente: une el modelo, las pestañas y las vistas. */
(function (NS) {
  const { Dom, Components } = NS;

  class PortalController {
    /** @param ui elementos del DOM  @param notifier { notify(msg) }  @param confirmFn (msg) => boolean */
    constructor({ model, ui, notifier, confirmFn = (o) => NS.Modal.confirm(o) }) {
      Object.assign(this, { model, ui, notifier, confirmFn });
      this.tabs = NS.PortalTabs.create(model);
      this.tab = this.tabs[0];

      this.profile = new NS.ProfileView({ model, ...ui.profile });
      this.courses = new NS.CourseSelector({
        model, ...ui.courses, onToggle: (code) => { model.toggleCourse(code); this.afterEdit(); },
      });
      this.painter = new NS.AvailabilityPainter({
        tbody: ui.grid.tbody, model,
        paintCell: (td) => this.tab.paintCell(td),
        onEdit: () => this.afterEdit(),
        isEnabled: () => this.tab.editable,
      });
      this.renderFillMenu();
      this.bind();
    }

    bind() {
      const { ui, model } = this;
      Dom.on(ui.toolbar.fillMenu, "click", "[data-fill]", (_, btn) => {
        const preset = NS.FILL_PRESETS.find((p) => p.id === btn.dataset.fill);
        model.replacePicked(preset.apply(model.picked, model.approved));
        btn.closest("details").open = false;
        this.tab.renderBody(ui.grid);
        this.afterEdit();
      });
      ui.tabButtons.forEach((b) =>
        b.addEventListener("click", () => {
          this.tab = this.tabs.find((t) => t.id === b.dataset.tab);
          this.renderTab();
          this.renderBanner();
          this.renderTotals();
        }),
      );
      ui.note.addEventListener("input", () => { model.setNote(ui.note.value); this.afterEdit(); });
      ui.send.addEventListener("click", () => this.send());
      ui.discard.addEventListener("click", () => {
        model.discardDraft();
        this.renderAll();
        this.notifier.notify("Se descartaron los cambios.");
      });
      Dom.on(ui.grid.history, "click", "[data-withdraw]", async (_, btn) => {
        const ok = await this.confirmFn({ title: "¿Retirar esta propuesta?", message: "Coordinación ya no la verá. Podrás enviar una nueva cuando quieras.", confirmLabel: "Retirar propuesta" });
        if (!ok) return;
        model.withdraw(btn.dataset.withdraw);
        this.renderAll();
        this.notifier.notify("Propuesta retirada.");
      });
      ui.profile.viewAsEl.addEventListener("change", () => {
        model.selectProfessor(ui.profile.viewAsEl.value);
        this.courses.resetFilter();
        this.renderAll();
        this.notifier.notify(`Ahora ves el portal como ${model.me.name}.`);
      });
    }

    renderFillMenu() {
      this.ui.toolbar.fillMenu.innerHTML = NS.FILL_PRESETS
        .map((p) => `<button type="button" data-fill="${p.id}"${p.tone ? ` class="${p.tone}"` : ""}>${NS.Format.esc(p.label)}</button>`)
        .join("");
    }

    async send() {
      const { model, notifier } = this;
      if (!model.picked.size) return notifier.notify("Marca al menos un bloque de disponibilidad antes de enviar.");
      if (!model.chosen.size) {
        const ok = await this.confirmFn({ title: "No elegiste ningún curso", message: "¿Quieres enviar solo tu disponibilidad? Coordinación no sabrá qué cursos puedes dictar.", confirmLabel: "Enviar solo disponibilidad", tone: "info" });
        if (!ok) return;
      }
      const { updated } = model.submit();
      this.renderAll();
      notifier.notify(
        updated
          ? "✅ Propuesta actualizada. Coordinación verá la nueva versión."
          : "✅ Propuesta enviada a coordinación. Te avisaremos cuando la revisen.",
      );
    }

    // ── Dibujo ─────────────────────────────────────────────────────────────
    renderTab() {
      const { ui, tab } = this;
      Components.setPressed(ui.tabButtons, (b) => b.dataset.tab === tab.id);
      ui.title.textContent = tab.title;
      ui.subtitle.textContent = tab.subtitle;
      ui.grid.table.hidden = !tab.usesGrid;
      ui.grid.history.hidden = tab.usesGrid;
      ui.toolbar.root.hidden = !tab.showsToolbar;
      ui.submitBar.hidden = !tab.showsSubmitBar;
      ui.banner.hidden = !tab.showsBanner;
      tab.renderBody(ui.grid);
    }
    renderBanner() { this.ui.banner.innerHTML = this.tab.bannerHtml(); }
    renderTotals() {
      const [[a, aLabel], [b, bLabel]] = this.tab.totals();
      const { totals } = this.ui;
      totals.a.textContent = a; totals.aLabel.textContent = aLabel;
      totals.b.textContent = b; totals.bLabel.textContent = bLabel;
    }
    renderSendState() {
      const { model, ui } = this;
      ui.send.disabled = !model.isDraft;
      ui.send.textContent = model.pending ? (model.isDraft ? "Actualizar propuesta" : "Propuesta enviada") : "Enviar propuesta";
      ui.send.title = model.isDraft ? "" : "Haz algún cambio en tu disponibilidad o en tus cursos para enviar";
      ui.discard.hidden = !model.isDraft;
    }
    renderAll() {
      this.ui.note.value = this.model.note;
      this.profile.render();
      this.courses.render();
      this.renderTab();
      this.renderBanner();
      this.renderTotals();
      this.renderSendState();
    }
    afterEdit() {
      this.model.persistDraft();
      this.renderBanner();
      this.renderTotals();
      this.renderSendState();
      this.profile.renderSheet();
    }
  }
  NS.PortalController = PortalController;
})(window.HorarioUTP);
