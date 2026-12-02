:- module(motor, [resolver/2]).
:- use_module(library(assoc)).
:- use_module(library(clpfd)).
:- use_module(library(lists)).
:- use_module(library(apply)).
:- use_module(library(pairs)).
:- use_module(library(time)).

resolver(Entrada, Resultado) :-
    ( plan_docente(Entrada.config, Plan), Plan.permitirTurnoContrario == true ->
        get_time(Inicio),
        Limite = Entrada.config.timeoutSeg,
        Nominal = Entrada.put(config, Entrada.config.put(organizacionDocente,
            Plan.put(permitirTurnoContrario,false))),
        Primero is Limite/2,
        resolver_fase(Nominal, Primero, Inicial),
        ( get_dict(versiones, Inicial, [V|_]), V.sinAsignar == [] -> Resultado = Inicial
        ; get_time(Ahora), Restante is Limite-(Ahora-Inicio),
          ( Restante > 0 ->
              resolver_fase(Entrada, Restante, Ampliado),
              elegir_fase(Inicial, Ampliado, Resultado)
          ; resultado_no_probado(Inicial, Resultado) )
        )
    ; resolver_fase(Entrada, Entrada.config.timeoutSeg, Resultado)
    ).

% Solo se acepta el turno contrario cuando aumenta la cobertura hallada
% en el intento inicial. Las fijaciones ya conservadas se respetan en ambas fases.
elegir_fase(Inicial, Ampliado, Resultado) :-
    ( get_dict(versiones, Ampliado, [A|_]) ->
        length(A.sinAsignar, NA),
        ( get_dict(versiones, Inicial, [I|_]) ->
            length(I.sinAsignar, NI),
            ( NA < NI -> Resultado = Ampliado
            ; Ampliado.estado == factible -> resultado_no_probado(Inicial, Resultado)
            ; Resultado = Inicial )
        ; Resultado = Ampliado )
    ; resultado_no_probado(Inicial, Resultado) ).

resultado_no_probado(Inicial, Resultado) :-
    ( get_dict(versiones, Inicial, Versiones) ->
        maplist(quitar_estado, Versiones, SinPrueba),
        Resultado = Inicial.put(_{estado:factible,versiones:SinPrueba})
    ; Resultado = Inicial ).

quitar_estado(Version, Limpia) :-
    (del_dict(estado,Version,_,Limpia) -> true ; Limpia = Version).

resolver_fase(Entrada, Limite, Resultado) :-
    Entrada.version == 1,
    Max = Entrada.maxVersiones,
    must_be(number, Limite), Limite > 0,
    between(1, 4, Max),
    setup_call_cleanup(
        nb_setval(motor_mejores, mejores([], pendiente)),
        ( catch((call_with_time_limit(Limite, buscar(Entrada)) -> Fin = completo
                ; Fin = incompatible),
                time_limit_exceeded, Fin = interrumpido),
          nb_getval(motor_mejores, mejores(Mejores, Cota)),
          respuesta(Fin, Mejores, Cota, Resultado)
        ),
        nb_delete(motor_mejores)).

buscar(Entrada) :-
    Config = Entrada.config,
    integer(Config.turnoMin),
    Config.turnoMin > 0,
    indice(id, Entrada.aulas, Aulas),
    indice(sesionId, Entrada.previas, Previas),
    indice(sesionId, Entrada.fijas, Fijas),
    indice(id, Entrada.profesores, Profesores),
    findall(Curso-Franja,
            (member(Franja, Entrada.disponibilidades), Curso = Franja.cursoId),
            FranjasPorCurso),
    keysort(FranjasPorCurso, FranjasOrdenadas),
    group_pairs_by_key(FranjasOrdenadas, GruposFranjas),
    list_to_assoc(GruposFranjas, Franjas),
    Contexto = datos(Config, Profesores, Franjas, Entrada.aulas, Fijas, Previas),
    maplist(preparar(Contexto), Entrada.sesiones, ConClave),
    keysort(ConClave, Ordenadas),
    pairs_values(Ordenadas, Filas),
    include(forzada_pendiente, Filas, Forzadas),
    length(Forzadas, MinPendientes),
    length(Filas, Total),
    multiplicador(Config, Entrada.aulas, Total, M),
    Cota is M*MinPendientes,
    nb_setval(motor_mejores, mejores([], Cota)),
    Busqueda = busqueda(Config, Aulas, Entrada.maxVersiones, M, MinPendientes),
    empty_assoc(Ocupacion),
    ( explorar(Filas, Busqueda, Ocupacion, [], [], 0)
    -> true
    ;  nb_getval(motor_mejores, mejores([_|_], _))
    ).

