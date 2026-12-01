/* Marcar disponibilidad con clic, arrastre (puntero) o teclado sobre la cuadrícula. */
(function (NS) {
  class AvailabilityPainter {
    /**
     * @param tbody cuerpo de la tabla   @param model PortalModel
     * @param paintCell (td) => void      @param onEdit () => void
     * @param isEnabled () => boolean     (solo la pestaña de disponibilidad es editable)
     */
    constructor({ tbody, model, paintCell, onEdit, isEnabled }) {
      Object.assign(this, { tbody, model, paintCell, onEdit, isEnabled });
      this.painting = null; // true = marcando, false = desmarcando, null = inactivo
      this.suppressClick = false;
      this.bind();
    }

    set(cell, on) {
      this.model.setSlot(cell.dataset.slot, on);
      this.paintCell(cell);
    }
    toggle(cell) {
      this.set(cell, !this.model.picked.has(cell.dataset.slot));
      this.onEdit();
    }

    bind() {
      const { tbody, model } = this;
      tbody.addEventListener("pointerdown", (e) => {
        const cell = e.target.closest(".pick-cell");
        if (!cell || !this.isEnabled() || e.pointerType === "touch" || e.button !== 0) return;
        e.preventDefault();
        this.painting = !model.picked.has(cell.dataset.slot);
        this.set(cell, this.painting);
        this.suppressClick = true;
      });
      document.addEventListener("pointermove", (e) => {
        if (this.painting === null) return;
        const cell = document.elementFromPoint(e.clientX, e.clientY)?.closest(".pick-cell");
        if (cell && model.picked.has(cell.dataset.slot) !== this.painting) this.set(cell, this.painting);
      });
      document.addEventListener("pointerup", () => {
        if (this.painting === null) return;
        this.painting = null;
        this.onEdit();
        setTimeout(() => { this.suppressClick = false; }, 0);
      });
      tbody.addEventListener("click", (e) => {
        const cell = e.target.closest(".pick-cell");
        if (!cell || !this.isEnabled() || this.suppressClick) return;
        this.toggle(cell);
      });
      tbody.addEventListener("keydown", (e) => this.onKey(e));
    }

    onKey(event) {
      const cell = event.target.closest(".pick-cell");
      if (!cell || !this.isEnabled()) return;
      if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        this.toggle(cell);
        return;
      }
      const moves = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowDown: [1, 0], ArrowUp: [-1, 0] };
      const move = moves[event.key];
      if (!move) return;
      event.preventDefault();
      const target = this.tbody.rows[cell.parentElement.rowIndex - 1 + move[0]]?.cells[cell.cellIndex + move[1]];
      if (target?.classList.contains("pick-cell")) target.focus();
    }
  }
  NS.AvailabilityPainter = AvailabilityPainter;
})(window.HorarioUTP);
