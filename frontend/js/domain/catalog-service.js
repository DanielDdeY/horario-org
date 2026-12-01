/*
 * Comandos sobre facultades, cursos y docentes.
 * Cada comando devuelve { ok: true, ... } o { ok: false, reason } y deja
 * los textos al usuario a cargo de la vista.
 */
(function (NS) {
  const { config, CatalogQueries } = NS;
  const newId = (prefix) => prefix + Date.now().toString(36);

  class CatalogService {
    /** @param scheduleCleaner { removeWhere(predicate) → number } */
    constructor(store, queries, scheduleCleaner) {
      this.store = store;
      this.queries = queries;
      this.schedule = scheduleCleaner;
    }

    addFaculty({ name, color }) {
      const clean = name.trim();
      if (!clean) return { ok: false, reason: "empty" };
      if (this.queries.faculties.some((f) => f.name.toLowerCase() === clean.toLowerCase())) {
        return { ok: false, reason: "duplicate", name: clean };
      }
      const faculty = { id: newId("fac_"), name: clean, color };
      this.store.update((s) => { s.faculties.push(faculty); });
      return { ok: true, faculty };
    }

    updateFaculty(id, { name, color }) {
      const faculty = this.queries.facultyById(id);
      if (!faculty) return { ok: false, reason: "missing" };
      const clean = name.trim();
      if (!clean) return { ok: false, reason: "empty" };
      if (this.queries.faculties.some((f) => f.id !== id && f.name.toLowerCase() === clean.toLowerCase())) {
        return { ok: false, reason: "duplicate", name: clean };
      }
      this.store.update((s) => Object.assign(s.faculties.find((f) => f.id === id), { name: clean, color }));
      return { ok: true, faculty: this.queries.facultyById(id) };
    }

    removeFaculty(id) {
      const faculty = this.queries.facultyById(id);
      if (!faculty) return { ok: false, reason: "missing" };
      const inUse = this.queries.coursesOfFaculty(id).length || this.queries.professorsOfFaculty(id).length;
      if (inUse) return { ok: false, reason: "in-use", faculty };
      this.store.update((s) => { s.faculties = s.faculties.filter((f) => f.id !== id); });
      return { ok: true, faculty };
    }

    addCourse({ code, name, type, room, hours, facultyId, profId }) {
      const normalized = code.trim().toUpperCase();
      if (this.queries.courseByCode(normalized)) return { ok: false, reason: "duplicate", code: normalized };
      const course = {
        code: normalized,
        name: name.trim(),
        type,
        room: room.trim(),
        hours: Number(hours) || config.DEFAULT_COURSE_HOURS,
        facultyId,
        color: config.COURSE_PALETTE[this.queries.courses.length % config.COURSE_PALETTE.length],
      };
      let professor = null;
      this.store.update((s) => {
        s.catalog.push(course);
        professor = s.professors.find((p) => p.id === profId) || null;
        professor?.courseCodes.push(course.code);
      });
      return { ok: true, course, professor };
    }

    removeCourse(code) {
      const course = this.queries.courseByCode(code);
      if (!course) return { ok: false, reason: "missing" };
      this.store.update((s) => {
        s.catalog = s.catalog.filter((c) => c.code !== code);
        s.professors.forEach((p) => { p.courseCodes = p.courseCodes.filter((c) => c !== code); });
      });
      const removedBlocks = this.schedule.removeWhere((e) => e.courseCode === code);
      return { ok: true, course, removedBlocks };
    }

    /** Edita los datos de un curso (el código no cambia). Actualiza los bloques ya programados. */
    updateCourse(code, { name, type, room, hours, facultyId }) {
      const course = this.queries.courseByCode(code);
      if (!course) return { ok: false, reason: "missing" };
      if (!name.trim() || !room.trim()) return { ok: false, reason: "empty" };
      this.store.update((s) => {
        Object.assign(s.catalog.find((c) => c.code === code), {
          name: name.trim(), type, room: room.trim(),
          hours: Number(hours) || config.DEFAULT_COURSE_HOURS, facultyId,
        });
        for (const entry of Object.values(s.schedule)) {
          if (entry.courseCode !== code) continue;
          Object.assign(entry, { courseName: name.trim(), roomType: type, roomName: room.trim() });
        }
      });
      return { ok: true, course: this.queries.courseByCode(code) };
    }

    setCourseFaculty(code, facultyId) {
      const course = this.queries.courseByCode(code);
      if (!course) return { ok: false, reason: "missing" };
      this.store.update((s) => { s.catalog.find((c) => c.code === code).facultyId = facultyId; });
      return { ok: true, course };
    }

    addProfessor({ name, code, dept, facultyId, assignedHours = 0 }) {
      const normalized = code.trim().toUpperCase();
      if (this.queries.professors.some((p) => p.code.toUpperCase() === normalized)) {
        return { ok: false, reason: "duplicate", code: normalized };
      }
      const professor = {
        id: newId("prof_"),
        name: name.trim(),
        code: normalized,
        dept: dept.trim(),
        email: "",
        assigned_hours: Math.max(0, Number(assignedHours) || 0),
        courseCodes: [],
        available_slots: [],
        available_hours: 0,
        facultyId,
      };
      this.store.update((s) => { s.professors.push(professor); });
      return { ok: true, professor };
    }

    /** Edita los datos de un docente (el código no cambia). */
    updateProfessor(profId, { name, dept, facultyId, assignedHours }) {
      const professor = this.queries.professorById(profId);
      if (!professor) return { ok: false, reason: "missing" };
      if (!name.trim() || !dept.trim()) return { ok: false, reason: "empty" };
      this.store.update((s) => {
        Object.assign(s.professors.find((p) => p.id === profId), {
          name: name.trim(), dept: dept.trim(), facultyId,
          assigned_hours: Math.max(0, Number(assignedHours) || 0),
        });
        for (const entry of Object.values(s.schedule)) if (entry.profId === profId) entry.profName = name.trim();
      });
      return { ok: true, professor: this.queries.professorById(profId) };
    }

    setProfessorFaculty(profId, facultyId) {
      const professor = this.queries.professorById(profId);
      if (!professor) return { ok: false, reason: "missing" };
      this.store.update((s) => { s.professors.find((p) => p.id === profId).facultyId = facultyId; });
      return { ok: true, professor };
    }

    assignCourse(profId, code) {
      const professor = this.queries.professorById(profId);
      const course = this.queries.courseByCode(code);
      if (!professor || !course) return { ok: false, reason: "missing" };
      this.store.update((s) => {
        const target = s.professors.find((p) => p.id === profId);
        if (!target.courseCodes.includes(code)) target.courseCodes.push(code);
      });
      return { ok: true, professor, course };
    }

    unassignCourse(profId, code) {
      const professor = this.queries.professorById(profId);
      if (!professor) return { ok: false, reason: "missing" };
      this.store.update((s) => {
        const target = s.professors.find((p) => p.id === profId);
        target.courseCodes = target.courseCodes.filter((c) => c !== code);
      });
      const removedBlocks = this.schedule.removeWhere((e) => e.profId === profId && e.courseCode === code);
      return { ok: true, professor, removedBlocks };
    }
  }
  NS.CatalogService = CatalogService;
})(window.HorarioUTP);
