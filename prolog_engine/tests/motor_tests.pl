:- begin_tests(motor).
:- use_module('../motor').
:- use_module(library(http/json)).
:- use_module(library(lists)).
:- use_module(library(pairs)).
:- use_module(library(process)).

ejemplo(Prefijo, Entrada, Dorado) :-
    atom_concat(Prefijo, '_entrada.json', NombreEntrada),
    atom_concat(Prefijo, '_salida.json', NombreSalida),
    directory_file_path('contracts/ejemplos', NombreEntrada, Entrada),
    directory_file_path('contracts/ejemplos', NombreSalida, Salida),
    leer_json(Salida, Dorado).

leer_json(Ruta, JSON) :-
    setup_call_cleanup(open(Ruta, read, Stream, [encoding(utf8)]),
                       json_read_dict(Stream, JSON), close(Stream)).

ejecutar(Texto, Salida) :-
    current_prolog_flag(executable, SWI),
    process_create(SWI, ['-q','-f',none,'-s','prolog_engine/main.pl'],
                   [stdin(pipe(In)), stdout(pipe(Out)), stderr(pipe(Err)), process(Pid)]),
    format(In, '~s', [Texto]),
    close(In),
    read_string(Out, _, Json),
    close(Out),
    read_string(Err, _, Stderr),
    close(Err),
    process_wait(Pid, Estado),
    assertion(Estado == exit(0)),
    assertion(Stderr == ""),
    atom_json_dict(Json, Salida, []).

test(dorados, [forall((expand_file_name('contracts/ejemplos/*_entrada.json', Rutas),
                       member(Ruta, Rutas)))]) :-
    file_base_name(Ruta, Nombre),
    atom_concat(Prefijo, '_entrada.json', Nombre),
    ejemplo(Prefijo, Ruta, Esperado),
    leer_json(Ruta, Entrada),
    read_file_to_string(Ruta, Texto, []),
    ejecutar(Texto, Salida),
    assertion(integer(Salida.tiempoMs)),
    assertion(Salida.tiempoMs >= 0),
    once(verificar_lote(Entrada, Salida)),
    put_dict(tiempoMs, Salida, 0, Normalizada),
    put_dict(tiempoMs, Esperado, 0, Esperada),
    assertion(Normalizada =@= Esperada).

test(json_roto) :-
    ejecutar("{", Salida),
    assertion(Salida.estado == "error"),
    assertion(string(Salida.mensaje)),
    assertion(Salida.tiempoMs >= 0).

test(json_adicional) :-
    ejecutar("{} {}", Salida),
    assertion(Salida.estado == "error").

test(obligatoria_incompatible, [throws(error(domain_error(asignaciones_obligatorias_compatibles,_),_))]) :-
    ejemplo(m1_restricciones, Ruta, _),
    leer_json(Ruta, E),
    E.fijas = [Fija|Resto],
    put_dict(inicioMin, Fija, 540, Incompatible),
    resolver(E.put(fijas,[Incompatible|Resto]), _).

test(seccion_y_solapes) :-
    ejemplo(m2_versiones, Ruta, _),
    leer_json(Ruta, E),
    E.sesiones = [A],
    B = A.put(id,5002),
    C = A.put(_{id:5003,seccionId:901}),
    Entrada = E.put(sesiones,[A,B,C]),
    resolver(Entrada, Salida),
    assertion(Salida.estado == optimo),
    once(verificar_lote(Entrada, Salida)),
    forall(member(V, Salida.versiones), assertion(length(V.sinAsignar, 1))).

test(conflictos_independientes, [forall(member(Regla,[h01,h02,h05,compatible]))]) :-
    ejemplo(m2_versiones, Ruta, _),
    leer_json(Ruta, E),
    E.sesiones = [S],
    E.aulas = [R],
    S2 = S.put(_{id:5002,seccionId:901,cursoId:11}),
    R2 = R.put(id,302),
    (Regla == h01 -> Docente = 1 ; Docente = 2),
    (Regla == h02 -> Aula = 301 ; Aula = 302),
    (Regla == h05 -> Grupos = [7] ; Grupos = [8]),
    Entrada = E.put(_{
        sesiones:[S,S2.put(grupos,Grupos)],
        aulas:[R,R2],
        profesores:[_{id:1,cursosAptos:[10,11]}, _{id:2,cursosAptos:[11]}],
        disponibilidades:[
            _{profesorId:1,cursoId:10,dia:1,inicioMin:480,finMin:540},
            _{profesorId:Docente,cursoId:11,dia:1,inicioMin:480,finMin:540}],
        fijas:[
            _{sesionId:5001,profesorId:1,aulaId:301,dia:1,inicioMin:480,obligatoria:true},
            _{sesionId:5002,aulaId:Aula,obligatoria:false}]
    }),
    resolver(Entrada, Salida),
    once(verificar_lote(Entrada, Salida)),
    Salida.versiones = [V],
    (Regla == compatible -> Esperadas = [] ; Esperadas = [5002]),
    assertion(V.sinAsignar == Esperadas).

