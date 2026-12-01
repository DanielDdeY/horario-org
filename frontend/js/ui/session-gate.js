/* Pantalla de "sesión cerrada" local (demostración) y su recuerdo durante la pestaña. */
(function (NS) {
  class SessionGate {
    /**
     * @param storage  KeyValueStorage (sessionStorage)   @param key clave de la marca "sesión cerrada"
     * @param onChange (signedOut:boolean) => void        muestra/oculta las vistas de la página
     */
    constructor({ storage, key, navbar, signedOutPanel, menus, focusOnReturn, onChange }) {
      this.storage = storage;
      this.key = key;
      this.navbar = navbar;
      this.panel = signedOutPanel;
      this.menus = menus;
      this.focusOnReturn = focusOnReturn;
      this.onChange = onChange;

      document.addEventListener("click", (event) => {
        if (event.target.closest("#logout")) this.signOut();
        if (event.target.closest("#demoEntry")) this.signIn();
      });
      window.addEventListener("pageshow", () => this.apply());
    }
    get isSignedOut() { return this.storage.get(this.key) === "1"; }
    apply() {
      const out = this.isSignedOut;
      this.menus?.close();
      this.navbar.hidden = out;
      this.panel.hidden = !out;
      this.onChange(out);
      if (out) NS.Dom.$("#demoEntry", this.panel)?.focus();
    }
    signOut() {
      this.storage.set(this.key, "1");
      this.apply();
    }
    signIn() {
      this.storage.remove(this.key);
      this.apply();
      this.focusOnReturn?.focus();
    }
  }
  NS.SessionGate = SessionGate;
})(window.HorarioUTP);