indice(Campo, Dicts, Indice) :-
    maplist(con_clave(Campo), Dicts, Pares),
    keysort(Pares, Ordenados),
    list_to_assoc(Ordenados, Indice).

con_clave(Campo, Dict, Clave-Dict) :- get_dict(Campo, Dict, Clave).

% El modo docente mantiene compatibles las instancias de referencia anteriores.
solo_docentes(C) :- get_dict(soloDisponibilidadDocente, C, true).

plan_docente(C, Plan) :- get_dict(organizacionDocente, C, Plan), is_dict(Plan).

dias_grupo("LMV", [1,3,5]).
dias_grupo("MJS", [2,4,6]).

cabe_horario(H, Inicio, Fin) :-
    Inicio >= H.inicioMin, Fin =< H.finMin,
    \+ (member(R,H.recesos), Inicio < R.finMin, R.inicioMin < Fin).

grupo_permite(C, Fija, P, Dia, Inicio, Fin) :-
    ( plan_docente(C, Plan) ->
        member(G, Plan.profesores), G.profesorId =:= P,
        dias_grupo(G.dias, Dias), memberchk(Dia,Dias),
        member(H, Plan.horarios), H.subgrupo == G.subgrupo,
        ( H.turno == G.turno ; H.turno \== G.turno,
          (Plan.permitirTurnoContrario == true ; Fija.obligatoria == true) ),
        cabe_horario(H, Inicio, Fin), !
    ; true ).

turno_contrario(C, P, Inicio, Fin, Contrario) :-
    ( plan_docente(C, Plan), member(G,Plan.profesores), G.profesorId =:= P,
      \+ (member(H,Plan.horarios), H.turno == G.turno,
          H.subgrupo == G.subgrupo, cabe_horario(H,Inicio,Fin)) -> Contrario = 1
    ; Contrario = 0 ).

aula_compatible(C, S, Aula) :-
    ( politica_aulas(C, Plan) ->
        memberchk(Aula.id, Plan.aulasDisponibles),
        ( memberchk(S.cursoId, Plan.cursosEspeciales) ->
            member(Especial,Plan.aulasEspeciales), Especial.aulaId =:= Aula.id,
            member(Permiso,Especial.permisos), Permiso.cursoId =:= S.cursoId, !
        ; \+ (member(Especial,Plan.aulasEspeciales), Especial.aulaId =:= Aula.id) )
    ; solo_docentes(C) -> true
    ; Aula.tipo =:= S.tipoAula, Aula.capacidad >= S.matriculados
    ).

politica_aulas(C, Plan) :- get_dict(politicaAulas,C,Plan), is_dict(Plan).

permiso_aula(C, S, P, R) :-
    ( politica_aulas(C, Plan) ->
        memberchk(R,Plan.aulasDisponibles),
        ( memberchk(S.cursoId,Plan.cursosEspeciales) ->
            member(A,Plan.aulasEspeciales), A.aulaId =:= R,
            member(Permiso,A.permisos), Permiso.cursoId =:= S.cursoId,
            Permiso.profesorId =:= P, !
        ; \+ (member(A,Plan.aulasEspeciales), A.aulaId =:= R) )
    ; true ).

