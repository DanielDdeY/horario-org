/*
 * Atajos para rellenar disponibilidad. Cada preset es una estrategia pura:
 *     apply(picked: Set, approved: Set) → Set
 * Para añadir uno nuevo basta con agregarlo a la lista (no se toca el controlador).
 */
(function (NS) {
  const { Slots } = NS;
  const WEEKDAYS = NS.config.DAYS.slice(0, 5);

  const addRange = (picked, days, from, to) => {
    const next = new Set(picked);
    days.forEach((d) => Slots.range(d, from, to).forEach((s) => next.add(s)));
    return next;
  };

  NS.FILL_PRESETS = Object.freeze([
    { id: "morning", label: "Mañanas L–V (07:00–13:00)", apply: (p) => addRange(p, WEEKDAYS, "0700", "1300") },
    { id: "afternoon", label: "Tardes L–V (13:00–18:00)", apply: (p) => addRange(p, WEEKDAYS, "1300", "1800") },
    { id: "night", label: "Noches L–V (18:00–22:30)", apply: (p) => addRange(p, WEEKDAYS, "1800", "2230") },
    { id: "saturday", label: "Sábado por la mañana (08:00–13:00)", apply: (p) => addRange(p, ["SABADO"], "0800", "1300") },
    { id: "approved", label: "Volver a mi horario aprobado", apply: (_, approved) => new Set(approved) },
    { id: "clear", label: "Vaciar todo", apply: () => new Set(), tone: "danger" },
  ]);
})(window.HorarioUTP);
