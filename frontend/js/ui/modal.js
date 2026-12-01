/*
 * Ventanas modales accesibles sobre <dialog> nativo (foco atrapado, Esc para cerrar,
 * clic fuera para cerrar, devuelve el foco al botón que la abrió).
 *   Modal.open(dialog)                → abre un <dialog class="modal"> existente
 *   Modal.close(dialog)
 *   Modal.confirm({ title, message, confirmLabel, tone }) → Promise<boolean>
 */
(function (NS) {
  const { esc } = NS.Format;
  const opener = new WeakMap();

  function wire(dialog) {
    if (dialog.dataset.wired) return;
    dialog.dataset.wired = "1";
    // Clic en el fondo (fuera de la tarjeta) cierra.
    dialog.addEventListener("click", (e) => { if (e.target === dialog) Modal.close(dialog); });
    dialog.addEventListener("click", (e) => { if (e.target.closest("[data-modal-close]")) Modal.close(dialog); });
    dialog.addEventListener("close", () => {
      document.body.classList.toggle("has-modal", !!document.querySelector("dialog.modal[open]"));
      opener.get(dialog)?.focus?.();
    });
  }

  const Modal = {
    open(dialog) {
      wire(dialog);
      opener.set(dialog, document.activeElement);
      if (!dialog.open) dialog.showModal();
      document.body.classList.add("has-modal");
      const first = dialog.querySelector("[autofocus], input:not([type=hidden]):not([readonly]), select, textarea, button:not([data-modal-close])");
      first?.focus();
    },

    close(dialog) {
      if (dialog.open) dialog.close();
    },

    /** Confirmación con botones; tone "danger" pinta la acción en rojo. */
    confirm({ title = "¿Confirmas esta acción?", message = "", confirmLabel = "Confirmar", cancelLabel = "Cancelar", tone = "danger" } = {}) {
      let dialog = document.getElementById("confirmDialog");
      if (!dialog) {
        dialog = document.createElement("dialog");
        dialog.id = "confirmDialog";
        dialog.className = "modal modal-sm";
        dialog.setAttribute("aria-labelledby", "confirmDialogTitle");
        document.body.append(dialog);
      }
      dialog.innerHTML = `<div class="modal-card">
        <div class="modal-icon is-${tone}" aria-hidden="true">${tone === "danger" ? "!" : "?"}</div>
        <h3 id="confirmDialogTitle">${esc(title)}</h3>
        ${message ? `<p class="modal-text">${esc(message)}</p>` : ""}
        <div class="modal-actions">
          <button type="button" class="btn" data-answer="no">${esc(cancelLabel)}</button>
          <button type="button" class="btn ${tone === "danger" ? "danger-solid" : "primary"}" data-answer="yes" id="confirmDialogOk">${esc(confirmLabel)}</button>
        </div>
      </div>`;
      return new Promise((resolve) => {
        let answer = false;
        const onClick = (e) => {
          const b = e.target.closest("[data-answer]");
          if (!b) return;
          answer = b.dataset.answer === "yes";
          Modal.close(dialog);
        };
        dialog.addEventListener("click", onClick);
        dialog.addEventListener("close", () => {
          dialog.removeEventListener("click", onClick);
          resolve(answer);
        }, { once: true });
        Modal.open(dialog);
        dialog.querySelector('[data-answer="no"]').focus();
      });
    },
  };
  NS.Modal = Modal;
})(window.HorarioUTP);