test(mejora_la_primera_solucion) :-
    ejemplo(m2_versiones, Ruta, _),
    leer_json(Ruta, E),
    E.sesiones = [S],
    E.disponibilidades = [F],
    Entrada = E.put(_{
        config:E.config.put(finDiaMin,660), maxVersiones:2,
        sesiones:[S,S.put(_{id:5002,seccionId:901})],
        disponibilidades:[F.put(finMin,660)],
        fijas:[_{sesionId:5001,profesorId:1,aulaId:301,dia:1,inicioMin:600,obligatoria:true}]
    }),
    resolver(Entrada, Salida),
    assertion(Salida.estado == optimo),
    once(verificar_lote(Entrada, Salida)),
    Salida.versiones = [Mejor,Alterna],
    assertion(Mejor.costo == 0),
    assertion(Alterna.costo == 60).

test(conserva_previa_factible) :-
    ejemplo(m2_versiones, Ruta, _),
    leer_json(Ruta, E),
    Previa = _{sesionId:5001,profesorId:1,aulaId:301,dia:1,inicioMin:540},
    Entrada = E.put(previas,[Previa]),
    resolver(Entrada, Salida),
    once(verificar_lote(Entrada, Salida)),
    Salida.versiones = [Mejor,Alterna],
    assertion(Mejor.asignaciones =@= [Previa]),
    assertion(Mejor.costo == 0),
    assertion(Alterna.costo == 5).

test(prueba_de_cota_con_tiempo_agotado) :-
    motor:respuesta(interrumpido, [mejor(1,10,_{costo:0}),mejor(1,15,_{costo:5})],
                    10, Respuesta),
    assertion(Respuesta.estado == factible),
    Respuesta.versiones = [Optima, Factible],
    assertion(Optima.estado == optimo),
    assertion(\+ get_dict(estado, Factible, _)).

test(tiempo_agotado_sin_incumbente) :-
    motor:respuesta(interrumpido, [], pendiente, Respuesta),
    assertion(Respuesta.estado == timeout).

test(modo_docente_ignora_aulas_grupos_y_seccion) :-
    ejemplo(m2_versiones, Ruta, _),
    leer_json(Ruta, E),
    E.sesiones = [S],
    E.aulas = [R],
    Entrada = E.put(_{
        maxVersiones:1,
        config:E.config.put(soloDisponibilidadDocente,true),
        aulas:[R.put(_{capacidad:1,tipo:99})],
        sesiones:[S.put(matriculados,150), S.put(_{id:5002,cursoId:11})],
        profesores:[_{id:1,cursosAptos:[10]},_{id:2,cursosAptos:[11]}],
        disponibilidades:[
            _{profesorId:1,cursoId:10,dia:1,inicioMin:480,finMin:540},
            _{profesorId:2,cursoId:11,dia:1,inicioMin:480,finMin:540}]
    }),
    resolver(Entrada, Salida),
    Salida.versiones = [V],
    assertion(V.sinAsignar == []),
    assertion(length(V.asignaciones,2)).

test(modo_docente_conserva_cruce_y_receso_explicito) :-
    ejemplo(m2_versiones, Ruta, _),
    leer_json(Ruta, E),
    E.sesiones = [S],
    Entrada = E.put(_{
        maxVersiones:1,
        config:E.config.put(_{soloDisponibilidadDocente:true,
            recesos:[_{inicioMin:540,finMin:600}]}),
        sesiones:[S,S.put(id,5002)]
    }),
    resolver(Entrada, Salida),
    Salida.versiones = [V],
    assertion(length(V.asignaciones,1)),
    assertion(length(V.sinAsignar,1)),
    V.asignaciones = [Asignada],
    assertion(Asignada.inicioMin == 480).