preparar(datos(C, Profesores, Franjas, Aulas, Fijas, Previas), S, Clave-Fila) :-
    Id = S.id,
    (get_assoc(Id, Fijas, Fija) -> true ; Fija = _{obligatoria:false}),
    Obligatoria = Fija.obligatoria,
    memberchk(Obligatoria, [true,false]),
    ( Obligatoria == true ->
        maplist(campo_entero(Fija), [profesorId,aulaId,dia,inicioMin])
    ; true ),
    ( Obligatoria == false, get_assoc(Id, Previas, Previa) ->
        TurnoPrevio is (Previa.inicioMin-C.inicioDiaMin) div C.turnoMin,
        Preferida = previa([Previa.dia,TurnoPrevio,Previa.profesorId],
                           Previa.aulaId, Previa.inicioMin)
    ; Preferida = ninguna ),
    findall(IdAula,
            ( member(Aula, Aulas), aula_compatible(C, S, Aula),
              IdAula = Aula.id, permite(Fija, aulaId, IdAula)
            ), Salas0),
    sort(Salas0, SalasOrdenadas),
    ( solo_docentes(C), \+ politica_aulas(C,_), SalasOrdenadas = [Primera|_] -> Salas = [Primera]
    ; Salas = SalasOrdenadas ),
    Curso = S.cursoId,
    (get_assoc(Curso, Franjas, DelCurso) -> true ; DelCurso = []),
    Duracion is S.duracionMin div C.turnoMin,
    findall([Dia,Turno,P],
            ( Salas \= [], S.duracionMin > 0, 0 is S.duracionMin mod C.turnoMin,
              member(F, DelCurso), P = F.profesorId, Dia = F.dia,
              get_assoc(P, Profesores, Profesor), memberchk(Curso, Profesor.cursosAptos),
              once((member(SalaDisponible,Salas),permiso_aula(C,S,P,SalaDisponible))),
              memberchk(Dia, C.dias), permite(Fija, profesorId, P),
              permite(Fija, dia, Dia),
              primer_y_ultimo(C, S, F, Primero, Ultimo),
              between(Primero, Ultimo, Turno),
              Inicio is C.inicioDiaMin + Turno*C.turnoMin,
              permite(Fija, inicioMin, Inicio),
              Fin is Inicio+S.duracionMin,
              grupo_permite(C, Fija, P, Dia, Inicio, Fin),
              \+ (member(R, C.recesos), Inicio < R.finMin, R.inicioMin < Fin)
            ), Horas0),
    sort(Horas0, Horas),
    ( Horas == [] ->
        Obligatoria == false,
        Fila = pendiente(Id),
        Clave = clave(1,0,Id)
    ; length(Horas, NH), length(Salas, NS), Opciones is NH*NS,
      (Obligatoria == true -> Prioridad = 0 ; Prioridad = 1),
      Clave = clave(Prioridad,Opciones,Id),
      Fila = fila(S, Obligatoria, Horas, Salas, Duracion, Preferida)
    ).

campo_entero(Dict, Campo) :-
    get_dict(Campo, Dict, Valor),
    must_be(integer, Valor).

permite(Fija, Campo, Valor) :-
    (get_dict(Campo, Fija, Fijo) -> Fijo =:= Valor ; true).

primer_y_ultimo(C, S, F, Primero, Ultimo) :-
    Base = C.inicioDiaMin,
    Paso = C.turnoMin,
    Primero is (max(Base,F.inicioMin)-Base+Paso-1) div Paso,
    Ultimo is (min(C.finDiaMin,F.finMin)-Base-S.duracionMin) div Paso.

forzada_pendiente(pendiente(_)).

% Every nonzero soft term comes from a session or a consecutive pair.
multiplicador(C, Aulas, Total, M) :-
    findall(Piso, (member(A, Aulas), Piso = A.piso), Pisos),
    ( Pisos == [] -> Distancia = 0
    ; min_list(Pisos, Min), max_list(Pisos, Max), Distancia is Max-Min ),
    P = C.pesos,
    maplist(peso_valido(P), [hueco,piso,edificio,estabilidad]),
    must_be(nonneg, C.toleranciaHuecoMin),
    C.finDiaMin > C.inicioDiaMin,
    Blando is 1 + Total*((C.finDiaMin-C.inicioDiaMin)*P.hueco
                     + Distancia*P.piso + P.edificio + P.estabilidad),
    ( plan_docente(C, _) -> M is (Total+1)*Blando ; M = Blando ).

peso_valido(P, Campo) :-
    get_dict(Campo, P, Peso),
    must_be(nonneg, Peso).

% The incumbent list survives backtracking and the time-limit exception.
explorar([], B, _, Clases, Pendientes, N) :-
    registrar(B, Clases, Pendientes, N),
    cota_alcanzada(B).
explorar([pendiente(Id)|Filas], B, O, Clases, Pendientes, N) :-
    Siguiente is N+1,
    explorar(Filas, B, O, Clases, [Id|Pendientes], Siguiente).
