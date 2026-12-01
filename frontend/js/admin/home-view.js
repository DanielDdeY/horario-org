/*
 * Módulo "Inicio": una sola pregunta, «¿qué hago ahora?».
 * Muestra el avance del ciclo y una lista corta de pendientes, cada uno con un botón.
 */
(function (NS) {
  const { Dom } = NS;
  const { esc, hours, plural } = NS.Format;

  class HomeView {
    /** @param insights CycleInsights  @param access AccessControl  @param onNavigate (moduleId, { profId }) => void */
    constructor({ root, insights, access, onNavigate, clock = () => new Date() }) {
      Object.assign(this, { root, insights, access, onNavigate, clock });
      Dom.on(root, "click", "[data-go-module]", (_, el) =>
        this.onNavigate(el.dataset.goModule, { profId: el.dataset.goProf || null }),
      );
    }

    greeting() {
      const h = this.clock().getHours();
      return h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches";
    }

    render() {
      const s = this.insights.summary();
      const tasks = this.tasks(s);
      this.root.innerHTML = `
        <div class="home-head">
          <h2>${this.greeting()}</h2>
          <p>Ciclo 2026-I · esto es lo que falta para completar el horario.</p>
        </div>
        <section class="progress-hero" aria-label="Avance de la programación">
          <div class="progress-figure"><strong>${s.coverage}%</strong><span>del horario programado</span></div>
          <div class="progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${s.coverage}"><span style="width:${s.coverage}%"></span></div>
          <p class="progress-caption">${hours(s.coveredHours)} de ${hours(s.requiredHours)} · ${s.completeCount} de ${s.professorCount} docentes completos</p>
        </section>
        <section class="todo" aria-labelledby="todoTitle">
          <h3 id="todoTitle">${tasks.length ? "Pendientes" : "Todo al día"}</h3>
          ${tasks.length ? `<div class="todo-list">${tasks.map((t) => this.taskHtml(t)).join("")}</div>`
            : `<div class="todo-done"><span aria-hidden="true">✓</span><p>No hay nada pendiente. El horario está listo para que la Dirección lo valide.</p></div>`}
        </section>`;
    }

    /** Pendientes en orden de urgencia. El botón dice "Ver" si el rol solo puede consultar. */
    tasks(s) {
      const can = (perm) => this.access.can(perm);
      const list = [];
      if (s.conflictCount) {
        list.push({
          tone: "bad", count: s.conflictCount, module: "planner", profId: s.conflictProfessors[0]?.prof.id,
          title: `${plural(s.conflictCount, "Clase", "Clases")} fuera de horario`,
          hint: "Muévelas a un bloque verde",
          action: can("planner.edit") ? "Corregir" : "Ver",
        });
      }
      if (s.pendingCount) {
        list.push({
          tone: "warn", count: s.pendingCount, module: "proposals",
          title: `${plural(s.pendingCount, "Propuesta", "Propuestas")} por revisar`,
          hint: "Respóndelas en 48 h como máximo",
          action: can("proposals.decide") ? "Revisar" : "Ver",
        });
      }
      if (s.incomplete.length) {
        list.push({
          tone: "info", count: s.incomplete.length, module: "planner", profId: s.incomplete[0].prof.id,
          title: `${plural(s.incomplete.length, "Docente", "Docentes")} con horas por programar`,
          hint: `Empieza por ${s.incomplete[0].prof.name} (faltan ${hours(s.incomplete[0].missing)})`,
          action: can("planner.edit") ? "Programar" : "Ver",
        });
      }
      if (s.coursesWithoutTeacher.length) {
        list.push({
          tone: "warn", count: s.coursesWithoutTeacher.length, module: "catalog",
          title: `${plural(s.coursesWithoutTeacher.length, "Curso", "Cursos")} sin docente`,
          hint: "Asígnales quién los dicta",
          action: can("catalog.assign") ? "Asignar" : "Ver",
        });
      }
      return list;
    }

    taskHtml(t) {
      return `<button type="button" class="todo-item is-${t.tone}" data-go-module="${t.module}"${t.profId ? ` data-go-prof="${esc(t.profId)}"` : ""}>
        <span class="todo-count">${t.count}</span>
        <span class="todo-text"><strong>${esc(t.title)}</strong><small>${esc(t.hint)}</small></span>
        <span class="todo-action">${esc(t.action)} →</span>
      </button>`;
    }
  }
  NS.HomeView = HomeView;
})(window.HorarioUTP);
