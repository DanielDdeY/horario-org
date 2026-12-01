"use strict";

const GruposDocentes = (() => {
  const horarios = () => [
    { turno: "M", subgrupo: "P", inicioMin: 480, finMin: 1080, recesos: [{ inicioMin: 720, finMin: 750 }] },
    { turno: "M", subgrupo: "S", inicioMin: 510, finMin: 1110, recesos: [{ inicioMin: 750, finMin: 780 }] },
    { turno: "N", subgrupo: "P", inicioMin: 1080, finMin: 1320, recesos: [] },
    { turno: "N", subgrupo: "S", inicioMin: 1110, finMin: 1350, recesos: [] },
  ];

  function repartir(profesores) {
    const corte = Math.ceil(profesores.length / 2);
    return profesores.map((profesor, i) => {
      const manana = i < corte;
      const indice = manana ? i : i - corte;
      const cantidad = manana ? corte : profesores.length - corte;
      return { ...profesor, grupo: profesor.grupo || {
        turno: manana ? "M" : "N", dias: indice < Math.ceil(cantidad / 2) ? "LMV" : "MJS",
        subgrupo: indice % 2 === 0 ? "P" : "S",
      } };
    });
  }

  function sesionesDeUnaHora(sesiones) {
    return sesiones.flatMap((sesion) => {
      if (!Number.isInteger(sesion.duracionMin) || sesion.duracionMin <= 0 || sesion.duracionMin % 60 !== 0) {
        throw new Error("Para dividir en sesiones de 60 minutos, la carga original debe ser un múltiplo de una hora.");
      }
      return Array.from({ length: sesion.duracionMin / 60 }, () => ({ ...sesion, duracionMin: 60 }));
    });
  }

  function contrario(config, profesorId, dia, inicio, duracion) {
    const plan = config.organizacionDocente;
    const grupo = plan?.profesores.find((p) => p.profesorId === profesorId);
    if (!grupo) return false;
    return !plan.horarios.some((h) => h.turno === grupo.turno && h.subgrupo === grupo.subgrupo &&
      inicio >= h.inicioMin && inicio + duracion <= h.finMin &&
      !h.recesos.some((r) => inicio < r.finMin && inicio + duracion > r.inicioMin));
  }

  return { horarios, repartir, sesionesDeUnaHora, contrario };
})();

if (typeof module !== "undefined") module.exports = GruposDocentes;
