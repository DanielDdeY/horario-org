"""Audita un trabajo real de la demo contra los datos de sesiones en SQLite.

Desde la raíz: python frontend/tests/auditar-aulas-demo.py 20
"""
import argparse
from collections import Counter, defaultdict
import json
from pathlib import Path
import sqlite3
import tempfile
from urllib.request import Request, urlopen


def consultar(ruta):
    peticion = Request("http://localhost:8088" + ruta, headers={"Authorization": "Demo coordinador"})
    with urlopen(peticion, timeout=30) as respuesta:
        return json.load(respuesta)


def sin_solapes(agenda):
    for intervalos in agenda.values():
        ordenados = sorted(intervalos)
        assert all(a[1] <= b[0] for a, b in zip(ordenados, ordenados[1:])), ordenados


def main():
    argumentos = argparse.ArgumentParser()
    argumentos.add_argument("trabajo", type=int)
    argumentos.add_argument("--bd", type=Path, default=Path(tempfile.gettempdir()) / "horario-organizador-demo" / "horario.db")
    opciones = argumentos.parse_args()
    trabajo = consultar("/trabajos/" + str(opciones.trabajo))
    assert trabajo["estado"] == "terminado", trabajo
    with sqlite3.connect("file:" + opciones.bd.as_posix() + "?mode=ro", uri=True) as bd:
        assert bd.execute("PRAGMA integrity_check").fetchone()[0] == "ok"
        assert bd.execute("PRAGMA foreign_key_check").fetchall() == []
        for version in trabajo["resultado"]["versiones"]:
            horario = consultar("/horarios/" + str(version["horarioId"]))
            catalogo = {s: (c, d) for s, c, d in bd.execute(
                "SELECT s.id, sec.curso_id, s.duracion_min FROM sesiones s JOIN secciones sec ON sec.id=s.seccion_id WHERE sec.periodo_id=? AND s.cerrada=0",
                (horario["periodoId"],))}
            politica = horario["configuracion"]["politicaAulas"]
            permisos = {a["aulaId"]: {(p["cursoId"], p["profesorId"]) for p in a["permisos"]}
                        for a in politica["aulasEspeciales"]}
            especiales = set(politica["cursosEspeciales"])
            ids = [a["sesionId"] for a in horario["asignaciones"]] + horario["sinAsignar"]
            assert len(ids) == len(set(ids)) == len(catalogo) == 864
            assert set(ids) == set(catalogo)
            assert len({c for c, _ in catalogo.values()}) == 294
            assert len(especiales) == 29
            por_aula, por_profesor = defaultdict(list), defaultdict(list)
            uso = Counter()
            en_especial = 0
            for asignacion in horario["asignaciones"]:
                curso, duracion = catalogo[asignacion["sesionId"]]
                aula, profesor, dia = (asignacion[k] for k in ("aulaId", "profesorId", "dia"))
                assert aula in politica["aulasDisponibles"]
                if curso in especiales:
                    assert aula in permisos and (curso, profesor) in permisos[aula], asignacion
                    en_especial += 1
                else:
                    assert aula not in permisos, asignacion
                intervalo = (asignacion["inicioMin"], asignacion["inicioMin"] + duracion)
                por_aula[(aula, dia)].append(intervalo)
                por_profesor[(profesor, dia)].append(intervalo)
                uso[aula] += 1
            sin_solapes(por_aula)
            sin_solapes(por_profesor)
            assert horario["violaciones"] == [] and horario["problemas"] == []
            print(json.dumps({"horario": horario["id"], "asignadas": len(horario["asignaciones"]),
                "pendientes": len(horario["sinAsignar"]), "especialesAsignadas": en_especial,
                "costo": horario["puntaje"]["total"], "estado": version["estadoMotor"],
                "motivos": dict(Counter(m["codigo"] or "varios" for m in horario["motivosSinAsignar"])),
                "usoPorAula": dict(uso), "auditoria": "correcta"}, ensure_ascii=False))


if __name__ == "__main__":
    main()
