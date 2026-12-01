module Domain.GruposDocentes
  ( respetaGrupo, turnoContrario, horariosPorDefecto, organizacionValida ) where

import Data.List (find, nub)
import Domain.Tipos

horariosPorDefecto :: [HorarioGrupo]
horariosPorDefecto =
  [ HorarioGrupo Manana P (Intervalo 480 1080) [Intervalo 720 750]
  , HorarioGrupo Manana S (Intervalo 510 1110) [Intervalo 750 780]
  , HorarioGrupo Noche P (Intervalo 1080 1320) []
  , HorarioGrupo Noche S (Intervalo 1110 1350) []
  ]

organizacionValida :: OrganizacionDocente -> Bool
organizacionValida o =
  length ids == length (nub ids) &&
  all (\(ProfesorId i) -> i > 0) ids &&
  length claves == 4 && length (nub claves) == 4 &&
  all valido (horariosGrupos o)
  where
    ids = map profesorDelGrupo (gruposDocentes o)
    claves = [(jornadaDelHorario h, subgrupoDelHorario h) | h <- horariosGrupos o]
    intervaloOk (Intervalo i f) = 0 <= i && i < f && f <= 1440
    valido h = intervaloOk (intervaloDelHorario h) && all
      (\r -> intervaloOk r && inicioMin r >= inicioMin (intervaloDelHorario h) &&
             finMin r <= finMin (intervaloDelHorario h)) (pausasDelHorario h)

respetaGrupo :: Configuracion -> ProfesorId -> Franja -> Bool
respetaGrupo config profesor franja = case organizacionDocente config of
  Nothing -> True
  Just o -> case find ((== profesor) . profesorDelGrupo) (gruposDocentes o) of
    Nothing -> False
    Just g -> diaFranja franja `elem` diasPermitidos (diasDelGrupo g) && any
      (\h -> subgrupoDelHorario h == subgrupoDelProfesor g &&
        (jornadaDelHorario h == jornadaDelGrupo g || permitirTurnoContrario o) && cabe h franja)
      (horariosGrupos o)

turnoContrario :: Configuracion -> ProfesorId -> Franja -> Bool
turnoContrario config profesor franja = case organizacionDocente config of
  Nothing -> False
  Just o -> case find ((== profesor) . profesorDelGrupo) (gruposDocentes o) of
    Nothing -> False
    Just g -> not (any (\h -> jornadaDelHorario h == jornadaDelGrupo g &&
      subgrupoDelHorario h == subgrupoDelProfesor g && cabe h franja) (horariosGrupos o))

diasPermitidos :: GrupoDias -> [Dia]
diasPermitidos LMV = [Lunes, Miercoles, Viernes]
diasPermitidos MJS = [Martes, Jueves, Sabado]

cabe :: HorarioGrupo -> Franja -> Bool
cabe h (Franja _ i) = inicioMin i >= inicioMin limite && finMin i <= finMin limite &&
  all (\r -> finMin i <= inicioMin r || inicioMin i >= finMin r) (pausasDelHorario h)
  where limite = intervaloDelHorario h
