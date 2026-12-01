/*
 * Arrastrar y soltar con delegación de eventos.
 *  - Origen:  cualquier elemento con  data-drag-source="pool|table"  (+ data-prof-id, data-course-code, data-from-slot)
 *  - Destino: cualquier elemento con  data-drop-slot="LUNES_0700_0730"
 * Al ser delegado, funciona igual para la semana, la vista de un día y el panel de cursos
 * sin volver a enlazar eventos tras cada render.
 */
(function (NS) {
  class ScheduleDragDrop {
    /** @param onDrop ({ slotKey, profId, courseCode, fromSlotKey }) => void */
    constructor({ onDrop }) {
      this.onDrop = onDrop;
      this.dragged = null;

      document.addEventListener("dragstart", (e) => this.start(e));
      document.addEventListener("dragend", () => this.end());
      document.addEventListener("dragover", (e) => this.over(e));
      document.addEventListener("dragleave", (e) => e.target.closest?.("[data-drop-slot]")?.classList.remove("is-drag-over"));
      document.addEventListener("drop", (e) => this.drop(e));
    }

    start(event) {
      const source = event.target.closest?.("[data-drag-source]");
      if (!source) return;
      const { dragSource, profId, courseCode, fromSlot } = source.dataset;
      this.dragged = { source: dragSource, profId, courseCode, fromSlotKey: fromSlot || null };
      event.dataTransfer.setData("text/plain", JSON.stringify(this.dragged));
      event.dataTransfer.effectAllowed = dragSource === "table" ? "move" : "copyMove";
      source.classList.add("is-dragging");
      document.body.classList.add("is-dragging");
    }

    end() {
      this.dragged = null;
      document.body.classList.remove("is-dragging");
      document.querySelectorAll(".is-dragging, .is-drag-over").forEach((n) => n.classList.remove("is-dragging", "is-drag-over"));
    }

    over(event) {
      if (!this.dragged) return;
      const summary = event.target.closest?.("[data-open-on-drag]");
      if (summary) {
        event.preventDefault();
        summary.parentElement.open = true;
      }
      const target = event.target.closest?.("[data-drop-slot]");
      if (!target) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = "move";
      target.classList.add("is-drag-over");
    }

    drop(event) {
      const target = event.target.closest?.("[data-drop-slot]");
      if (!target || !this.dragged) return;
      event.preventDefault();
      target.classList.remove("is-drag-over");
      const { profId, courseCode, fromSlotKey } = this.dragged;
      this.end();
      this.onDrop({ slotKey: target.dataset.dropSlot, profId, courseCode, fromSlotKey });
    }
  }
  NS.ScheduleDragDrop = ScheduleDragDrop;
})(window.HorarioUTP);
