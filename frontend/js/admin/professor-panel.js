/* Panel del docente seleccionado: ficha, resumen de disponibilidad y cursos que se pueden arrastrar. */
(function (NS) {
  const { esc, hours } = NS.Format;
  const { Components, Slots } = NS;

  class ProfessorPanel {
    constructor({ sheetEl, bannerEl, poolEl, queries, schedule }) {
      Object.assign(this, { sheetEl, bannerEl, poolEl, queries, schedule });
    }

    render(prof) {
      if (!prof) return;
      this.sheetEl.innerHTML = this.sheetHtml(prof);
      this.bannerEl.innerHTML = this.bannerHtml(prof);
      this.poolEl.innerHTML = this.poolHtml(prof);
    }

    /** Actualiza las horas programadas de la ficha sin redibujarla. */
    refreshScheduled(prof) {
      const el = this.sheetEl.querySelector("[data-sheet-scheduled]");
      if (el) el.textContent = hours(this.schedule.hoursOf(prof.id));
      const meter = this.sheetEl.querySelector(".load-meter");
      if (meter) meter.outerHTML = this.meter(prof);
      const status = this.sheetEl.querySelector("[data-sheet-status]");
      if (status) status.outerHTML = this.statusHtml(prof);
    }

    meter(prof) {
      return Components.loadMeter({ done: this.schedule.hoursOf(prof.id), required: prof.assigned_hours || 0 });
    }

    sheetHtml(prof) {
      return Components.profSheet({
        label: "Docente seleccionado",
        name: prof.name,
        facultyName: this.queries.facultyName(prof.facultyId),
        facultyColor: this.queries.facultyColor(prof.facultyId),
        meta: `${prof.dept} · ${prof.code}`,
        stats: [
          { value: prof.available_hours, label: "Disponibles" },
          { value: prof.assigned_hours, label: "Requeridas" },
          { value: this.schedule.hoursOf(prof.id), label: "Programadas", attr: "data-sheet-scheduled" },
        ],
        meter: this.meter(prof) + this.statusHtml(prof),
      });
    }

    /** Estado en lenguaje simple: cuánto falta y si hay clases fuera de horario. */
    statusHtml(prof) {
      const missing = Math.max(0, (prof.assigned_hours || 0) - this.schedule.hoursOf(prof.id));
      const conflicts = this.schedule.conflictCountOf(prof.id);
      const parts = [];
      if (!prof.available_slots.length) parts.push(`<span class="pill warn">Aún no declara disponibilidad</span>`);
      parts.push(missing ? `<span class="pill info">Faltan ${hours(missing)} por programar</span>` : `<span class="pill ok">✓ Carga completa</span>`);
      if (conflicts) parts.push(`<span class="pill bad">${conflicts} ${conflicts === 1 ? "clase" : "clases"} fuera de su horario</span>`);
      return `<div class="sheet-status" data-sheet-status>${parts.join("")}</div>`;
    }

    bannerHtml(prof) {
      const free = prof.available_slots.length;
      return `<span>Mostrando la disponibilidad de <strong>${esc(prof.name)}</strong> en verde</span>
        <span class="availability-summary">
          <span><i class="swatch is-free"></i>${hours(Slots.hours(free))} disponibles en la semana</span>
          <span>Bloques de 30 min</span>
        </span>`;
    }

    poolHtml(prof) {
      const courses = this.queries.coursesOf(prof);
      if (!courses.length) {
        return `<p class="empty-note">Este docente aún no tiene cursos. Asígnalos en <strong>Facultades y cursos</strong> o aprueba su propuesta en <strong>Propuestas</strong>.</p>`;
      }
      return courses
        .map(
          (c) => `<div class="course-card is-draggable" draggable="true" style="--course:${esc(c.color)}"
            data-drag-source="pool" data-prof-id="${esc(prof.id)}" data-course-code="${esc(c.code)}">
          <span class="drag-grip" data-requires="planner.edit" title="Arrastra al horario" aria-hidden="true"><svg viewBox="0 0 20 20" fill="currentColor"><circle cx="7" cy="4" r="1.7"/><circle cx="13" cy="4" r="1.7"/><circle cx="7" cy="10" r="1.7"/><circle cx="13" cy="10" r="1.7"/><circle cx="7" cy="16" r="1.7"/><circle cx="13" cy="16" r="1.7"/></svg></span>
          <span class="course-card-info">
            <span class="course-card-code">${esc(c.code)}</span>
            <span class="course-card-name">${esc(c.name)}</span>
            <span class="course-card-meta"><span>${esc(c.type)}</span><span>${esc(c.room)}</span><span>${esc(c.hours ?? NS.config.DEFAULT_COURSE_HOURS)} h/sem</span></span>
          </span>
        </div>`,
        )
        .join("");
    }
  }
  NS.ProfessorPanel = ProfessorPanel;
})(window.HorarioUTP);