entrada_grupos(E, Entrada) :-
    Plan = _{permitirTurnoContrario:true,
      profesores:[_{profesorId:1,turno:"M",dias:"LMV",subgrupo:"P"}],
      horarios:[
        _{turno:"M",subgrupo:"P",inicioMin:480,finMin:1080,recesos:[_{inicioMin:720,finMin:750}]},
        _{turno:"M",subgrupo:"S",inicioMin:510,finMin:1110,recesos:[_{inicioMin:750,finMin:780}]},
        _{turno:"N",subgrupo:"P",inicioMin:1080,finMin:1320,recesos:[]},
        _{turno:"N",subgrupo:"S",inicioMin:1110,finMin:1350,recesos:[]}]},
    Entrada = E.put(_{maxVersiones:1,config:E.config.put(_{soloDisponibilidadDocente:true,
      dias:[1,2,3,4,5,6],inicioDiaMin:480,finDiaMin:1350,turnoMin:30,organizacionDocente:Plan})}).

test(dos_fases_sin_incumbente_conservan_timeout) :-
    motor:elegir_fase(_{estado:timeout},_{estado:timeout},Resultado),
    assertion(Resultado.estado == timeout).

test(segunda_fase_inconclusa_no_afirma_optimo_nominal) :-
    Inicial = _{estado:optimo,versiones:[_{estado:optimo,costo:0,sinAsignar:[1]}]},
    motor:elegir_fase(Inicial,_{estado:timeout},Resultado),
    assertion(Resultado.estado == factible), Resultado.versiones = [V],
    assertion(\+get_dict(estado,V,_)).

test(turno_contrario_solo_para_reducir_pendientes) :-
    ejemplo(m2_versiones,Ruta,_), leer_json(Ruta,E), entrada_grupos(E,G),
    E.sesiones = [S],
    Entrada = G.put(_{sesiones:[S,S.put(id,5002),S.put(id,5003)],
      disponibilidades:[
        _{profesorId:1,cursoId:10,dia:1,inicioMin:480,finMin:540},
        _{profesorId:1,cursoId:10,dia:1,inicioMin:1080,finMin:1200}]}),
    resolver(Entrada,Salida), Salida.versiones = [V],
    assertion(V.sinAsignar == []), assertion(V.turnosContrarios == 2),
    Plan = Entrada.config.organizacionDocente.put(permitirTurnoContrario,false),
    resolver(Entrada.put(config,Entrada.config.put(organizacionDocente,Plan)),Nominal),
    Nominal.versiones = [VN], assertion(length(VN.sinAsignar,2)).

test(no_usa_turno_contrario_si_cabe_en_el_propio) :-
    ejemplo(m2_versiones,Ruta,_), leer_json(Ruta,E), entrada_grupos(E,G),
    Entrada = G.put(disponibilidades,[
      _{profesorId:1,cursoId:10,dia:1,inicioMin:480,finMin:600},
      _{profesorId:1,cursoId:10,dia:1,inicioMin:1080,finMin:1200}]),
    resolver(Entrada,Salida), Salida.versiones = [V],
    assertion(V.sinAsignar == []), assertion(V.turnosContrarios == 0).

test(grupo_mjs_s_sabado_hasta_2230) :-
    ejemplo(m2_versiones,Ruta,_), leer_json(Ruta,E), entrada_grupos(E,G),
    Plan = G.config.organizacionDocente.put(profesores,
      [_{profesorId:1,turno:"N",dias:"MJS",subgrupo:"S"}]),
    Entrada = G.put(_{config:G.config.put(organizacionDocente,Plan),
      disponibilidades:[_{profesorId:1,cursoId:10,dia:6,inicioMin:1080,finMin:1380}],
      fijas:[_{sesionId:5001,dia:6,inicioMin:1290,obligatoria:false}]}),
    resolver(Entrada,Salida), Salida.versiones = [V], V.asignaciones = [A],
    assertion(A.dia == 6), assertion(A.inicioMin == 1290),
    Mala = Entrada.put(fijas,[_{sesionId:5001,inicioMin:1320,obligatoria:false}]),
    resolver(Mala,NoCabe), NoCabe.versiones = [Pendiente],
    assertion(Pendiente.sinAsignar == [5001]).

