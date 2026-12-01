/* Lista lateral de docentes con búsqueda y filtro por facultad. */
(function (NS) {
  const { esc, shortFaculty } = NS.Format;
  const { Components } = NS;

  class ProfessorListView {
    /** @param onSelect (profId) => void */
    constructor({ listEl, searchEl, chipsEl, countEl, queries, schedule, onSelect }) {
      Object.assign(this, { listEl, searchEl, chipsEl, countEl, queries, schedule, onSelect });
      this.facultyFilter = "todos";
      this.activeId = null;

      searchEl.addEventListener("input", () => this.render());
      NS.Dom.on(chipsEl, "click", "[data-chip]", (_, chip) => {
        this.facultyFilter = chip.dataset.chip;
        this.render();
        chipsEl.querySelector(`[data-chip="${chip.dataset.chip}"]`)?.focus();
      });
      NS.Dom.on(listEl, "click", "[data-prof-id]", (_, card) => {
        this.onSelect(card.dataset.profId);
        listEl.querySelector(".is-active")?.focus({ preventScroll: true });
      });
    }

    setActive(profId) {
      this.activeId = profId;
      this.render();
    }

    resetFilters() {
      this.searchEl.value = "";
      this.facultyFilter = "todos";
    }

    matches(prof) {
      const term = this.searchEl.value.toLowerCase().trim();
      const inFaculty = this.facultyFilter === "todos" || prof.facultyId === this.facultyFilter;
      if (!inFaculty) return false;
      if (!term) return true;
      const haystack = [
        prof.name, prof.code, prof.dept, this.queries.facultyName(prof.facultyId, ""),
        ...this.queries.coursesOf(prof).flatMap((c) => [c.name, c.code]),
      ];
      return haystack.some((text) => text.toLowerCase().includes(term));
    }

    render() {
      const all = this.queries.professors;
      const visible = all.filter((p) => this.matches(p));
      this.countEl.textContent = `${visible.length} de ${all.length}`;
      this.renderChips();
      this.listEl.innerHTML = visible.length
        ? visible.map((p) => this.cardHtml(p)).join("")
        : `<div class="empty-note">Ningún docente coincide con la búsqueda. Prueba con otro nombre, curso o código.</div>`;
    }

    renderChips() {
      const chip = (id, label, color) =>
        `<button type="button" data-chip="${esc(id)}" ${color ? `style="--c:${esc(color)}"` : 'class="is-all"'} aria-pressed="${this.facultyFilter === id}" title="${esc(label)}"><i></i>${esc(label)}</button>`;
      this.chipsEl.innerHTML =
        chip("todos", "Todas") +
        this.queries.faculties.map((f) => chip(f.id, shortFaculty(f.name), f.color)).join("");
    }

    cardHtml(prof) {
      const active = prof.id === this.activeId;
      return `<button type="button" class="prof-card${active ? " is-active" : ""}" aria-pressed="${active}" data-prof-id="${esc(prof.id)}"
          style="--fac:${esc(this.queries.facultyColor(prof.facultyId))}"
          title="${this.queries.coursesOf(prof).length} cursos · ${prof.available_hours} h disponibles · ${prof.assigned_hours} h requeridas">
        ${Components.avatar(prof.name)}
        <span class="prof-card-info">
          <span class="prof-card-name">${esc(prof.name)}</span>
          <span class="prof-card-dept">${esc(prof.dept)}</span>
          ${this.meterHtml(prof)}
        </span>
      </button>`;
    }

    meterHtml(prof) {
      return Components.loadMeter({ done: this.schedule.hoursOf(prof.id), required: prof.assigned_hours || 0, forProfId: prof.id });
    }

    /** Actualiza solo las barras de carga (tras mover una clase) sin redibujar toda la lista. */
    refreshLoads() {
      NS.Dom.$$("[data-load-for]", this.listEl).forEach((meter) => {
        const prof = this.queries.professorById(meter.dataset.loadFor);
        if (prof) meter.outerHTML = this.meterHtml(prof);
      });
    }
  }
  NS.ProfessorListView = ProfessorListView;
})(window.HorarioUTP);
