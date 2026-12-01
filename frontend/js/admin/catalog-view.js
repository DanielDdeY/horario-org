/*
 * Módulo "Facultades y cursos": muestra el catálogo y traduce acciones del usuario en comandos.
 * Crear y editar se hace en modales; eliminar pide confirmación en un modal.
 */
(function (NS) {
  const { Dom, CatalogTemplates: T, Modal } = NS;

  class CatalogView {
    /**
     * @param catalog CatalogService  @param queries CatalogQueries  @param onChange () => void  @param onReset () => void
     * @param confirmFn (opciones) => Promise<boolean>
     */
    constructor({ root, catalog, queries, notifier, onChange, onReset, access = { can: () => true, guard: () => true }, confirmFn = (o) => Modal.confirm(o) }) {
      Object.assign(this, { root, catalog, queries, notifier, onChange, onReset, access, confirmFn });
      this.facultyFilter = "todas";
      this.$ = (sel) => Dom.$(sel, root);
      this.modals = { faculty: this.$("#facultyModal"), course: this.$("#courseModal"), professor: this.$("#profModal") };
      this.editing = { faculty: null, course: null, professor: null };
      this.bindClicks();
      this.bindChanges();
      this.bindForms();
    }

    changed(message) {
      this.onChange();
      this.render();
      if (message) this.notifier.notify(message);
    }

    // ── Dibujo ─────────────────────────────────────────────────────────────
    render() {
      const { queries } = this;
      if (this.facultyFilter !== "todas" && !queries.facultyById(this.facultyFilter)) this.facultyFilter = "todas";
      const filter = this.facultyFilter;
      const all = filter === "todas";
      const scope = all ? "" : ` · ${queries.facultyName(filter)}`;
      const courses = all ? queries.courses : queries.coursesOfFaculty(filter);
      const professors = all ? queries.professors : queries.professorsOfFaculty(filter);

      this.$("#facultyList").innerHTML = T.facultyList([
        { id: "todas", name: "Todas las facultades", color: null, courses: queries.courses.length, professors: queries.professors.length, active: all },
        ...queries.faculties.map((f) => ({
          id: f.id, name: f.name, color: f.color,
          courses: queries.coursesOfFaculty(f.id).length,
          professors: queries.professorsOfFaculty(f.id).length,
          active: filter === f.id,
        })),
      ]);
      this.$("#facultyCountLabel").textContent = `${queries.faculties.length} facultades`;
      this.$("#courseTableTitle").textContent = `Cursos${scope}`;
      this.$("#courseTableCount").textContent = `${courses.length} cursos`;
      this.$("#courseTableBody").innerHTML = T.courseRows({
        courses, faculties: queries.faculties, teachersOf: (code) => queries.teachersOf(code),
      });
      this.$("#profTableTitle").textContent = `Docentes${scope}`;
      this.$("#profTableCount").textContent = `${professors.length} docentes`;
      this.$("#profTableBody").innerHTML = T.professorRows({ professors, faculties: queries.faculties, queries });
    }

    // ── Modales ────────────────────────────────────────────────────────────
    /** Prepara y abre un modal en modo crear (`item` nulo) o editar. */
    openModal(kind, item = null) {
      const perm = { faculty: "catalog.faculties", course: "catalog.courses", professor: "catalog.professors" }[kind];
      if (!this.access.guard(perm)) return;
      const dialog = this.modals[kind];
      const form = dialog.querySelector("form");
      const { queries } = this;
      const defaultFaculty = this.facultyFilter !== "todas" ? this.facultyFilter : queries.faculties[0]?.id;
      form.reset();
      this.editing[kind] = item ? item.id ?? item.code : null;
      const editing = !!item;
      dialog.classList.toggle("is-editing", editing);
      const code = form.elements.code;
      if (code) { code.readOnly = editing; }

      if (kind === "faculty") {
        this.setTexts(dialog, editing ? "Editar facultad" : "Nueva facultad", editing ? "Guardar cambios" : "Crear facultad");
        if (editing) { form.elements.name.value = item.name; form.elements.color.value = item.color; }
      }
      if (kind === "course") {
        this.$("#courseFacultySelect").innerHTML = T.facultyOptions(queries.faculties, item?.facultyId || defaultFaculty);
        this.$("#courseProfSelect").innerHTML = T.professorOptions(queries.professors, (id) => queries.facultyName(id));
        this.setTexts(dialog, editing ? `Editar curso ${item.code}` : "Nuevo curso", editing ? "Guardar cambios" : "Crear curso");
        if (editing) {
          Object.assign(form.elements.code, { value: item.code });
          form.elements.name.value = item.name;
          form.elements.hours.value = item.hours ?? NS.config.DEFAULT_COURSE_HOURS;
          form.elements.type.value = item.type;
          form.elements.room.value = item.room;
        }
      }
      if (kind === "professor") {
        this.$("#profFacultySelect").innerHTML = T.facultyOptions(queries.faculties, item?.facultyId || defaultFaculty);
        this.setTexts(dialog, editing ? "Editar docente" : "Registrar docente", editing ? "Guardar cambios" : "Registrar docente");
        if (editing) {
          form.elements.name.value = item.name;
          form.elements.code.value = item.code;
          form.elements.dept.value = item.dept;
          form.elements.assigned.value = item.assigned_hours || 0;
        }
      }
      Modal.open(dialog);
    }

    setTexts(dialog, title, submit) {
      dialog.querySelector("h3").textContent = title;
      dialog.querySelector("[data-submit]").textContent = submit;
    }

    /** Valida con los mensajes del navegador y marca los campos vacíos. */
    valid(form) {
      if (form.checkValidity()) return true;
      form.reportValidity();
      return false;
    }

    // ── Eventos ────────────────────────────────────────────────────────────
    bindClicks() {
      const { root, queries, catalog } = this;
      Dom.on(root, "click", "[data-open-modal]", (_, btn) => this.openModal(btn.dataset.openModal));
      Dom.on(root, "click", "[data-edit-fac]", (_, btn) => this.openModal("faculty", queries.facultyById(btn.dataset.editFac)));
      Dom.on(root, "click", "[data-edit-course]", (_, btn) => this.openModal("course", queries.courseByCode(btn.dataset.editCourse)));
      Dom.on(root, "click", "[data-edit-prof]", (_, btn) => this.openModal("professor", queries.professorById(btn.dataset.editProf)));
      Dom.on(root, "click", "[data-filter-fac]", (_, btn) => {
        this.facultyFilter = btn.dataset.filterFac;
        this.render();
      });
      Dom.on(root, "click", "[data-del-fac]", async (_, btn) => {
        if (!this.access.guard("catalog.faculties")) return;
        const faculty = queries.facultyById(btn.dataset.delFac);
        const unusable = queries.coursesOfFaculty(faculty.id).length || queries.professorsOfFaculty(faculty.id).length;
        if (unusable) {
          return this.notifier.notify(`"${faculty.name}" tiene cursos o docentes. Muévelos a otra facultad antes de eliminarla.`);
        }
        const ok = await this.confirmFn({ title: `¿Eliminar la facultad "${faculty.name}"?`, message: "No tiene cursos ni docentes. Esta acción no se puede deshacer.", confirmLabel: "Eliminar facultad" });
        if (!ok) return;
        catalog.removeFaculty(faculty.id);
        this.changed(`Facultad "${faculty.name}" eliminada.`);
      });
      Dom.on(root, "click", "[data-unassign]", async (_, btn) => {
        if (!this.access.guard("catalog.assign")) return;
        const { profId, courseCode } = btn.dataset;
        const prof = queries.professorById(profId);
        const ok = await this.confirmFn({
          title: `¿Quitar ${courseCode} a ${prof?.name}?`,
          message: "Si ya tenía clases programadas de este curso, se retirarán del horario.",
          confirmLabel: "Quitar curso",
        });
        if (!ok) return;
        const result = catalog.unassignCourse(profId, courseCode);
        if (!result.ok) return;
        this.changed(
          `${courseCode} ya no está asignado a ${result.professor.name}.` +
            (result.removedBlocks ? ` Se retiraron ${result.removedBlocks} bloques del horario.` : ""),
        );
      });
      Dom.on(root, "click", "[data-del-course]", async (_, btn) => {
        if (!this.access.guard("catalog.courses")) return;
        const course = queries.courseByCode(btn.dataset.delCourse);
        const ok = await this.confirmFn({
          title: `¿Eliminar ${course.code} · ${course.name}?`,
          message: "Se quitará a sus docentes y se retirarán sus clases del horario. Esta acción no se puede deshacer.",
          confirmLabel: "Eliminar curso",
        });
        if (!ok) return;
        const result = catalog.removeCourse(course.code);
        this.changed(
          `Curso ${course.code} eliminado.` + (result.removedBlocks ? ` Se retiraron ${result.removedBlocks} bloques del horario.` : ""),
        );
      });
      this.$("#btnResetDemo").addEventListener("click", async () => {
        if (!this.access.guard("data.reset")) return;
        const ok = await this.confirmFn({
          title: "¿Restaurar los datos de demostración?",
          message: "Se perderán las facultades, cursos, docentes, propuestas y el horario guardados en este navegador.",
          confirmLabel: "Restaurar datos",
        });
        if (ok) this.onReset();
      });
    }

    bindChanges() {
      const { catalog } = this;
      this.root.addEventListener("change", (event) => {
        const t = event.target;
        if (t.dataset.addCourse && t.value) {
          if (!this.access.guard("catalog.assign")) return this.render();
          const result = catalog.assignCourse(t.dataset.addCourse, t.value);
          if (result.ok) this.changed(`${result.course.code} · ${result.course.name} asignado a ${result.professor.name}.`);
        }
      });
    }

    bindForms() {
      const { catalog, queries } = this;
      this.$("#facultyForm").addEventListener("submit", (event) => {
        event.preventDefault();
        if (!this.access.guard("catalog.faculties")) return;
        const form = event.target;
        if (!this.valid(form)) return;
        const id = this.editing.faculty;
        const data = { name: form.elements.name.value, color: form.elements.color.value };
        const result = id ? catalog.updateFaculty(id, data) : catalog.addFaculty(data);
        if (!result.ok) {
          if (result.reason === "duplicate") this.notifier.notify(`Ya existe la facultad "${result.name}".`);
          return form.elements.name.focus();
        }
        Modal.close(this.modals.faculty);
        if (!id) this.facultyFilter = result.faculty.id;
        this.changed(id ? `Facultad "${result.faculty.name}" actualizada.` : `Facultad "${result.faculty.name}" creada.`);
      });

      this.$("#courseForm").addEventListener("submit", (event) => {
        event.preventDefault();
        if (!this.access.guard("catalog.courses")) return;
        const f = event.target;
        if (!this.valid(f)) return;
        const code = this.editing.course;
        const data = {
          name: f.elements.name.value, type: f.elements.type.value, room: f.elements.room.value,
          hours: f.elements.hours.value, facultyId: f.elements.faculty.value,
        };
        if (code) {
          const result = catalog.updateCourse(code, data);
          if (!result.ok) return;
          Modal.close(this.modals.course);
          return this.changed(`Curso ${code} actualizado.`);
        }
        const result = catalog.addCourse({ ...data, code: f.elements.code.value, profId: f.elements.prof.value });
        if (!result.ok) {
          this.notifier.notify(`El código ${result.code} ya existe.`);
          return f.elements.code.focus();
        }
        Modal.close(this.modals.course);
        const extra = result.professor ? ` y asignado a ${result.professor.name}` : "";
        this.changed(`Curso ${result.course.code} creado en ${queries.facultyName(result.course.facultyId)}${extra}.`);
      });

      this.$("#profForm").addEventListener("submit", (event) => {
        event.preventDefault();
        if (!this.access.guard("catalog.professors")) return;
        const f = event.target;
        if (!this.valid(f)) return;
        const id = this.editing.professor;
        const data = {
          name: f.elements.name.value, dept: f.elements.dept.value,
          facultyId: f.elements.faculty.value, assignedHours: f.elements.assigned.value,
        };
        if (id) {
          const result = catalog.updateProfessor(id, data);
          if (!result.ok) return;
          Modal.close(this.modals.professor);
          return this.changed(`Datos de ${result.professor.name} actualizados.`);
        }
        const result = catalog.addProfessor({ ...data, code: f.elements.code.value });
        if (!result.ok) {
          this.notifier.notify(`Ya existe un docente con el código ${result.code}.`);
          return f.elements.code.focus();
        }
        Modal.close(this.modals.professor);
        this.changed(`${result.professor.name} quedó registrado en ${queries.facultyName(result.professor.facultyId)}. Tendrá disponibilidad cuando apruebes su propuesta.`);
      });
    }
  }
  NS.CatalogView = CatalogView;
})(window.HorarioUTP);
