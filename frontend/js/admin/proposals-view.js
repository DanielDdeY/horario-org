/* Módulo "Propuestas": bandeja, detalle y decisión de coordinación. */
(function (NS) {
  const { Dom, ProposalTemplates: T, Slots } = NS;
  const { esc, hours, plural } = NS.Format;

  class ProposalsView {
    /**
     * @param proposals ProposalService  @param queries CatalogQueries
     * @param onDecision () => void       @param onOpenPlanner (profId) => void
     */
    constructor({ root, proposals, queries, notifier, onDecision, onOpenPlanner, access = { can: () => true, guard: () => true } }) {
      Object.assign(this, { root, proposals, queries, notifier, onDecision, onOpenPlanner, access });
      this.filter = "pendiente";
      this.selectedId = null;
      this.els = {
        tabs: Dom.$("#proposalTabs", root), count: Dom.$("#proposalCountLabel", root),
        list: Dom.$("#proposalList", root), detail: Dom.$("#proposalDetail", root),
      };
      this.bind();
    }

    bind() {
      const { tabs, list, detail } = this.els;
      Dom.on(tabs, "click", "button[data-status]", (_, b) => { this.filter = b.dataset.status; this.render(); });
      Dom.on(list, "click", "[data-proposal]", (_, card) => {
        this.selectedId = card.dataset.proposal;
        this.render();
        Dom.$(`[data-proposal="${CSS.escape(this.selectedId)}"]`, list)?.focus({ preventScroll: true });
      });
      detail.addEventListener("change", (e) => { if (e.target.dataset.approveCourse !== undefined) this.updateApproveLabel(); });
      Dom.on(detail, "click", "[data-action]", (_, btn) => {
        const action = btn.dataset.action;
        if (action === "approve") this.decide(true);
        if (action === "reject") this.decide(false);
        if (action === "open-planner") this.onOpenPlanner(this.proposals.byId(this.selectedId).profId);
      });
    }

    render() {
      const { tabs, count, list } = this.els;
      NS.Components.setPressed(Dom.$$("button", tabs), (b) => b.dataset.status === this.filter);
      const items = this.proposals.inbox(this.filter);
      count.textContent = `${items.length} ${plural(items.length, "propuesta", "propuestas")}`;
      if (!items.some((p) => p.id === this.selectedId)) this.selectedId = items[0]?.id ?? null;
      list.innerHTML = items.length
        ? items.map((p) => this.inboxHtml(p)).join("")
        : `<div class="empty-note">No hay propuestas en esta bandeja.</div>`;
      this.renderDetail();
    }

    inboxHtml(proposal) {
      const prof = this.queries.professorById(proposal.profId);
      return T.inboxItem({
        proposal,
        professorName: prof?.name || "Docente eliminado",
        facultyName: this.queries.facultyName(prof?.facultyId),
        active: proposal.id === this.selectedId,
        partial: proposal.status === "aprobada" && proposal.courses.some((c) => c.decision === "rechazado"),
      });
    }

    renderDetail() {
      const box = this.els.detail;
      const proposal = this.proposals.byId(this.selectedId);
      if (!proposal) {
        box.innerHTML = `<div class="empty-note">Selecciona una propuesta para revisarla.</div>`;
        return;
      }
      const review = this.proposals.review(proposal);
      if (!review) {
        box.innerHTML = `<div class="empty-note">El docente de esta propuesta ya no está registrado.</div>`;
        return;
      }
      const { professor, pending, lostBlocks, proposedHours } = review;
      const coursesHtml = proposal.courses
        .map((pc) => {
          const course = this.queries.courseByCode(pc.code);
          return T.courseRow({
            pc, course, pending,
            facultyName: this.queries.facultyName(course?.facultyId),
            professorFacultyId: professor.facultyId,
            alreadyTeaches: this.queries.teachesCourse(professor, pc.code),
            otherTeachers: this.queries.teachersOf(pc.code).filter((t) => t.id !== professor.id).length,
          });
        })
        .join("");
      const warnings = [];
      if (pending && proposedHours < professor.assigned_hours) {
        warnings.push(`La disponibilidad propuesta (${hours(proposedHours)}) es menor que la carga requerida (${hours(professor.assigned_hours)}).`);
      }
      if (lostBlocks) {
        warnings.push(`Si apruebas, ${lostBlocks} ${plural(lostBlocks, "bloque ya programado quedará", "bloques ya programados quedarán")} fuera de su nueva disponibilidad y se marcarán con conflicto en el planificador.`);
      }
      box.innerHTML = T.detail({
        proposal, review, coursesHtml, warnings,
        facultyName: this.queries.facultyName(professor.facultyId),
      });
      this.updateApproveLabel();
    }

    approvedCodes() {
      return Dom.$$("[data-approve-course]:checked", this.els.detail).map((i) => i.dataset.approveCourse);
    }

    updateApproveLabel() {
      const btn = Dom.$("#btnApproveProposal", this.els.detail);
      if (!btn) return;
      const n = this.approvedCodes().length;
      btn.textContent = n ? `Aprobar horario y ${n} ${plural(n, "curso", "cursos")}` : "Aprobar solo el horario";
    }

    async decide(approve) {
      if (!this.access.guard("proposals.decide")) return;
      if (!approve) {
        const name = this.queries.professorById(this.proposals.byId(this.selectedId)?.profId)?.name || "este docente";
        const ok = await NS.Modal.confirm({
          title: `¿Rechazar la propuesta de ${name}?`,
          message: "Su disponibilidad actual no cambiará. Te recomendamos dejar un comentario explicando el motivo.",
          confirmLabel: "Rechazar propuesta",
        });
        if (!ok) return;
      }
      const id = this.selectedId;
      const note = Dom.$("#decisionNote", this.els.detail)?.value.trim() || "";
      if (approve) {
        const r = this.proposals.approve(id, { approvedCodes: this.approvedCodes(), note });
        if (!r) return;
        this.notifier.notify(
          `✅ Propuesta de ${r.professor.name} aprobada: ${hours(r.hours)} disponibles` +
            (r.addedCourses ? `, ${r.addedCourses} ${plural(r.addedCourses, "curso nuevo", "cursos nuevos")}` : "") +
            (r.conflicts ? `. ⚠️ ${r.conflicts} bloques quedaron en conflicto.` : "."),
        );
      } else {
        const r = this.proposals.reject(id, { note });
        if (!r) return;
        this.notifier.notify(`Propuesta de ${r.professor.name} rechazada. Su disponibilidad no cambió.`);
      }
      this.onDecision();
      this.render();
    }
  }
  NS.ProposalsView = ProposalsView;
})(window.HorarioUTP);
