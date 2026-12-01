/* Datos semilla: facultades, cursos extra, propuestas y horario demo. Solo datos. */
(function (NS) {
  const { Slots } = NS;
  NS.seed = NS.seed || {};

  NS.seed.faculties = [
  { id: "fac_ing", name: "Ingeniería", color: "#3f6fd8" },
  {
    id: "fac_med",
    name: "Medicina y Ciencias de la Salud",
    color: "#d0435b",
  },
  { id: "fac_hum", name: "Humanidades", color: "#a145c4" },
  { id: "fac_cie", name: "Ciencias Básicas", color: "#1f8a70" },
  { id: "fac_neg", name: "Negocios", color: "#d98a1c" },
  { id: "fac_der", name: "Derecho", color: "#8a5a2b" },
];
  NS.seed.deptToFaculty = {
  "Ingeniería de Sistemas": "fac_ing",
  "Ingeniería Industrial": "fac_ing",
  "Ingeniería Civil": "fac_ing",
  "Contabilidad y Finanzas": "fac_neg",
  Administración: "fac_neg",
  "Administración y Economía": "fac_neg",
  "Ciencias Básicas": "fac_cie",
  Derecho: "fac_der",
  Humanidades: "fac_hum",
  "Humanidades y Psicología": "fac_hum",
};
  NS.seed.extraCourses = [
  {
    code: "MED10",
    name: "Anatomía Humana",
    type: "Laboratorio",
    room: "Lab Anatomía",
    color: "#B91C1C",
    facultyId: "fac_med",
    hours: 6,
  },
  {
    code: "MED20",
    name: "Fisiología Humana",
    type: "Aula",
    room: "Pab. E-201",
    color: "#BE185D",
    facultyId: "fac_med",
    hours: 4,
  },
  {
    code: "MED30",
    name: "Bioquímica Médica",
    type: "Laboratorio",
    room: "Lab Bioquímica",
    color: "#9F1239",
    facultyId: "fac_med",
    hours: 4,
  },
  {
    code: "MED40",
    name: "Biofísica",
    type: "Aula",
    room: "Pab. E-105",
    color: "#0E7490",
    facultyId: "fac_med",
    hours: 3,
  },
  {
    code: "MED50",
    name: "Bioestadística",
    type: "Aula",
    room: "Pab. E-106",
    color: "#047857",
    facultyId: "fac_med",
    hours: 3,
  },
  {
    code: "HUM30",
    name: "Redacción Académica",
    type: "Aula",
    room: "Pab. D-103",
    color: "#7E22CE",
    facultyId: "fac_hum",
    hours: 3,
  },
];


  NS.seed.buildProposals = function () {
  const make = (id, profId, submitted, codes, slots, note) => ({
    id,
    profId,
    submitted,
    courses: codes.map((code) => ({ code, decision: null })),
    slots,
    note,
    status: "pendiente",
    decisionNote: "",
    decidedAt: null,
    previousSlots: null,
  });
  const list = [
    make(
      "prop_1",
      "prof_13",
      "2026-11-17",
      ["FIS10", "MED40"],
      [
        ...Slots.range("LUNES", "1330", "1900"),
        ...Slots.range("MARTES", "1330", "1900"),
        ...Slots.range("MIERCOLES", "1330", "1900"),
        ...Slots.range("JUEVES", "1330", "1900"),
        ...Slots.range("SABADO", "0800", "1200"),
      ],
      "Además de Física 1, postulo a Biofísica para Medicina: tengo experiencia en física médica. Libero los viernes por la tarde y sumo los sábados en la mañana.",
    ),
    make(
      "prop_2",
      "prof_3",
      "2026-11-18",
      ["1117N", "MED50"],
      [
        ...Slots.range("MARTES", "0730", "1800"),
        ...Slots.range("JUEVES", "0730", "1800"),
        ...Slots.range("SABADO", "0700", "1300"),
      ],
      "Postulo a Bioestadística en Medicina. Reduzco el sábado hasta la 1:00 p. m.",
    ),
    make(
      "prop_3",
      "prof_11",
      "2026-11-19",
      ["HUM10", "HUM20", "HUM30"],
      [
        ...Slots.range("LUNES", "1830", "2200"),
        ...Slots.range("MARTES", "1830", "2200"),
        ...Slots.range("MIERCOLES", "1830", "2200"),
        ...Slots.range("JUEVES", "1830", "2200"),
        ...Slots.range("VIERNES", "1830", "2200"),
        ...Slots.range("SABADO", "0900", "1300"),
      ],
      "Amplío mi disponibilidad a viernes y sábado para poder dictar también Redacción Académica.",
    ),
    make(
      "prop_4",
      "prof_10",
      "2026-11-20",
      ["SIS50", "SIS60", "SIS90"],
      [
        ...Slots.range("MARTES", "0800", "1700"),
        ...Slots.range("JUEVES", "0800", "1700"),
        ...Slots.range("SABADO", "0800", "1700"),
      ],
      "Postulo también a Computación en la Nube (certificación AWS vigente).",
    ),
    make(
      "prop_5",
      "prof_7",
      "2026-11-21",
      ["ADM15", "ADM25", "CON30"],
      [
        ...Slots.range("LUNES", "1400", "2030"),
        ...Slots.range("MIERCOLES", "1400", "2030"),
        ...Slots.range("VIERNES", "1400", "2030"),
      ],
      "Me gustaría dictar Costos Aplicados. Este ciclo ya no podré los sábados.",
    ),
    make(
      "prop_6",
      "prof_16",
      "2026-11-12",
      ["ECO10", "ECO20", "MED20"],
      [
        ...Slots.range("LUNES", "0700", "1200"),
        ...Slots.range("MIERCOLES", "0700", "1200"),
      ],
      "Propongo dictar Fisiología Humana además de Economía.",
    ),
  ];
  Object.assign(list[5], {
    status: "rechazada",
    decidedAt: "2026-11-14",
    decisionNote:
      "Fisiología requiere formación médica. Además, 10 h no cubren la carga requerida.",
    courses: list[5].courses.map((c) => ({
      ...c,
      decision: "rechazado",
    })),
  });
  return list;
}
  /** Clases de ejemplo: franja, docente y posición del curso en su lista. */
  NS.seed.demoAssignments = [
    { slot: "LUNES_0700_0730", profId: "prof_1", courseIndex: 0 },
    { slot: "LUNES_0730_0800", profId: "prof_1", courseIndex: 0 },
    { slot: "LUNES_0800_0830", profId: "prof_1", courseIndex: 0 },
    { slot: "LUNES_0830_0900", profId: "prof_2", courseIndex: 0 },
    { slot: "LUNES_0900_0930", profId: "prof_2", courseIndex: 0 },
    { slot: "MARTES_0830_0900", profId: "prof_3", courseIndex: 0 },
    { slot: "MARTES_0900_0930", profId: "prof_3", courseIndex: 0 },
    { slot: "MARTES_1400_1430", profId: "prof_1", courseIndex: 1 },
    { slot: "MARTES_1430_1500", profId: "prof_1", courseIndex: 1 },
    { slot: "MIERCOLES_0700_0730", profId: "prof_2", courseIndex: 0 },
    { slot: "MIERCOLES_0730_0800", profId: "prof_2", courseIndex: 0 },
    { slot: "MIERCOLES_1830_1900", profId: "prof_4", courseIndex: 0 },
    { slot: "MIERCOLES_1900_1930", profId: "prof_4", courseIndex: 0 },
    { slot: "JUEVES_0830_0900", profId: "prof_3", courseIndex: 1 },
    { slot: "JUEVES_0900_0930", profId: "prof_3", courseIndex: 1 },
    { slot: "JUEVES_1400_1430", profId: "prof_1", courseIndex: 1 },
    { slot: "VIERNES_0700_0730", profId: "prof_2", courseIndex: 1 },
    { slot: "VIERNES_0730_0800", profId: "prof_2", courseIndex: 1 },
    { slot: "VIERNES_1830_1900", profId: "prof_4", courseIndex: 1 },
    { slot: "SABADO_0800_0830", profId: "prof_5", courseIndex: 0 },
    { slot: "SABADO_0830_0900", profId: "prof_5", courseIndex: 0 },
    { slot: "SABADO_0900_0930", profId: "prof_5", courseIndex: 1 },
    { slot: "SABADO_0930_1000", profId: "prof_5", courseIndex: 1 },
  ];
})(window.HorarioUTP);