test(grupos_almuerzo_y_dias, [forall(member(Sub-Inicio-Valida,
    ["P"-660-true,"P"-690-false,"P"-720-false,"P"-750-true,
     "S"-480-false,"S"-510-true,"S"-690-true,"S"-720-false,"S"-780-true]))]) :-
    ejemplo(m2_versiones,Ruta,_), leer_json(Ruta,E), entrada_grupos(E,G),
    Plan = G.config.organizacionDocente.put(profesores,
      [_{profesorId:1,turno:"M",dias:"LMV",subgrupo:Sub}]),
    Entrada = G.put(_{config:G.config.put(organizacionDocente,Plan),
      disponibilidades:[_{profesorId:1,cursoId:10,dia:1,inicioMin:480,finMin:900}],
      fijas:[_{sesionId:5001,inicioMin:Inicio,obligatoria:false}]}),
    resolver(Entrada,Salida), Salida.versiones = [V],
    (Valida == true -> assertion(V.sinAsignar == []) ; assertion(V.sinAsignar == [5001])),
    resolver(Entrada.put(disponibilidades,
      [_{profesorId:1,cursoId:10,dia:2,inicioMin:480,finMin:900}]),OtroDia),
    OtroDia.versiones = [Fuera], assertion(Fuera.sinAsignar == [5001]).

test(aulas_exclusivas_y_cursos_especiales) :-
    ejemplo(m2_versiones,Ruta,_), leer_json(Ruta,E), E.sesiones = [S], E.aulas = [A],
    Plan = _{aulasDisponibles:[301,302],cursosEspeciales:[10],aulasEspeciales:[
      _{aulaId:301,permisos:[_{cursoId:10,profesorId:1}]}]},
    Entrada = E.put(_{maxVersiones:1,config:E.config.put(_{soloDisponibilidadDocente:true,politicaAulas:Plan}),
      aulas:[A,A.put(id,302),A.put(id,303)],
      sesiones:[S,S.put(_{id:5002,cursoId:11}),S.put(_{id:5003,cursoId:12})],
      profesores:[_{id:1,cursosAptos:[10]},_{id:2,cursosAptos:[11]},_{id:3,cursosAptos:[12]}],
      disponibilidades:[
        _{profesorId:1,cursoId:10,dia:1,inicioMin:480,finMin:540},
        _{profesorId:2,cursoId:11,dia:1,inicioMin:480,finMin:540},
        _{profesorId:3,cursoId:12,dia:1,inicioMin:480,finMin:540}]}),
    resolver(Entrada,Salida), Salida.versiones = [V],
    assertion(length(V.asignaciones,2)), assertion(length(V.sinAsignar,1)),
    assertion(member(_{sesionId:5001,profesorId:1,aulaId:301,dia:1,inicioMin:480},V.asignaciones)),
    forall((member(U,V.asignaciones), U.sesionId =\= 5001),assertion(U.aulaId == 302)).

test(aula_especial_filtra_profesor_habilitado_sin_permiso) :-
    ejemplo(m2_versiones,Ruta,_), leer_json(Ruta,E),
    Plan = _{aulasDisponibles:[301],cursosEspeciales:[10],aulasEspeciales:[
      _{aulaId:301,permisos:[_{cursoId:10,profesorId:2}]}]},
    Entrada = E.put(_{maxVersiones:1,config:E.config.put(_{soloDisponibilidadDocente:true,politicaAulas:Plan}),
      profesores:[_{id:1,cursosAptos:[10]},_{id:2,cursosAptos:[10]}],
      disponibilidades:[
        _{profesorId:1,cursoId:10,dia:1,inicioMin:480,finMin:540},
        _{profesorId:2,cursoId:10,dia:1,inicioMin:480,finMin:540}]}),
    resolver(Entrada,Salida), Salida.versiones = [V], V.asignaciones = [U],
    assertion(U.profesorId == 2),
    resolver(Entrada.put(fijas,[_{sesionId:5001,profesorId:1,obligatoria:false}]),Restringida),
    Restringida.versiones = [Pendiente], assertion(Pendiente.sinAsignar == [5001]).

verificar_lote(E, Salida) :-
    Salida.versiones = [Primera|_],
    length(Salida.versiones, N), between(1, E.maxVersiones, N),
    findall(Costo, (member(V, Salida.versiones), Costo = V.costo), Costos),
    msort(Costos, Costos),
    findall(Ubicaciones, (member(V, Salida.versiones), Ubicaciones = V.asignaciones), Lotes),
    sort(Lotes, Distintos), length(Distintos, N),
    length(Primera.sinAsignar, Faltantes),
    forall(member(V, Salida.versiones),
           (length(V.sinAsignar, Faltantes), verificar(E, V))).

