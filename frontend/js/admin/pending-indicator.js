/* Contador de propuestas pendientes en la barra superior y en el menú de notificaciones. */
(function (NS) {
  const { plural } = NS.Format;
  class PendingIndicator {
    constructor({ countEl, notifEl, proposals }) {
      Object.assign(this, { countEl, notifEl, proposals });
    }
    get count() { return this.proposals.pendingCount(); }
    render() {
      const n = this.count;
      this.countEl.textContent = n ? String(n) : "";
      this.notifEl.innerHTML = n
        ? `<strong>Propuestas:</strong> ${n} ${plural(n, "propuesta docente pendiente", "propuestas docentes pendientes")} de revisión.`
        : `<strong>Propuestas:</strong> no hay propuestas pendientes.`;
    }
  }
  NS.PendingIndicator = PendingIndicator;
})(window.HorarioUTP);
