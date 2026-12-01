/* HTML del módulo "Facultades y cursos". Funciones puras: reciben datos y devuelven texto. */
(function (NS) {
  const { esc } = NS.Format;
  const hoursOf = (c) => c.hours ?? NS.config.DEFAULT_COURSE_HOURS;

  const CatalogTemplates = {
    facultyOptions: (faculties, selected) =>
      faculties.map((f) => `<option value="${esc(f.id)}"${f.id === selected ? " selected" : ""}>${esc(f.name)}</option>`).join(""),

    /** rows: [{ id, name, color|null, courses, professors, active }] — color null = "Todas". */
    facultyList: (rows) =>
      rows
        .map(
          (r) => `<div class="faculty-item">
        <button type="button" class="faculty-row${r.active ? " is-active" : ""}" aria-pressed="${r.active}" data-filter-fac="${esc(r.id)}">
          <span class="faculty-swatch${r.color ? "" : " is-all"}"${r.color ? ` style="background:${esc(r.color)}"` : ""}></span>
          <span class="fname">${esc(r.name)}</span>
          <span class="fmeta">${r.courses} cursos · ${r.professors} doc.</span>
        </button>
        ${r.color ? `<span class="row-actions" data-requires="catalog.faculties">
          <button type="button" class="icon-btn" data-edit-fac="${esc(r.id)}" title="Editar facultad" aria-label="Editar ${esc(r.name)}">✎</button>
          <button type="button" class="icon-btn is-danger" data-del-fac="${esc(r.id)}" title="Eliminar facultad" aria-label="Eliminar ${esc(r.name)}">🗑</button>
        </span>` : ""}
      </div>`,
        )
        .join(""),

    professorOptions: (professors, facultyName) =>
      `<option value="">Sin docente por ahora</option>` +
      professors.map((p) => `<option value="${esc(p.id)}">${esc(p.name)} — ${esc(facultyName(p.facultyId))}</option>`).join(""),

    facultyBadge: (faculty) =>
      `<span class="faculty-badge" style="--c:${esc(faculty?.color || "#94a3b8")}"><i></i>${esc(faculty?.name || "Sin facultad")}</span>`,

    courseRows({ courses, teachersOf, faculties }) {
      if (!courses.length) {
        return `<tr><td colspan="5" class="empty-note">No hay cursos en esta facultad. Créalo con el formulario.</td></tr>`;
      }
      return courses
        .map((c) => {
          const teachers = teachersOf(c.code);
          const teacherChips = teachers.length
            ? teachers
                .map(
                  (p) => `<span class="chip info">${esc(p.name)}<button type="button" data-requires="catalog.assign" data-unassign data-prof-id="${esc(p.id)}" data-course-code="${esc(c.code)}" title="Quitar a ${esc(p.name)} de este curso" aria-label="Quitar a ${esc(p.name)}">×</button></span>`,
                )
                .join("")
            : `<span class="chip warn">Sin docente</span>`;
          return `<tr>
          <td><span class="code-tag" style="--course:${esc(c.color)}">${esc(c.code)}</span> <strong>${esc(c.name)}</strong><div class="muted">${esc(hoursOf(c))} h semanales</div></td>
          <td>${CatalogTemplates.facultyBadge(faculties.find((f) => f.id === c.facultyId))}</td>
          <td><span class="chip">${esc(c.type)}</span><div class="muted">${esc(c.room)}</div></td>
          <td><div class="chips">${teacherChips}</div></td>
          <td class="col-actions"><span class="row-actions" data-requires="catalog.courses">
            <button type="button" class="btn small" data-edit-course="${esc(c.code)}">Editar</button>
            <button type="button" class="icon-btn is-danger" data-del-course="${esc(c.code)}" title="Eliminar curso" aria-label="Eliminar ${esc(c.code)}">🗑</button>
          </span></td>
        </tr>`;
        })
        .join("");
    },

    professorRows({ professors, faculties, queries }) {
      if (!professors.length) {
        return `<tr><td colspan="5" class="empty-note">No hay docentes en esta facultad. Regístralos abajo o cámbialos de facultad.</td></tr>`;
      }
      const option = (c) => `<option value="${esc(c.code)}">${esc(c.code)} · ${esc(c.name)}</option>`;
      return professors
        .map((p) => {
          const taught = queries.coursesOf(p);
          const free = queries.courses.filter((c) => !p.courseCodes.includes(c.code));
          const own = free.filter((c) => c.facultyId === p.facultyId);
          const others = faculties
            .filter((f) => f.id !== p.facultyId)
            .map((f) => {
              const items = free.filter((c) => c.facultyId === f.id);
              return items.length ? `<optgroup label="${esc(f.name)}">${items.map(option).join("")}</optgroup>` : "";
            })
            .join("");
          const chips = taught.length
            ? taught
                .map((c) => {
                  const cross = c.facultyId !== p.facultyId;
                  const hint = cross ? "Curso de otra facultad: " + queries.facultyName(c.facultyId, "") : c.name;
                  return `<span class="chip ${cross ? "warn" : "info"}" title="${esc(hint)}">${esc(c.code)} · ${esc(c.name)}<button type="button" data-requires="catalog.assign" data-unassign data-prof-id="${esc(p.id)}" data-course-code="${esc(c.code)}" aria-label="Quitar ${esc(c.name)}">×</button></span>`;
                })
                .join("")
            : `<span class="muted">Sin cursos</span>`;
          return `<tr>
          <td><strong>${esc(p.name)}</strong><div class="muted">${esc(p.dept)} · ${esc(p.code)}</div><div class="muted">${p.available_hours} h disponibles · ${p.assigned_hours} h requeridas</div></td>
          <td>${CatalogTemplates.facultyBadge(faculties.find((f) => f.id === p.facultyId))}</td>
          <td><div class="chips">${chips}</div></td>
          <td data-requires="catalog.assign"><select data-add-course="${esc(p.id)}" aria-label="Asignar curso a ${esc(p.name)}"><option value="">Asignar curso…</option>${own.length ? `<optgroup label="Su facultad">${own.map(option).join("")}</optgroup>` : ""}${others}</select></td>
          <td class="col-actions"><span class="row-actions" data-requires="catalog.professors"><button type="button" class="btn small" data-edit-prof="${esc(p.id)}">Editar</button></span></td>
        </tr>`;
        })
        .join("");
    },
  };
  NS.CatalogTemplates = CatalogTemplates;
})(window.HorarioUTP);
