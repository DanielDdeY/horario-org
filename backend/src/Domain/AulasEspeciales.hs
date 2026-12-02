module Domain.AulasEspeciales (admiteAula, controlaAulas, politicaValida) where

import Data.List (find, nub)
import Domain.Tipos

controlaAulas :: Configuracion -> Bool
controlaAulas = maybe False (const True) . politicaAulas

admiteAula :: Configuracion -> CursoId -> ProfesorId -> AulaId -> Bool
admiteAula config curso profesor aula = case politicaAulas config of
  Nothing -> True
  Just politica -> aula `elem` aulasDisponibles politica &&
    case find ((== aula) . aulaDelPermiso) (permisosAulasEspeciales politica) of
      Nothing -> curso `notElem` cursosEspeciales politica
      Just especial -> curso `elem` cursosEspeciales politica &&
        PermisoAula curso profesor `elem` permisosDelAula especial

politicaValida :: PoliticaAulas -> Bool
politicaValida p = not (null salas) && unicos salas && unicos cursos && unicos especiales &&
  all (\(AulaId i) -> i > 0) salas && all (\(CursoId i) -> i > 0) cursos &&
  all (`elem` salas) especiales && all valida (permisosAulasEspeciales p)
  where
    salas = aulasDisponibles p
    cursos = cursosEspeciales p
    especiales = map aulaDelPermiso (permisosAulasEspeciales p)
    unicos xs = length xs == length (nub xs)
    valida a = unicos (permisosDelAula a) && all
      (\r -> cursoDelPermiso r `elem` cursos && let ProfesorId i = profesorDelPermiso r in i > 0)
      (permisosDelAula a)
