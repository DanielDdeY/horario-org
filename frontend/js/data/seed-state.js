/* Construye el estado inicial de demostración a partir de los datos semilla. */
(function (NS) {
  const { seed, config, ScheduleEntry } = NS;
  const clone = (value) => JSON.parse(JSON.stringify(value));

  function buildCatalogAndProfessors() {
    const professors = clone(seed.professors);
    const catalog = [];
    professors.forEach((prof) => {
      prof.facultyId = seed.deptToFaculty[prof.dept] || config.DEFAULT_FACULTY_ID;
      (prof.courses || []).forEach((course) => {
        if (!catalog.some((c) => c.code === course.code)) {
          catalog.push({ ...course, facultyId: prof.facultyId, hours: config.DEFAULT_COURSE_HOURS });
        }
      });
      prof.courseCodes = (prof.courses || []).map((c) => c.code);
    });
    seed.extraCourses.forEach((course) => catalog.push({ ...course }));
    return { professors, catalog };
  }

  function buildSchedule(professors, catalog) {
    const schedule = {};
    seed.demoAssignments.forEach(({ slot, profId, courseIndex }) => {
      const prof = professors.find((p) => p.id === profId);
      const course = catalog.find((c) => c.code === prof?.courseCodes[courseIndex]);
      if (prof && course) schedule[slot] = ScheduleEntry.create(prof, course, slot);
    });
    return schedule;
  }

  /** Estado inicial único para ambos portales. */
  NS.createSeedState = function createSeedState() {
    const { professors, catalog } = buildCatalogAndProfessors();
    professors.forEach((p) => delete p.courses);
    return {
      faculties: clone(seed.faculties),
      catalog,
      professors,
      proposals: seed.buildProposals(),
      schedule: buildSchedule(professors, catalog),
    };
  };
})(window.HorarioUTP);
