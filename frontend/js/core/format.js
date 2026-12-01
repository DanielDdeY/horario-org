/* Formato de texto, fechas y horas. Funciones puras. */
(function (NS) {
  const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const TITLES = /^(Ing\.|Dr\.|Dra\.|Mg\.|Lic\.)\s*/;

  const Format = {
    /** Escapa texto para insertarlo de forma segura en HTML. */
    esc: (value) => String(value ?? "").replace(/[&<>"']/g, (ch) => ESCAPES[ch]),
    hours: (n) => `${n.toLocaleString("es-PE")} h`,
    number: (n) => n.toLocaleString("es-PE"),
    date: (iso) =>
      iso
        ? new Date(iso + "T12:00:00").toLocaleDateString("es-PE", {
            day: "numeric", month: "short", year: "numeric",
          })
        : "",
    initials: (name) =>
      name.replace(TITLES, "").split(" ").slice(0, 2).map((w) => w[0]).join(""),
    /** "Medicina y Ciencias de la Salud" → "Medicina" (para chips compactos). */
    shortFaculty: (name) => name.replace(/ y Ciencias de la Salud$/, ""),
    plural: (n, one, many) => (n === 1 ? one : many),
  };

  NS.Format = Format;
})(window.HorarioUTP);