explorar([fila(S, Obligatoria, Horas, Salas, Dur, Previa)|Filas],
         B, O, Clases, Pendientes, N) :-
    B = busqueda(C, _, Max, M, MinPendientes),
    ( puede_mejorar(Max, M, max(N,MinPendientes)),
      ubicar(Horas, Salas, Previa, C, S, Dur, O, NuevaO, Clase),
      explorar(Filas, B, NuevaO, [Clase|Clases], Pendientes, N)
    ; Obligatoria == false,
      Siguiente is N+1,
      puede_mejorar(Max, M, max(Siguiente,MinPendientes)),
      explorar(Filas, B, O, Clases, [S.id|Pendientes], Siguiente)
    ).

puede_mejorar(Max, M, Pendientes) :-
    nb_getval(motor_mejores, mejores(Mejores, _)),
    ( Mejores = [mejor(N,_,_)|_], Pendientes > N -> fail
    ; length(Mejores, Max), last(Mejores, mejor(_,Objetivo,_)) ->
        Pendientes*M < Objetivo
    ; true ).

ubicar(Horas, Salas, Previa, C, S, Dur, O, NuevaO, Clase) :-
    ( Previa = previa([D,T,P],R,I), memberchk([D,T,P], Horas), memberchk(R, Salas),
      permiso_aula(C,S,P,R),
      I =:= C.inicioDiaMin+T*C.turnoMin,
      ocupar(C, O, S, Dur, D, T, P, ConDocente),
      ocupar_aula(C, ConDocente, Dur, D, T, R, NuevaO)
    ; tuples_in([[D,T,P]], Horas),
      labeling([], [D,T,P]),
      ocupar(C, O, S, Dur, D, T, P, ConDocente),
      list_to_fdset(Salas, DominioAula),
      R in_set DominioAula,
      labeling([], [R]),
      permiso_aula(C,S,P,R),
      ocupar_aula(C, ConDocente, Dur, D, T, R, NuevaO),
      I is C.inicioDiaMin+T*C.turnoMin,
      Previa \== previa([D,T,P],R,I)
    ),
    Fin is I+S.duracionMin,
    ( Previa = previa(_,_,_), Previa \== previa([D,T,P],R,I) -> Cambio = 1
    ; Cambio = 0 ),
    Clase = clase(S.id,P,R,D,I,Fin,Cambio).

ocupar(C, O, S, Dur, D, T, P, NuevaO) :-
    ( solo_docentes(C) -> ConSeccion = O
    ; reservar(seccion(S.seccionId,D), O, ConSeccion) ),
    Ultimo is T+Dur-1,
    findall(Clave,
            ( between(T, Ultimo, Turno),
              (Clave = profesor(P,D,Turno)
              ;\+ solo_docentes(C), member(G, S.grupos), Clave = grupo(G,D,Turno))
            ), Claves0),
    sort(Claves0, Claves),
    foldl(reservar, Claves, ConSeccion, NuevaO).

ocupar_aula(C, O, Dur, D, T, R, NuevaO) :-
    ( solo_docentes(C), \+ politica_aulas(C,_) -> NuevaO = O
    ; ocupar_aula_exclusiva(O, Dur, D, T, R, NuevaO) ).

ocupar_aula_exclusiva(O, Dur, D, T, R, NuevaO) :-
    Ultimo is T+Dur-1,
    findall(aula(R,D,Turno), between(T, Ultimo, Turno), Claves),
    foldl(reservar, Claves, O, NuevaO).

reservar(Clave, O, NuevaO) :-
    \+ get_assoc(Clave, O, _),
    put_assoc(Clave, O, true, NuevaO).

