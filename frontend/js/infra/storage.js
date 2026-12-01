/*
 * Contrato KeyValueStorage (interfaz mínima, nunca lanza excepciones):
 *     get(key) → string | null      set(key, value) → void      remove(key) → void
 * Las clases que necesiten persistir dependen de este contrato, no de localStorage.
 */
(function (NS) {
  /** Adaptador para localStorage / sessionStorage (tolera modo privado o cuota llena). */
  class BrowserStorage {
    constructor(areaName) {
      this.areaName = areaName;
    }
    get area() {
      try { return window[this.areaName]; } catch { return null; }
    }
    get(key) {
      try { return this.area?.getItem(key) ?? null; } catch { return null; }
    }
    set(key, value) {
      try { this.area?.setItem(key, value); } catch { /* sin espacio o bloqueado */ }
    }
    remove(key) {
      try { this.area?.removeItem(key); } catch { /* ignorar */ }
    }
  }

  /** Implementación en memoria: útil para pruebas o cuando el navegador bloquea el almacenamiento. */
  class MemoryStorage {
    constructor() { this.data = new Map(); }
    get(key) { return this.data.has(key) ? this.data.get(key) : null; }
    set(key, value) { this.data.set(key, String(value)); }
    remove(key) { this.data.delete(key); }
  }

  /** Utilidades JSON sobre cualquier KeyValueStorage. */
  const json = {
    read(storage, key) {
      try { return JSON.parse(storage.get(key)); } catch { return null; }
    },
    write(storage, key, value) {
      storage.set(key, JSON.stringify(value));
    },
  };

  NS.BrowserStorage = BrowserStorage;
  NS.MemoryStorage = MemoryStorage;
  NS.jsonStorage = json;
})(window.HorarioUTP);
