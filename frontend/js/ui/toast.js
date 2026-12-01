/* Notificador. Contrato: notify(message). Los controladores dependen del contrato, no de esta clase. */
(function (NS) {
  class Toast {
    constructor({ id = "toast", durationMs = NS.config.TOAST_MS, root = document.body } = {}) {
      this.id = id;
      this.durationMs = durationMs;
      this.root = root;
      this.timer = null;
    }
    ensureElement() {
      let el = document.getElementById(this.id);
      if (!el) {
        el = NS.Dom.el("div", "toast-msg");
        el.id = this.id;
        el.setAttribute("role", "status");
        this.root.appendChild(el);
      }
      return el;
    }
    notify(message) {
      const el = this.ensureElement();
      el.textContent = message;
      el.classList.add("show");
      clearTimeout(this.timer);
      this.timer = setTimeout(() => el.classList.remove("show"), this.durationMs);
    }
  }
  NS.Toast = Toast;
})(window.HorarioUTP);