% Verificador independiente en minutos, sin dominios ni índice de ocupación.
verificar(E, V) :-
    findall(Id, (member(S, E.sesiones), Id = S.id), Ids),
    msort(Ids, Esperados),
    findall(Id, (member(A, V.asignaciones), Id = A.sesionId), Ubicados),
    append(Ubicados, V.sinAsignar, Todos),
    msort(Todos, Esperados),
    maplist(verificar_fija(V.asignaciones), E.fijas),
    maplist(verificar_clase(E), V.asignaciones, Clases),
    forall(select(A, Clases, Otras), forall(member(B, Otras), validar_par(A,B))),
    puntaje_independiente(E, Clases, Costo),
    Costo =:= V.costo.

verificar_fija(Ubicaciones, F) :-
    ( member(A, Ubicaciones), A.sesionId =:= F.sesionId ->
        forall((member(K, [profesorId,aulaId,dia,inicioMin]), get_dict(K,F,X)),
               get_dict(K,A,X))
    ; F.obligatoria == false ).

verificar_clase(E, A, clase(A,S,R,Fin)) :-
    member(S, E.sesiones), A.sesionId =:= S.id,
    member(P, E.profesores), A.profesorId =:= P.id,
    memberchk(S.cursoId, P.cursosAptos),
    member(R, E.aulas), A.aulaId =:= R.id,
    R.capacidad >= S.matriculados, R.tipo =:= S.tipoAula,
    C = E.config,
    Fin is A.inicioMin+S.duracionMin,
    memberchk(A.dia, C.dias), A.inicioMin >= C.inicioDiaMin, Fin =< C.finDiaMin,
    0 is (A.inicioMin-C.inicioDiaMin) mod C.turnoMin,
    S.duracionMin > 0, 0 is S.duracionMin mod C.turnoMin,
    forall(member(Receso,C.recesos), (Fin =< Receso.inicioMin ; A.inicioMin >= Receso.finMin)),
    member(F,E.disponibilidades),
    F.profesorId =:= P.id, F.cursoId =:= S.cursoId, F.dia =:= A.dia,
    F.inicioMin =< A.inicioMin, Fin =< F.finMin,
    !.

validar_par(clase(A,S,_,Fin), clase(B,T,_,OtroFin)) :-
    ( A.dia =:= B.dia ->
        S.seccionId =\= T.seccionId,
        ( A.inicioMin < OtroFin, B.inicioMin < Fin ->
            A.profesorId =\= B.profesorId, A.aulaId =\= B.aulaId,
            \+ (member(G,S.grupos), memberchk(G,T.grupos))
        ; true )
    ; true ).

puntaje_independiente(E, Clases, Costo) :-
    C = E.config,
    W = C.pesos,
    findall(Puntos,
            ( member(clase(A,_,R,Fin), Clases), member(clase(B,_,T,_), Clases),
              misma_agenda(A,B), B.inicioMin >= Fin,
              \+ (member(clase(M,_,_,_), Clases), misma_agenda(A,M),
                  M.inicioMin >= Fin, M.inicioMin < B.inicioMin),
              H is B.inicioMin-Fin,
              ( H =< C.consecutivoMaxMin ->
                  (R.edificio =:= T.edificio -> Edi = 0 ; Edi = W.edificio),
                  Viaje is W.piso*abs(R.piso-T.piso)+Edi
              ; Viaje = 0 ),
              Puntos is Viaje+W.hueco*max(0,H-C.toleranciaHuecoMin)
            ), Costos),
    findall(1,
            ( member(clase(A,_,_,_), Clases), member(P, E.previas),
              A.sesionId =:= P.sesionId,
              \+ (member(F,E.fijas), F.obligatoria == true, F.sesionId =:= A.sesionId),
              once((member(K,[profesorId,aulaId,dia,inicioMin]),
                    get_dict(K,P,Antes), get_dict(K,A,Ahora), Antes =\= Ahora))
            ), Cambios),
    sum_list(Costos, Pares), length(Cambios, N),
    Costo is Pares+N*W.estabilidad.

misma_agenda(A,B) :- A.profesorId =:= B.profesorId, A.dia =:= B.dia.

:- end_tests(motor).
