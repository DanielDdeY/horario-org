/* Consultas de solo lectura sobre facultades, cursos y docentes. */
(function (NS) {
  class CatalogQueries {
    constructor(store) {
      this.store = store;
    }
    get faculties() { return this.store.state.faculties; }
    get courses() { return this.store.state.catalog; }
    get professors() { return this.store.state.professors; }

    facultyById(id) { return this.faculties.find((f) => f.id === id); }
    facultyName(id, fallback = "Sin facultad") { return this.facultyById(id)?.name || fallback; }
    facultyColor(id) { return this.facultyById(id)?.color || NS.config.DEFAULT_FACULTY_COLOR; }
    courseByCode(code) { return this.courses.find((c) => c.code === code); }
    professorById(id) { return this.professors.find((p) => p.id === id); }

    /** Cursos que dicta un docente (objetos del catálogo, en el orden asignado). */
    coursesOf(professor) {
      return (professor.courseCodes || []).map((code) => this.courseByCode(code)).filter(Boolean);
    }
    teachesCourse(professor, code) {
      return (professor.courseCodes || []).includes(code);
    }
    teachersOf(code) {
      return this.professors.filter((p) => this.teachesCourse(p, code));
    }
    coursesOfFaculty(facultyId) {
      return this.courses.filter((c) => c.facultyId === facultyId);
    }
    professorsOfFaculty(facultyId) {
      return this.professors.filter((p) => p.facultyId === facultyId);
    }
  }
  NS.CatalogQueries = CatalogQueries;
})(window.HorarioUTP);
