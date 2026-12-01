/* Ciclo de vida de las propuestas docentes: enviar, retirar, aprobar y rechazar. */
(function (NS) {
  const { Slots } = NS;

  /** Reloj inyectable (permite fijar la fecha en pruebas). */
  NS.SystemClock = {
    todayISO: () => new Date().toLocaleDateString("en-CA"),
  };

  const STATUS = Object.freeze({ PENDING: "pendiente", APPROVED: "aprobada", REJECTED: "rechazada" });

  class ProposalService {
    constructor(store, queries, schedule, clock = NS.SystemClock) {
      this.store = store;
      this.queries = queries;
      this.schedule = schedule;
      this.clock = clock;
    }
    get proposals() { return this.store.state.proposals; }

    byId(id) { return this.proposals.find((p) => p.id === id) || null; }
    pendingCount() { return this.proposals.filter((p) => p.status === STATUS.PENDING).length; }
    pendingOf(profId) {
      return this.proposals.find((p) => p.profId === profId && p.status === STATUS.PENDING) || null;
    }
    /** Propuestas de un docente, la más reciente primero. */
    ofProfessor(profId) {
      return this.proposals
        .filter((p) => p.profId === profId)
        .sort((a, b) => b.submitted.localeCompare(a.submitted));
    }
    /** Bandeja de coordinación: pendientes primero y luego por fecha descendente. */
    inbox(status) {
      return this.proposals
        .filter((p) => status === "todas" || p.status === status)
        .sort(
          (a, b) =>
            (b.status === STATUS.PENDING) - (a.status === STATUS.PENDING) ||
            b.submitted.localeCompare(a.submitted),
        );
    }

    /** Compara la propuesta con la disponibilidad vigente (o la previa si ya se decidió). */
    review(proposal) {
      const professor = this.queries.professorById(proposal.profId);
      if (!professor) return null;
      const pending = proposal.status === STATUS.PENDING;
      const baseline = new Set(pending ? professor.available_slots : proposal.previousSlots || professor.available_slots);
      const proposed = new Set(proposal.slots);
      return {
        professor,
        pending,
        baseline,
        proposed,
        addedCount: proposal.slots.filter((s) => !baseline.has(s)).length,
        removedCount: [...baseline].filter((s) => !proposed.has(s)).length,
        lostBlocks: pending
          ? this.schedule.entriesOf(professor.id).filter(([key]) => !proposed.has(key)).length
          : 0,
        proposedHours: Slots.hours(proposal.slots.length),
      };
    }

    /** Crea la propuesta o actualiza la que ya está pendiente. */
    submit(profId, { slots, courseCodes, note }) {
      const data = {
        profId,
        submitted: this.clock.todayISO(),
        courses: courseCodes.map((code) => ({ code, decision: null })),
        slots: Slots.sort(slots),
        note: note.trim(),
        status: STATUS.PENDING,
        decisionNote: "",
        decidedAt: null,
        previousSlots: null,
      };
      return this.store.update((state) => {
        const existing = state.proposals.find((p) => p.profId === profId && p.status === STATUS.PENDING);
        if (existing) {
          Object.assign(existing, data);
          return { proposal: existing, updated: true };
        }
        const proposal = { id: "prop_" + Date.now().toString(36), ...data };
        state.proposals.push(proposal);
        return { proposal, updated: false };
      });
    }

    withdraw(id) {
      this.store.update((state) => { state.proposals = state.proposals.filter((p) => p.id !== id); });
    }

    reject(id, { note = "" } = {}) {
      return this.store.update((state) => {
        const proposal = state.proposals.find((p) => p.id === id);
        const professor = state.professors.find((p) => p.id === proposal?.profId);
        if (!proposal || !professor) return null;
        this.close(proposal, professor, STATUS.REJECTED, note);
        proposal.courses.forEach((c) => { c.decision = "rechazado"; });
        return { professor };
      });
    }

    /** Aprueba el horario y solo los cursos indicados en `approvedCodes`. */
    approve(id, { approvedCodes = [], note = "" } = {}) {
      return this.store.update((state) => {
        const proposal = state.proposals.find((p) => p.id === id);
        const professor = state.professors.find((p) => p.id === proposal?.profId);
        if (!proposal || !professor) return null;
        this.close(proposal, professor, STATUS.APPROVED, note);
        professor.available_slots = [...proposal.slots];
        professor.available_hours = Slots.hours(proposal.slots.length);
        let addedCourses = 0;
        proposal.courses.forEach((pc) => {
          pc.decision = approvedCodes.includes(pc.code) ? "aprobado" : "rechazado";
          const exists = state.catalog.some((c) => c.code === pc.code);
          if (pc.decision === "aprobado" && exists && !professor.courseCodes.includes(pc.code)) {
            professor.courseCodes.push(pc.code);
            addedCourses++;
          }
        });
        const conflicts = this.schedule.recomputeConflictsIn(state, professor.id);
        return { professor, hours: professor.available_hours, addedCourses, conflicts };
      });
    }

    close(proposal, professor, status, note) {
      proposal.previousSlots = [...professor.available_slots];
      proposal.decidedAt = this.clock.todayISO();
      proposal.decisionNote = note.trim();
      proposal.status = status;
    }
  }

  ProposalService.STATUS = STATUS;
  NS.ProposalService = ProposalService;
})(window.HorarioUTP);
