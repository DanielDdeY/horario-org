/* Lista de cursos a los que el docente postula, con filtros por facultad. */
(function (NS) {
  const { esc, shortFaculty } = NS.Format;
  const { Dom } = NS;

  /**
   * Cada filtro es una estrategia { id, label, color, test(course) }; se generan a partir del
   * docente y las facultades, así añadir un filtro nuevo no obliga a tocar el dibujo de la lista.
   */
  function buildFilters(model) {
    const { me, chosen, queries } = model;
    return [
      { id: "mine", label: "Mi facultad", color: queries.facultyColor(me.facultyId), test: (c) => c.facultyId === me.facultyId },
      { id: "chosen", label: `Elegidos (${chosen.size})`, color: "#d3173f", test: (c) => chosen.has(c.code) },
      { id: "all", label: "Todos", color: null, test: () => true },
      ...queries.faculties
        .filter((f) => f.id !== me.facultyId)
        .map((f) => ({ id: f.id, label: shortFaculty(f.name), color: f.color, test: (c) => c.facultyId === f.id })),
    ];
  }

  class CourseSelector {
    /** @param onToggle (code) => void */
    constructor({ model, chipsEl, listEl, countEl, onToggle }) {
      Object.assign(this, { model, chipsEl, listEl, countEl, onToggle });
      this.filterId = "mine";
      Dom.on(chipsEl, "click", "[data-cfilter]", (_, chip) => {
        this.filterId = chip.dataset.cfilter;
        this.render();
        Dom.$(`[data-cfilter="${CSS.escape(this.filterId)}"]`, chipsEl)?.focus();
      });
      Dom.on(listEl, "click", ".course-pick", (_, card) => {
        const code = card.dataset.code;
        this.onToggle(code);
        this.render();
        Dom.$(`.course-pick[data-code="${CSS.escape(code)}"]`, listEl)?.focus();
      });
    }

    resetFilter() { this.filterId = "mine"; }

    render() {
      const { model } = this;
      const { me, chosen, queries } = model;
      const filters = buildFilters(model);
      const active = filters.find((f) => f.id === this.filterId) || filters[0];
      const mineCodes = new Set(me.courseCodes || []);

      this.chipsEl.innerHTML = filters
        .map((f) => `<button type="button" data-cfilter="${esc(f.id)}" ${f.color ? `style="--c:${esc(f.color)}"` : 'class="is-all"'} aria-pressed="${active.id === f.id}"><i></i>${esc(f.label)}</button>`)
        .join("");

      const list = queries.courses
        .filter(active.test)
        .sort((a, b) => chosen.has(b.code) - chosen.has(a.code) || a.code.localeCompare(b.code));
      this.countEl.textContent = `${chosen.size} elegidos`;
      this.listEl.innerHTML = list.length
        ? list.map((c) => this.cardHtml(c, { on: chosen.has(c.code), own: mineCodes.has(c.code), cross: c.facultyId !== me.facultyId })).join("")
        : `<p class="empty-note">${active.id === "chosen" ? "Aún no eliges cursos. Marca los que quieras dictar." : "No hay cursos en esta facultad."}</p>`;
    }

    cardHtml(c, { on, own, cross }) {
      return `<button type="button" class="course-card course-pick${on ? " is-on" : ""}" role="checkbox" aria-checked="${on}" data-code="${esc(c.code)}" style="--course:${esc(c.color)}">
        <span class="pick-box" aria-hidden="true">✓</span>
        <span class="course-card-info">
          <span class="course-card-code">${esc(c.code)}</span>
          <span class="course-card-name">${esc(c.name)}</span>
          <span class="course-card-meta">
            <span>${esc(c.type)}</span><span>${esc(c.room)}</span><span>${esc(c.hours ?? NS.config.DEFAULT_COURSE_HOURS)} h/sem</span>
            ${own ? `<span class="tag own">Ya lo dictas</span>` : ""}${cross ? `<span class="tag cross">${esc(this.model.queries.facultyName(c.facultyId, "Otra facultad"))}</span>` : ""}
          </span>
        </span>
      </button>`;
    }
  }
  NS.CourseSelector = CourseSelector;
})(window.HorarioUTP);
