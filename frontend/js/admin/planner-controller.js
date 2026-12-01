/* Módulo "Planificador": coordina lista de docentes, panel, cuadrícula, filtros y arrastre. */
(function (NS) {
  const { Slots, Components, Dom, Format } = NS;
  const { DAY_LONG } = NS.config;

  class PlannerController {
    /**
     * @param ui        referencias a los elementos del DOM de este módulo
     * @param queries   CatalogQueries     @param schedule ScheduleService
     * @param notifier  { notify(message) } @param confirmFn (message) => boolean
     */
    constructor({ ui, queries, schedule, notifier, access = { can: () => true, guard: () => true }, confirmFn = (o) => NS.Modal.confirm(o) }) {
      Object.assign(this, { ui, queries, schedule, notifier, access, confirmFn });
      this.activeId = queries.professors[0]?.id ?? null;
      this.day = "todos";

      this.list = new NS.ProfessorListView({ ...ui.list, queries, schedule, onSelect: (id) => this.selectProfessor(id) });
      this.panel = new NS.ProfessorPanel({ ...ui.panel, queries, schedule });
      this.board = new NS.ScheduleBoard({ table: ui.board.table, dailyEl: ui.board.dailyEl, queries, schedule });
      this.dragDrop = new NS.ScheduleDragDrop({ onDrop: (drop) => this.handleDrop(drop) });
      this.bindControls();
    }

    get activeProfessor() {
      return this.queries.professorById(this.activeId) || this.queries.professors[0] || null;
    }

    bindControls() {
      const { dayButtons, clearBtn, autoBtn, boardRoot } = this.ui.controls;
      dayButtons.forEach((b) => b.addEventListener("click", () => { this.setDay(b.dataset.view); this.renderBoard(); }));
      clearBtn.addEventListener("click", async () => {
        if (!this.access.guard("planner.clear")) return;
        clearBtn.closest("details")?.removeAttribute("open");
        const ok = await this.confirmFn({
          title: "¿Vaciar toda la cuadrícula?",
          message: `Se quitarán las ${this.schedule.totalSlots()} clases programadas de todos los docentes. Esta acción no se puede deshacer.`,
          confirmLabel: "Vaciar cuadrícula",
        });
        if (!ok) return;
        this.schedule.clear();
        this.renderBoard();
        this.notifier.notify("La cuadrícula de horarios quedó vacía.");
        clearBtn.closest("details")?.removeAttribute("open");
      });
      autoBtn?.addEventListener("click", () => { window.location.href = "index.html"; });
      Dom.on(boardRoot, "click", "[data-remove-slot]", (event, button) => {
        event.stopPropagation();
        if (!this.access.guard("planner.edit")) return;
        const entry = this.schedule.entryAt(button.dataset.removeSlot);
        this.schedule.remove(button.dataset.removeSlot);
        this.renderBoard();
        if (entry) this.notifier.notify(`Se quitó "${entry.courseCode}" del horario.`);
      });
    }

    setDay(day) {
      this.day = day;
      Components.setPressed(this.ui.controls.dayButtons, (b) => b.dataset.view === day);
    }

    selectProfessor(profId) {
      this.activeId = profId;
      this.list.setActive(profId);
      this.panel.render(this.activeProfessor);
      this.renderBoard();
    }

    handleDrop({ slotKey, profId, courseCode, fromSlotKey }) {
      if (!this.access.guard("planner.edit")) return;
      const result = this.schedule.assign({ slotKey, profId, courseCode, fromSlotKey });
      if (!result) return;
      this.renderBoard();
      const [day, time] = Slots.split(slotKey);
      const where = `${DAY_LONG[day]} ${Slots.format(time)}`;
      const { entry } = result;
      this.notifier.notify(
        result.conflict
          ? `⚠️ "${courseCode}" quedó fuera de la disponibilidad de ${entry.profName} (${where}). Se marcó como conflicto.`
          : `✅ "${courseCode}" asignado a ${entry.profName} (${where}).`,
      );
    }

    /** Redibuja la cuadrícula y todo lo que depende del horario (totales y barras de carga). */
    renderBoard() {
      const professor = this.activeProfessor;
      this.board.render({ professor, professorFilter: "todos", day: this.day });
      const total = this.schedule.totalSlots();
      this.ui.totals.slots.textContent = String(total);
      this.ui.totals.hours.textContent = Format.number(Slots.hours(total));
      if (this.ui.totals.conflicts) {
        const conflicts = this.schedule.entries().filter(([, e]) => e.isConflict).length;
        this.ui.totals.conflicts.textContent = String(conflicts);
        this.ui.totals.conflicts.closest("div")?.classList.toggle("has-conflicts", conflicts > 0);
      }
      this.list.refreshLoads();
      if (professor) this.panel.refreshScheduled(professor);
    }

    /** Dibujo completo: al entrar al módulo o tras un cambio externo. */
    renderAll() {
      const professor = this.activeProfessor;
      if (!professor) return;
      this.activeId = professor.id;
      this.list.setActive(professor.id);
      this.panel.render(professor);
      this.renderBoard();
    }
  }
  NS.PlannerController = PlannerController;
})(window.HorarioUTP);
