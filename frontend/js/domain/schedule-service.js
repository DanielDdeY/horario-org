/* Reglas del horario: asignar, mover, quitar y medir carga. */
(function (NS) {
  const { Slots, ScheduleEntry } = NS;

  class ScheduleService {
    constructor(store, queries) {
      this.store = store;
      this.queries = queries;
    }
    get schedule() { return this.store.state.schedule; }

    entryAt(slotKey) { return this.schedule[slotKey] || null; }
    entries() { return Object.entries(this.schedule); }
    entriesOf(profId) { return this.entries().filter(([, e]) => e.profId === profId); }

    totalSlots() { return Object.keys(this.schedule).length; }
    hoursOf(profId) { return Slots.hours(this.entriesOf(profId).length); }
    conflictCountOf(profId) { return this.entriesOf(profId).filter(([, e]) => e.isConflict).length; }
    distinctCoursesOf(profId) {
      return new Set(this.entriesOf(profId).map(([, e]) => e.courseCode)).size;
    }
    isAvailable(professor, slotKey) {
      return !!professor && professor.available_slots.includes(slotKey);
    }

    /**
     * Coloca un curso en una franja. Si viene de otra franja (`fromSlotKey`) la mueve.
     * El conflicto se calcula contra la disponibilidad del docente del curso.
     * @returns {{entry, conflict}|null}
     */
    assign({ slotKey, profId, courseCode, fromSlotKey }) {
      const professor = this.queries.professorById(profId);
      const course = this.queries.courseByCode(courseCode);
      if (!professor || !course || !Slots.isValid(slotKey)) return null;
      return this.store.update((state) => {
        if (fromSlotKey) delete state.schedule[fromSlotKey];
        const entry = ScheduleEntry.create(professor, course, slotKey);
        state.schedule[slotKey] = entry;
        return { entry, conflict: entry.isConflict };
      });
    }

    remove(slotKey) {
      return this.store.update((state) => delete state.schedule[slotKey]);
    }

    clear() {
      this.store.update((state) => { state.schedule = {}; });
    }

    /** Quita las entradas que cumplan `predicate(entry)`. Devuelve cuántas quitó. */
    removeWhere(predicate) {
      return this.store.update((state) => {
        let removed = 0;
        for (const [key, entry] of Object.entries(state.schedule)) {
          if (predicate(entry)) { delete state.schedule[key]; removed++; }
        }
        return removed;
      });
    }

    /** Recalcula conflictos de un docente sobre `state` (para usar dentro de store.update). */
    recomputeConflictsIn(state, profId) {
      const professor = state.professors.find((p) => p.id === profId);
      if (!professor) return 0;
      let conflicts = 0;
      for (const [key, entry] of Object.entries(state.schedule)) {
        if (entry.profId !== profId) continue;
        entry.isConflict = !professor.available_slots.includes(key);
        if (entry.isConflict) conflicts++;
      }
      return conflicts;
    }
  }
  NS.ScheduleService = ScheduleService;
})(window.HorarioUTP);