registrar(busqueda(C,Aulas,Max,M,_), Clases, Pendientes, N) :-
    nb_getval(motor_mejores, mejores(Mejores, Cota)),
    ( Mejores = [mejor(MejorN,_,_)|_] -> N =< MejorN ; true ),
    puntaje(C, Aulas, Clases, Costo),
    findall(X, (member(clase(_,P,_,_,I,F,_),Clases), turno_contrario(C,P,I,F,X)), Extras),
    sum_list(Extras, Contrarios),
    length(Clases, Asignadas), Total is N+Asignadas,
    ( plan_docente(C, _) -> PesoContrario is M div (Total+1) ; PesoContrario = 0 ),
    Objetivo is M*N+PesoContrario*Contrarios+Costo,
    ( Mejores = [mejor(MejorN,_,Anterior)|_], N =:= MejorN,
      (\+ plan_docente(C,_) ; Contrarios =:= Anterior.turnosContrarios) -> Anteriores = Mejores
    ; Anteriores = [] ),
    ( Mejores = [mejor(MejorN,_,Anterior)|_], N =:= MejorN, plan_docente(C,_) ->
        Contrarios =< Anterior.turnosContrarios ; true ),
    maplist(asignacion, Clases, Asignaciones0),
    keysort(Asignaciones0, PorId),
    pairs_values(PorId, Asignaciones),
    msort(Pendientes, SinAsignar),
    Base = _{costo:Costo, asignaciones:Asignaciones, sinAsignar:SinAsignar},
    ( plan_docente(C,_) -> Solucion = Base.put(turnosContrarios,Contrarios) ; Solucion = Base ),
    insertar(mejor(N,Objetivo,Solucion), Anteriores, Ordenadas),
    length(Prefijo, Max),
    (append(Prefijo, _, Ordenadas) -> Seleccion = Prefijo ; Seleccion = Ordenadas),
    nb_setval(motor_mejores, mejores(Seleccion, Cota)).

insertar(Mejor, [], [Mejor]).
insertar(mejor(N,O,S), [mejor(N,Otro,A)|Resto], Ordenadas) :-
    ( O < Otro -> Ordenadas = [mejor(N,O,S),mejor(N,Otro,A)|Resto]
    ; Ordenadas = [mejor(N,Otro,A)|Cola],
      insertar(mejor(N,O,S), Resto, Cola)
    ).

cota_alcanzada(busqueda(_,_,Max,M,MinN)) :-
    nb_getval(motor_mejores, mejores(Mejores, _)),
    length(Mejores, Max),
    last(Mejores, mejor(_,Objetivo,_)),
    Objetivo =:= M*MinN.

asignacion(clase(Id,P,R,D,I,_,_), Id-Asignacion) :-
    Asignacion = _{sesionId:Id, profesorId:P, aulaId:R, dia:D, inicioMin:I}.

puntaje(C, Aulas, Clases, Costo) :-
    maplist(clave_clase, Clases, Pares),
    keysort(Pares, Ordenadas),
    pairs_values(Ordenadas, Agenda),
    costo_agenda(Agenda, C, Aulas, Costo).

clave_clase(Clase, clave(P,D,I)-Clase) :- Clase = clase(_,P,_,D,I,_,_).

costo_agenda([], _, _, 0).
costo_agenda([A|Resto], C, Aulas, Total) :-
    A = clase(_,_,_,_,_,_,Cambio),
    ( Resto = [B|_] -> costo_par(A, B, C, Aulas, Par) ; Par = 0 ),
    costo_agenda(Resto, C, Aulas, Cola),
    Total is Cambio*C.pesos.estabilidad + Par + Cola.

costo_par(clase(_,P,A,D,_,Fin,_), clase(_,Q,B,E,Inicio,_,_), C, Aulas, Costo) :-
    ( P =:= Q, D =:= E ->
        Hueco is Inicio-Fin,
        ( \+ solo_docentes(C), Hueco =< C.consecutivoMaxMin ->
            get_assoc(A, Aulas, SalaA), get_assoc(B, Aulas, SalaB),
            (SalaA.edificio =:= SalaB.edificio -> Edificio = 0 ; Edificio = C.pesos.edificio),
            Traslado is C.pesos.piso*abs(SalaA.piso-SalaB.piso)+Edificio
        ; Traslado = 0 ),
        Costo is C.pesos.hueco*max(0,Hueco-C.toleranciaHuecoMin)+Traslado
    ; Costo = 0 ).

respuesta(incompatible, _, _, _) :-
    throw(error(domain_error(asignaciones_obligatorias_compatibles, entrada), _)).
respuesta(interrumpido, [], _, _{estado:timeout}) :- !.
respuesta(Fin, [Primera|Resto], Cota, _{estado:Estado, versiones:Versiones}) :-
    (Fin == completo -> Estado = optimo ; Estado = factible),
    maplist(version(Estado,Cota), [Primera|Resto], Versiones).

version(optimo, _, mejor(_,_,Solucion), Solucion).
version(factible, Cota, mejor(_,Objetivo,Solucion), Version) :-
    ( Objetivo =:= Cota -> put_dict(estado, Solucion, optimo, Version)
    ; Version = Solucion ).
