/*
 * Indicadores del ciclo para la pantalla de Inicio: cobertura de carga, conflictos,
 * pendientes y estado de cada etapa del proceso. Solo lectura.
 */
(function (NS) {
  class CycleInsights {
    constructor({ queries, schedule, proposals }) {
      Object.assign(this, { queries, schedule, proposals });
    }

    /** Situación de cada docente: horas programadas, requeridas, faltantes y conflictos. */
    loads() {
      return this.queries.professors.map((prof) => {
        const scheduled = this.schedule.hoursOf(prof.id);
        const required = prof.assigned_hours || 0;
        return {
          prof,
          scheduled,
          required,
          missing: Math.max(0, required - scheduled),
          conflicts: this.schedule.conflictCountOf(prof.id),
          hasAvailability: prof.available_slots.length > 0,
        };
      });
    }

    summary() {
      const loads = this.loads();
      const required = loads.reduce((sum, l) => sum + l.required, 0);
      const covered = loads.reduce((sum, l) => sum + Math.min(l.scheduled, l.required), 0);
      const conflictEntries = this.schedule.entries().filter(([, e]) => e.isConflict);
      const pending = this.proposals.inbox("pendiente");
      return {
        loads,
        requiredHours: required,
        coveredHours: covered,
        coverage: required ? Math.round((covered / required) * 100) : 0,
        completeCount: loads.filter((l) => l.missing === 0).length,
        professorCount: loads.length,
        incomplete: loads.filter((l) => l.missing > 0).sort((a, b) => b.missing - a.missing),
        conflictCount: conflictEntries.length,
        conflictProfessors: [...new Set(conflictEntries.map(([, e]) => e.profId))]
          .map((id) => loads.find((l) => l.prof.id === id))
          .filter(Boolean),
        pendingCount: pending.length,
        oldestPending: pending.map((p) => p.submitted).sort()[0] || null,
        coursesWithoutTeacher: this.queries.courses.filter((c) => !this.queries.teachersOf(c.code).length),
        withoutAvailability: loads.filter((l) => !l.hasAvailability).map((l) => l.prof),
      };
    }

    /** Estado de las etapas del proceso (en el orden del MOF). */
    steps(s = this.summary()) {
      const raw = [
        { id: "offer", done: !s.coursesWithoutTeacher.length, detail: s.coursesWithoutTeacher.length ? `${s.coursesWithoutTeacher.length} cursos sin docente` : "Todos los cursos tienen docente", module: "catalog" },
        { id: "availability", done: !s.withoutAvailability.length, detail: s.withoutAvailability.length ? `${s.withoutAvailability.length} docentes sin disponibilidad` : "Todos declararon disponibilidad", module: null },
        { id: "review", done: !s.pendingCount, detail: s.pendingCount ? `${s.pendingCount} propuestas por revisar` : "Sin propuestas pendientes", module: "proposals" },
        { id: "schedule", done: !s.incomplete.length && !s.conflictCount, detail: s.incomplete.length ? `${s.completeCount} de ${s.professorCount} docentes con carga completa` : s.conflictCount ? `${s.conflictCount} clases fuera de horario` : "Carga completa y sin conflictos", module: "planner" },
        { id: "publish", done: false, detail: "Se habilita cuando las etapas anteriores estén completas", module: null },
      ];
      const ready = raw.slice(0, 4).every((r) => r.done);
      raw[4].detail = ready ? "Listo para que la Dirección valide" : raw[4].detail;
      let nextMarked = false;
      return raw.map((r) => {
        const step = NS.Roles.PROCESS.find((p) => p.id === r.id);
        let status = r.done ? "done" : "todo";
        if (!r.done && !nextMarked && (r.id !== "publish" || ready)) { status = "next"; nextMarked = true; }
        return { ...r, title: step.title, owner: NS.Roles.ownerOf(r.id), status };
      });
    }
  }
  NS.CycleInsights = CycleInsights;
})(window.HorarioUTP);
