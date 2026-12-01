/*
 * Franjas horarias de 30 min.
 *  - Clave de franja:  "LUNES_0700_0730"  (día + inicio + fin)
 *  - Clave horaria:    "0700_0730"
 */
(function (NS) {
  const { DAYS, SLOT_MINUTES, DAY_START_MIN, DAY_END_MIN } = NS.config;

  const pad = (n) => String(n).padStart(2, "0");
  const hhmm = (minutes) => pad(Math.floor(minutes / 60)) + pad(minutes % 60);

  const TIMES = [];
  for (let m = DAY_START_MIN; m < DAY_END_MIN; m += SLOT_MINUTES) {
    TIMES.push(hhmm(m) + "_" + hhmm(m + SLOT_MINUTES));
  }

  const ORDER = new Map();
  DAYS.forEach((day, i) => TIMES.forEach((time, j) => ORDER.set(`${day}_${time}`, i * 100 + j)));

  const Slots = {
    TIMES,
    PER_WEEK: DAYS.length * TIMES.length,
    HOURS_PER_SLOT: SLOT_MINUTES / 60,

    key: (day, time) => `${day}_${time}`,
    split(slotKey) {
      const [day, a, b] = slotKey.split("_");
      return [day, `${a}_${b}`];
    },
    start: (time) => `${time.slice(0, 2)}:${time.slice(2, 4)}`,
    end: (time) => `${time.slice(5, 7)}:${time.slice(7, 9)}`,
    /** "07:00–07:30" */
    format: (time) => `${Slots.start(time)}–${Slots.end(time)}`,
    isValid: (slotKey) => ORDER.has(slotKey),
    /** Todas las franjas de `day` cuyo inicio ≥ from y fin ≤ to (formato "HHMM"). */
    range(day, from, to) {
      return TIMES.filter((t) => t.slice(0, 4) >= from && t.slice(5) <= to).map((t) => `${day}_${t}`);
    },
    /** Ordena cronológicamente (lunes→domingo) y descarta claves inválidas. */
    sort: (list) => [...list].filter(ORDER.has, ORDER).sort((a, b) => ORDER.get(a) - ORDER.get(b)),
    hours: (count) => count * (SLOT_MINUTES / 60),
  };

  NS.Slots = Slots;
})(window.HorarioUTP);
