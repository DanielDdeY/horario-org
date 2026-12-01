/*
 * Modelo del portal docente: qué docente se está viendo y su "copia de trabajo"
 * (disponibilidad y cursos elegidos, mensaje y si hay cambios sin enviar).
 * No toca el DOM.
 */
(function (NS) {
  const { Slots, config } = NS;

  class PortalModel {
    /** @param preferences KeyValueStorage (recuerda qué docente se ve) */
    constructor({ queries, schedule, proposals, drafts, preferences }) {
      Object.assign(this, { queries, schedule, proposals, drafts, preferences });
      const saved = preferences.get(config.LOCAL_KEYS.profCurrent);
      this.meId = queries.professorById(saved) ? saved : queries.professors[0].id;
      this.picked = new Set();
      this.chosen = new Set();
      this.note = "";
      this.isDraft = false;
      this.approvedCache = { slots: null, set: null };
      this.loadWorking();
    }

    get me() { return this.queries.professorById(this.meId) || this.queries.professors[0]; }
    get pending() { return this.proposals.pendingOf(this.me.id); }
    get approved() {
      const slots = this.me.available_slots;
      if (this.approvedCache.slots !== slots) this.approvedCache = { slots, set: new Set(slots) };
      return this.approvedCache.set;
    }
    classAt(slotKey) {
      const entry = this.schedule.entryAt(slotKey);
      return entry?.profId === this.me.id ? entry : null;
    }
    get scheduledHours() { return this.schedule.hoursOf(this.me.id); }

    selectProfessor(profId) {
      this.meId = profId;
      this.preferences.set(config.LOCAL_KEYS.profCurrent, profId);
      this.loadWorking();
    }

    /** Parte de: borrador > propuesta pendiente > horario aprobado. */
    loadWorking() {
      this.meId = this.me.id;
      const draft = this.drafts.get(this.meId);
      const pending = this.pending;
      const source =
        draft ||
        (pending
          ? { slots: pending.slots, courses: pending.courses.map((c) => c.code), note: pending.note }
          : { slots: this.me.available_slots, courses: this.me.courseCodes || [], note: "" });
      this.picked = new Set(Slots.sort(source.slots || []));
      this.chosen = new Set((source.courses || []).filter((code) => this.queries.courseByCode(code)));
      this.note = source.note || "";
      this.isDraft = !!draft;
    }

    persistDraft() {
      this.isDraft = true;
      this.drafts.save(this.meId, { slots: Slots.sort(this.picked), courses: [...this.chosen], note: this.note });
    }

    setSlot(slotKey, on) {
      on ? this.picked.add(slotKey) : this.picked.delete(slotKey);
    }
    replacePicked(set) { this.picked = new Set(set); }
    toggleCourse(code) {
      this.chosen.has(code) ? this.chosen.delete(code) : this.chosen.add(code);
    }
    setNote(text) { this.note = text; }

    discardDraft() {
      this.drafts.drop(this.meId);
      this.isDraft = false;
      this.loadWorking();
    }

    submit() {
      if (!this.picked.size) return { ok: false, reason: "no-slots" };
      const result = this.proposals.submit(this.meId, {
        slots: [...this.picked], courseCodes: [...this.chosen], note: this.note,
      });
      this.drafts.drop(this.meId);
      this.isDraft = false;
      this.loadWorking();
      return { ok: true, updated: result.updated };
    }

    withdraw(proposalId) {
      this.proposals.withdraw(proposalId);
      if (!this.isDraft) this.loadWorking();
    }

    /** Resumen de cambios entre lo propuesto y lo aprobado. */
    diff() {
      const { picked, approved } = this;
      return {
        added: Slots.hours([...picked].filter((s) => !approved.has(s)).length),
        removed: Slots.hours([...approved].filter((s) => !picked.has(s)).length),
        lostClasses: [...approved, ...picked].filter((s) => this.classAt(s) && !picked.has(s)).length,
        shortHours: (this.me.assigned_hours || 0) - Slots.hours(picked.size),
      };
    }

    /** Tras un cambio externo de datos: conserva el borrador o recarga. */
    refreshFromStore() {
      if (!this.queries.professorById(this.meId)) this.meId = this.queries.professors[0].id;
      if (!this.isDraft) this.loadWorking();
    }
  }
  NS.PortalModel = PortalModel;
})(window.HorarioUTP);
