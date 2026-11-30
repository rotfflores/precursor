/* Panel del precursor regular. Todo se guarda en el propio dispositivo. */
(function () {
  'use strict';

  const { Almacen, el, avisar, copiar } = window.Comun;
  const D = window.Datos;
  const U = window.UI;
  const TEXTO_DIARIO = 'https://wol.jw.org/es/wol/h/r4/lp-s';
  const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
  const $ = id => document.getElementById(id);
  /* Marca una parte para que el tutorial de su apartado pueda señalarla. */
  const guia = (nombre, nodo) => { if (nodo) nodo.dataset.guia = nombre; return nodo; };

  let anioElegido = D.anioServicio(D.hoy());
  let mesElegido = D.iso(D.hoy()).slice(0, 7);
  let verTabla = false;

  /* ---------- Anotar tiempo (ventana) ---------- */
  function anotarTiempo() {
    const hoyIso = D.iso(D.hoy());
    const horas = U.entrada('horas', 'number', { min: 0, max: 24, step: 'any', inputmode: 'decimal', placeholder: '0' });
    const minutos = U.entrada('minutos', 'number', { min: 0, max: 59, step: 1, inputmode: 'numeric', placeholder: '0' });
    const rapidos = el('div', { class: 'fila atajos' }, [[0, 30, '30 min'], [1, 0, '1 h'], [1, 30, '1 h 30'], [2, 0, '2 h'], [3, 0, '3 h']].map(([h, m, texto]) =>
      el('button', { type: 'button', class: 'atajo', onclick: () => { horas.value = h || ''; minutos.value = m || ''; } }, texto)));
    let dialogo;
    const form = U.formulario(datos => {
      const min = Math.round(D.numero(datos.get('horas')) * 60 + D.numero(datos.get('minutos')));
      const credito = Math.round(D.numero(datos.get('credito')) * 60);
      if (!min && !credito) return avisar('Escribe las horas o los minutos');
      D.agregarRegistro({ fecha: datos.get('fecha'), min, credito, nota: datos.get('nota').trim() });
      anioElegido = D.anioServicio(D.deIso(datos.get('fecha')));
      mesElegido = datos.get('fecha').slice(0, 7);
      dialogo.close();
      pintar();
      avisar('Tiempo anotado');
    },
      el('div', { class: 'campos dos' },
        U.campo('Fecha', U.entrada('fecha', 'date', { value: hoyIso, max: hoyIso, required: true }), 'ancho'),
        U.campo('Horas', horas), U.campo('Minutos', minutos),
        el('div', { class: 'ancho' }, rapidos),
        U.campo('Horas de crédito (opcional)', U.entrada('credito', 'number', { min: 0, max: 24, step: 'any', inputmode: 'decimal', placeholder: '0' }), 'ancho'),
        U.campo('Nota (opcional)', U.entrada('nota', 'text', { maxlength: 120, placeholder: 'Con quién saliste, dónde…' }), 'ancho')),
      el('div', { class: 'modal-pie' },
        U.boton('Cancelar', () => dialogo.close()),
        U.boton('Guardar', null, { tipo: 'principal', ico: 'check', enviar: true })));
    dialogo = U.ventana('Anotar tiempo', form);
    horas.focus();
  }

  /* ---------- Horas que ya se llevan ---------- */
  function horasQueLlevo(alCerrar) {
    const hoy = D.hoy();
    const anio = D.anioServicio(hoy);
    const mes = hoy.toLocaleDateString('es', { month: 'long' });
    const anotadas = D.sumar(D.registrosEntre(D.inicioAnio(anio), D.finAnio(anio)));
    const anotadasMes = D.sumar(D.delMes(hoy));
    const { nombre } = D.ajustes();
    const casilla = (campo, max, ejemplo) =>
      U.entrada(campo, 'number', { min: 0, max, step: 'any', inputmode: 'decimal', placeholder: ejemplo });
    const total = casilla('total', 3000, 'Ejemplo: 120');
    let dialogo;
    const form = U.formulario(datos => {
      const minutos = campo => Math.round(D.numero(datos.get(campo), -1) * 60);
      const min = minutos('total');
      if (min < 0) return avisar('Escribe tus horas o toca «Agregar más tarde»');
      const minMes = datos.get('mes') ? minutos('mes') : anotadasMes;
      if (minMes < anotadasMes) return avisar(`En ${mes} ya tienes ${D.horas(anotadasMes)} anotadas: escribe esa cantidad o más`);
      const nuevasDelMes = minMes - anotadasMes;
      const minimo = anotadas + nuevasDelMes;
      if (min < minimo) return avisar(`El total del año incluye las de ${mes}: escribe ${D.horas(minimo)} o más`);
      /* Las del mes se anotan como registro (cuentan en el mes y en el informe);
         el resto del año se guarda como «Horas anteriores». */
      if (nuevasDelMes) D.agregarRegistro({ fecha: D.iso(hoy), min: nuevasDelMes, credito: 0, nota: 'Horas que ya llevaba este mes' });
      Almacen.guardar('previas', { ...D.objeto('previas'), [anio]: min - minimo });
      dialogo.close();
      pintar();
      avisar('Horas guardadas');
    },
      el('p', { class: 'modal-texto' }, `Cuenta todas las de este año de servicio, desde septiembre de ${anio - 1}.`),
      el('div', { class: 'campos' },
        U.campo('Horas del año de servicio', total, 'ancho'),
        U.campo(`De esas, las de ${mes} (opcional)`, casilla('mes', 744, 'Ejemplo: 35'), 'ancho')),
      el('div', { class: 'modal-pie' },
        U.boton('Agregar más tarde', () => dialogo.close()),
        U.boton('Guardar', null, { tipo: 'principal', ico: 'check', enviar: true })));
    dialogo = U.ventana(`${nombre ? `${nombre}, ¿cuántas` : '¿Cuántas'} horas llevas hasta ahora?`, form);
    dialogo.addEventListener('close', () => {
      Almacen.guardar('preguntaHoras', true);
      if (alCerrar) alCerrar();
    });
    total.focus();
  }

  /* Se pregunta solo la primera vez que se entra; después queda el botón en «Inicio». */
  window.preguntarHoras = continuar => {
    const sinHoras = D.objeto('previas')[D.anioServicio(D.hoy())] === undefined;
    if (sinHoras && !Almacen.leer('preguntaHoras', false)) horasQueLlevo(continuar);
    else continuar();
  };

  /* ---------- Inicio: lo que se lleva y para qué sirve cada apartado ---------- */
  function panelInicio() {
    const a = D.ajustes();
    const f = D.hoy();
    const p = D.progreso(D.anioServicio(f));

    const marcador = (rotulo, min, meta) => el('div', {},
      el('small', {}, rotulo),
      el('p', { class: 'cifra-grande' }, D.horas(min)),
      U.medidor(meta ? min / meta : 0, { tono: meta && min >= meta ? 'bien' : '' }),
      el('p', { class: 'suave' }, !meta ? 'Sin meta' : min >= meta
        ? `Meta de ${D.horas(meta)} alcanzada`
        : `Meta: ${D.horas(meta)}. Faltan ${D.horas(meta - min)}.`));

    const llevas = U.tarjeta({ titulo: 'Llevas hasta hoy', subtitulo: 'Según las horas que has anotado.', clase: 'c12' },
      el('div', { class: 'llevas' },
        marcador(D.mayuscula(D.nombreMes(f)), D.sumar(D.delMes(f)), a.metaMensual * 60),
        marcador(`Año de servicio ${p.anio}`, p.total, p.meta)),
      D.objeto('previas')[p.anio] === undefined
        ? el('div', { class: 'fila' }, U.boton('Agregar las horas que ya llevo', () => horasQueLlevo(), { ico: 'mas', id: 'agregar-llevo' }))
        : null);
    llevas.id = 'llevas';

    const apartados = U.tarjeta({ titulo: '¿Para qué sirve cada apartado?', subtitulo: 'Toca uno para abrirlo.', clase: 'c12' },
      el('ul', { class: 'apartados' }, PESTANAS.filter(([id]) => id !== 'inicio').map(([id, nombre, ico, , sirve]) => el('li', {},
        el('button', {
          type: 'button',
          onclick: () => { abrir(id); $(`tab-${id}`).focus({ preventScroll: true }); }
        },
          el('span', { class: 'indicador-ico' }, U.icono(ico)),
          el('span', { class: 'crece' }, el('strong', {}, nombre), el('small', {}, sirve)),
          U.icono('derecha'))))));

    return [
      U.cabecera('Inicio', 'Tus horas y lo que encontrarás aquí.'),
      el('div', { class: 'rejilla' }, llevas, guia('apartados', apartados))
    ];
  }

  /* ---------- Mis horas ---------- */
  function panelProgreso() {
    const a = D.ajustes();
    const f = D.hoy();
    const p = D.progreso(anioElegido);
    const anios = [...new Set([D.anioServicio(f), anioElegido, ...D.lista('registros').map(r => D.anioServicio(D.deIso(r.fecha)))])].sort((x, y) => y - x);

    const selector = el('select', {
      'aria-label': 'Año de servicio', id: 'elegir-anio',
      onchange: e => {
        anioElegido = Number(e.target.value);
        mesElegido = anioElegido === D.anioServicio(f) ? D.iso(f).slice(0, 7) : `${anioElegido}-08`;
        pintar();
      }
    }, anios.map(x => el('option', { value: x, selected: x === anioElegido }, `Año de servicio ${x}`)));

    let estado;
    if (p.meta && p.falta === 0) estado = U.chip('Meta del año alcanzada', 'bien', 'check');
    else if (!p.enCurso) estado = U.chip('Año cerrado', '', 'calendario');
    else if (p.diferencia >= 0) estado = U.chip(`${D.horas(p.diferencia)} por encima del ritmo`, 'bien', 'tendencia');
    else estado = U.chip(`Faltan ${D.horas(-p.diferencia)} para ir al ritmo`, 'ojo', 'alerta');

    const dato = (rotulo, valor) => el('div', {}, el('dt', {}, rotulo), el('dd', {}, valor));
    const resumen = U.tarjeta({ titulo: 'Avance del año', subtitulo: `Septiembre ${anioElegido - 1} – agosto ${anioElegido}`, clase: p.enCurso ? 'c7' : 'c12' },
      el('div', { class: 'resumen' },
        U.anillo({ fraccion: p.fraccion, marca: p.enCurso ? p.fraccionEsperada : undefined, valor: `${Math.floor(p.fraccion * 100)}%`, detalle: 'completado' }),
        el('div', {},
          el('p', { class: 'cifra-grande' }, D.horas(p.total), el('span', {}, ` de ${a.metaAnual} h`)),
          estado,
          el('dl', { class: 'datos' },
            dato('Te faltan', D.horas(p.falta)),
            p.enCurso ? dato('Días restantes', String(p.restantes)) : null,
            p.enCurso ? dato('Esperado a hoy', D.horas(p.esperado)) : null))));

    let esteMes = null;
    if (p.enCurso) {
      const minMes = D.sumar(D.delMes(f));
      const meta = a.metaMensual * 60;
      const quedan = new Date(f.getFullYear(), f.getMonth() + 1, 0).getDate() - f.getDate() + 1;
      esteMes = U.tarjeta({ titulo: D.mayuscula(D.nombreMes(f)), subtitulo: `${quedan === 1 ? 'Queda 1 día' : `Quedan ${quedan} días`} contando hoy`, clase: 'c5' },
        el('p', { class: 'cifra-grande' }, D.horas(minMes), el('span', {}, ` de ${a.metaMensual} h`)),
        U.medidor(meta ? minMes / meta : 0),
        el('p', { class: 'suave' }, meta && minMes >= meta ? 'Meta del mes alcanzada.' : `Faltan ${D.horas(Math.max(0, meta - minMes))} para la meta del mes.`),
        el('div', { class: 'ritmo' },
          el('div', {}, el('strong', {}, `${D.decimal(p.porSemana / 60)} h`), el('span', {}, 'por semana')),
          el('div', {}, el('strong', {}, `${D.decimal(p.porMes / 60)} h`), el('span', {}, 'por mes'))),
        el('p', { class: 'suave' }, 'Ritmo necesario para cumplir la meta anual.'));
    }

    const meses = Array.from({ length: 12 }, (_, i) => {
      const fecha = new Date(anioElegido - 1, 8 + i, 1);
      const clave = D.iso(fecha).slice(0, 7);
      return { clave, corto: D.mesCorto(fecha), nombre: D.mayuscula(D.nombreMes(fecha)), min: D.sumar(D.delMes(fecha)), elegido: clave === mesElegido };
    });
    const elegirMes = clave => { mesElegido = clave; pintar(); };
    const tabla = el('div', { class: 'tabla-caja' }, el('table', {},
      el('thead', {}, el('tr', {}, el('th', {}, 'Mes'), el('th', {}, 'Horas'), el('th', {}, 'Frente a la meta'))),
      el('tbody', {}, meses.map(m => el('tr', {},
        el('td', {}, m.nombre), el('td', {}, D.horas(m.min)),
        el('td', {}, m.min >= a.metaMensual * 60 ? 'Alcanzada' : m.min ? `Faltaron ${D.horas(a.metaMensual * 60 - m.min)}` : '—'))))));
    const grafica = U.tarjeta({
      titulo: 'Horas por mes', subtitulo: 'Toca un mes para ver sus registros. ✓ marca los meses que alcanzan la meta.', clase: 'c12',
      accion: U.boton(verTabla ? 'Ver gráfica' : 'Ver tabla', () => { verTabla = !verTabla; pintar(); }, { tipo: 'chico', id: 'cambiar-vista' })
    }, verTabla ? tabla : U.graficaMeses({ meses, meta: a.metaMensual * 60, alElegir: elegirMes }));

    const delElegido = D.delMes(D.deIso(`${mesElegido}-01`)).sort((x, y) => y.fecha.localeCompare(x.fecha));
    const registros = U.tarjeta({
      titulo: 'Registros', subtitulo: `${delElegido.length} ${delElegido.length === 1 ? 'anotación' : 'anotaciones'} · ${D.horas(D.sumar(delElegido))}`, clase: 'c8',
      accion: U.selectorMes({ mes: mesElegido, min: `${anioElegido - 1}-09`, max: `${anioElegido}-08`, alCambiar: elegirMes })
    }, delElegido.length
      ? el('ul', { class: 'filas' }, delElegido.map(r => {
        const dia = D.deIso(r.fecha);
        return el('li', {},
          el('div', { class: 'fecha' }, el('strong', {}, String(dia.getDate())), el('span', {}, D.mesCorto(dia))),
          el('div', { class: 'crece' },
            el('div', { class: 'linea' }, el('strong', {}, D.horas(r.min)), r.credito ? U.chip(`Crédito ${D.horas(r.credito)}`) : null),
            el('p', { class: 'suave' }, r.nota || D.mayuscula(D.fechaCorta(r.fecha)))),
          U.botonIcono('basura', `Eliminar el registro del ${D.fechaCorta(r.fecha)}`, async () => {
            if (!await U.confirmar({ titulo: 'Eliminar registro', texto: `Se eliminarán ${D.horas(r.min)} del ${D.fechaCorta(r.fecha)}.` })) return;
            Almacen.guardar('registros', D.lista('registros').filter(x => x.id !== r.id));
            pintar();
          }, { tipo: 'peligro' }));
      }))
      : U.vacio('calendario', 'Sin registros este mes', 'Anota tu primer rato de ministerio y aparecerá aquí.', U.boton('Anotar tiempo', anotarTiempo, { ico: 'mas' })));

    const previas = U.tarjeta({ titulo: 'Horas anteriores', subtitulo: 'Lo que ya llevabas este año de servicio antes de usar la página.', clase: 'c4' },
      U.formulario(datos => {
        const todas = D.objeto('previas');
        todas[anioElegido] = Math.round(D.numero(datos.get('previas')) * 60);
        Almacen.guardar('previas', todas);
        pintar();
        avisar('Horas anteriores guardadas');
      },
        U.campo('Horas acumuladas', U.entrada('previas', 'number', { min: 0, step: 'any', value: p.previas ? p.previas / 60 : '', placeholder: '0' })),
        U.boton('Guardar', null, { enviar: true, tipo: 'ancho-total' })),
      el('p', { class: 'suave' }, 'Cuentan para el total del año, no para un mes en particular.'));

    return [
      U.cabecera('Mis horas', 'Tu avance frente a la meta anual y mensual.', selector),
      el('div', { class: 'rejilla' }, guia('avance', resumen), guia('mes', esteMes), guia('grafica', grafica),
        guia('registros', registros), guia('previas', previas))
    ];
  }

  /* ---------- Cronómetro ---------- */
  function panelCronometro() {
    const c = D.leerCrono();
    const corre = Boolean(c.inicio);
    const ms = D.transcurrido(c);
    const guardar = nuevo => { Almacen.guardar('crono', nuevo); pintar(); };
    const limpio = { inicio: null, acumulado: 0, fecha: null };

    const principal = corre
      ? U.boton('Pausar', () => guardar({ ...c, inicio: null, acumulado: D.transcurrido(c) }), { tipo: 'principal grande', ico: 'pausa', id: 'crono-principal' })
      : U.boton(ms ? 'Reanudar' : 'Iniciar', () => guardar({ ...c, inicio: Date.now(), fecha: c.fecha || D.iso(new Date()) }), { tipo: 'principal grande', ico: 'play', id: 'crono-principal' });

    const reloj = U.tarjeta({ clase: 'c8 centrada' },
      U.chip(corre ? 'En curso' : ms ? 'En pausa' : 'Listo para empezar', corre ? 'bien' : ms ? 'ojo' : ''),
      U.anillo({ fraccion: (ms % 3600000) / 3600000, valor: D.comoReloj(ms), detalle: 'una vuelta = 1 hora', id: 'reloj', tono: 'reloj' }),
      guia('controles', el('div', { class: 'fila centro' },
        principal,
        ms || corre ? U.boton('Anotar tiempo', () => {
          const min = Math.round(D.transcurrido(c) / 60000);
          if (!min) return avisar('Aún no llega a un minuto');
          D.agregarRegistro({ fecha: c.fecha || D.iso(new Date()), min, credito: 0, nota: 'Cronómetro' });
          guardar(limpio);
          avisar(`Anotado: ${D.horas(min)}`);
        }, { tipo: 'grande', ico: 'check' }) : null,
        ms || corre ? U.botonIcono('basura', 'Descartar el tiempo', async () => {
          if (await U.confirmar({ titulo: 'Descartar tiempo', texto: 'El tiempo del cronómetro se perderá sin anotarse.', accion: 'Descartar' })) guardar(limpio);
        }, { tipo: 'peligro' }) : null)),
      el('p', { class: 'suave' }, 'Puedes cerrar la página: el tiempo se conserva.'));

    const hoy = D.iso(D.hoy());
    const deHoy = D.lista('registros').filter(r => r.fecha === hoy);
    const lateral = U.tarjeta({ titulo: 'Anotado hoy', clase: 'c4' },
      el('p', { class: 'cifra-grande' }, D.horas(D.sumar(deHoy))),
      deHoy.length
        ? el('ul', { class: 'filas compactas' }, deHoy.map(r => el('li', {},
          el('div', { class: 'crece' }, el('strong', {}, D.horas(r.min)), el('p', { class: 'suave' }, r.nota || 'Sin nota')))))
        : el('p', { class: 'suave' }, 'Todavía no has anotado tiempo hoy.'));

    return [U.cabecera('Cronómetro', 'Mide tu tiempo en el ministerio y anótalo con un toque.'), el('div', { class: 'rejilla' }, reloj, guia('hoy', lateral))];
  }

  setInterval(() => {
    const c = D.leerCrono();
    pintarEstadoCrono(c);
    const reloj = $('reloj');
    if (!reloj || !c.inicio) return;
    const ms = D.transcurrido(c);
    reloj.textContent = D.comoReloj(ms);
    const arco = reloj.closest('.anillo').querySelector('.anillo-avance');
    const vuelta = 2 * Math.PI * 52;
    arco.setAttribute('stroke-dasharray', `${((ms % 3600000) / 3600000) * vuelta} ${vuelta}`);
    arco.style.opacity = 1;
  }, 1000);

  /* ---------- Revisitas y cursos ---------- */
  let filtro = 'todas';
  let busqueda = '';

  const guardarVisitas = nuevas => { Almacen.guardar('visitas', nuevas); pintar(); };
  const diasPara = v => D.diasEntre(D.hoy(), D.deIso(v.fecha));

  function editarVisita(id, { visitada } = {}) {
    const actual = D.lista('visitas').find(v => v.id === id) || {};
    let dialogo;
    const form = U.formulario(datos => {
      const v = Object.fromEntries(['nombre', 'tipo', 'lugar', 'tema', 'proxima', 'fecha', 'hora'].map(k => [k, String(datos.get(k) || '').trim()]));
      if (!v.nombre) return avisar('Escribe un nombre o una referencia');
      const visitas = D.lista('visitas');
      dialogo.close();
      guardarVisitas(actual.id
        ? visitas.map(x => (x.id === actual.id ? { ...x, ...v } : x))
        : [...visitas, { id: D.nuevoId(), ultima: '', ...v }]);
      avisar('Guardado');
    },
      el('div', { class: 'campos dos' },
        U.campo('Nombre o referencia', U.entrada('nombre', 'text', { required: true, maxlength: 80, value: actual.nombre || '' }), 'ancho'),
        U.campo('Tipo', el('select', { name: 'tipo' },
          el('option', { value: 'revisita', selected: actual.tipo !== 'curso' }, 'Revisita'),
          el('option', { value: 'curso', selected: actual.tipo === 'curso' }, 'Curso bíblico'))),
        U.campo('Lugar', U.entrada('lugar', 'text', { maxlength: 120, value: actual.lugar || '' })),
        U.campo('Próxima visita', U.entrada('fecha', 'date', { value: actual.fecha || '' })),
        U.campo('Hora', U.entrada('hora', 'time', { value: actual.hora || '' })),
        U.campo('De qué hablamos', el('textarea', { name: 'tema', rows: 3, maxlength: 400, value: actual.tema || '' }), 'ancho'),
        U.campo('Para la próxima (pregunta o texto)', U.entrada('proxima', 'text', { maxlength: 200, value: actual.proxima || '' }), 'ancho')),
      U.nota('candado', 'Se guarda solo en tu dispositivo. Anota lo necesario y respeta la privacidad de las personas y las leyes de protección de datos.'),
      el('div', { class: 'modal-pie' },
        U.boton('Cancelar', () => dialogo.close()),
        U.boton('Guardar', null, { tipo: 'principal', ico: 'check', enviar: true })));
    dialogo = U.ventana(visitada ? 'Programa la próxima visita' : actual.id ? 'Editar' : 'Nueva revisita o curso', form);
    form.querySelector(visitada ? '[name=fecha]' : '[name=nombre]').focus();
  }

  function etiquetaFecha(v) {
    if (!v.fecha) return U.chip('Sin fecha');
    const d = diasPara(v);
    if (d < 0) return U.chip(`Atrasada ${-d} ${d === -1 ? 'día' : 'días'}`, 'mal', 'alerta');
    if (d === 0) return U.chip('Hoy', 'bien', 'calendario');
    return U.chip(d === 1 ? 'Mañana' : `En ${d} días`, d <= 2 ? 'ojo' : '', 'calendario');
  }

  function filaVisita(v) {
    const iniciales = v.nombre.split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase();
    const cuando = v.fecha ? `${D.mayuscula(D.fechaCorta(v.fecha))}${v.hora ? ` · ${v.hora}` : ''}` : '';
    return el('li', { class: 'visita' },
      el('span', { class: `avatar ${v.tipo === 'curso' ? 'curso' : ''}`, 'aria-hidden': 'true' }, iniciales),
      el('div', { class: 'crece' },
        el('div', { class: 'linea' }, el('strong', {}, v.nombre), U.chip(v.tipo === 'curso' ? 'Curso bíblico' : 'Revisita', v.tipo === 'curso' ? 'info' : ''), etiquetaFecha(v)),
        cuando || v.lugar ? el('div', { class: 'meta-linea' },
          cuando ? el('span', {}, U.icono('calendario'), cuando) : null,
          v.lugar ? el('span', {}, U.icono('lugar'), v.lugar) : null) : null,
        v.tema ? el('p', {}, v.tema) : null,
        v.proxima ? el('p', { class: 'pendiente' }, el('b', {}, 'Para la próxima: '), v.proxima) : null,
        v.ultima ? el('p', { class: 'suave' }, `Última visita: ${D.fechaCorta(v.ultima)}`) : null),
      el('div', { class: 'acciones-fila' },
        U.boton('Visitada hoy', () => {
          guardarVisitas(D.lista('visitas').map(x => (x.id === v.id ? { ...x, ultima: D.iso(D.hoy()), fecha: '', hora: '' } : x)));
          editarVisita(v.id, { visitada: true });
        }, { tipo: 'chico', ico: 'check' }),
        U.botonIcono('lapiz', `Editar ${v.nombre}`, () => editarVisita(v.id)),
        U.botonIcono('basura', `Eliminar ${v.nombre}`, async () => {
          if (await U.confirmar({ titulo: 'Eliminar de la lista', texto: `Se eliminará a «${v.nombre}» con sus notas.` })) {
            guardarVisitas(D.lista('visitas').filter(x => x.id !== v.id));
          }
        }, { tipo: 'peligro' })));
  }

  function panelVisitas() {
    const visitas = D.lista('visitas');
    const listado = el('div', {});

    function pintarListado() {
      const texto = busqueda.trim().toLowerCase();
      const visibles = visitas
        .filter(v => filtro === 'todas' || v.tipo === filtro)
        .filter(v => !texto || [v.nombre, v.lugar, v.tema, v.proxima].join(' ').toLowerCase().includes(texto))
        .sort((a, b) => (a.fecha || '9999').localeCompare(b.fecha || '9999') || (a.hora || '').localeCompare(b.hora || ''));
      listado.replaceChildren(visibles.length
        ? el('ul', { class: 'filas' }, visibles.map(filaVisita))
        : visitas.length
          ? U.vacio('buscar', 'Sin resultados', 'Prueba con otra búsqueda o cambia el filtro.')
          : U.vacio('personas', 'Tu lista está vacía', 'Agrega a las personas que quieres volver a visitar.', U.boton('Agregar la primera', () => editarVisita(), { ico: 'mas' })));
    }
    pintarListado();

    const conFecha = visitas.filter(v => v.fecha);
    const atrasadas = conFecha.filter(v => diasPara(v) < 0).length;
    const cifras = el('div', { class: 'indicadores' },
      U.indicador({ rotulo: 'Revisitas', valor: String(visitas.filter(v => v.tipo !== 'curso').length), ico: 'personas' }),
      U.indicador({ rotulo: 'Cursos bíblicos', valor: String(visitas.filter(v => v.tipo === 'curso').length), ico: 'libro' }),
      U.indicador({ rotulo: 'Para hoy', valor: String(conFecha.filter(v => diasPara(v) === 0).length), ico: 'calendario' }),
      U.indicador({ rotulo: 'Atrasadas', valor: String(atrasadas), ico: 'alerta', tono: atrasadas ? 'mal' : '' }));

    const herramientas = el('div', { class: 'barra-lista' },
      el('div', { class: 'buscador' }, U.icono('buscar'), el('input', {
        type: 'search', id: 'buscar-visita', value: busqueda, placeholder: 'Buscar por nombre, lugar o tema', 'aria-label': 'Buscar',
        oninput: e => { busqueda = e.target.value; pintarListado(); }
      })),
      el('div', { class: 'segmentos', role: 'group', 'aria-label': 'Filtrar' }, [['todas', 'Todas'], ['revisita', 'Revisitas'], ['curso', 'Cursos']].map(([id, texto]) =>
        el('button', { type: 'button', id: `filtro-${id}`, 'aria-pressed': String(filtro === id), onclick: () => { filtro = id; pintar(); } }, texto))));

    return [
      U.cabecera('Revisitas y cursos', 'A quién visitar, cuándo y de qué hablar.',
        U.boton('Agregar', () => editarVisita(), { tipo: 'principal', ico: 'mas', id: 'agregar-visita' })),
      guia('cifras', cifras),
      U.tarjeta({}, guia('buscar', herramientas), guia('lista', listado)),
      U.nota('candado', 'Estos datos se quedan en tu dispositivo.')
    ];
  }

  /* ---------- Mi semana ---------- */
  function panelSemana() {
    const guardada = D.lista('semana');
    const plan = DIAS.map((_, i) => D.numero(guardada[i]));
    const p = D.progreso(D.anioServicio(D.hoy()));
    const deHoy = (new Date().getDay() + 6) % 7;
    const resultado = U.tarjeta({ titulo: 'Resumen del plan', clase: 'c4' });
    const barras = [];

    function calcular() {
      const total = plan.reduce((s, x) => s + x, 0);
      const necesario = p.porSemana / 60;
      const alcanza = total + 0.05 >= necesario;
      const mayor = Math.max(...plan, 1);
      barras.forEach((b, i) => { b.style.width = `${(plan[i] / mayor) * 100}%`; });
      resultado.replaceChildren(
        el('header', { class: 'tarjeta-cabeza' }, el('div', {}, el('h4', {}, 'Resumen del plan'))),
        el('p', { class: 'cifra-grande' }, `${D.decimal(total)} h`, el('span', {}, ' por semana')),
        U.medidor(necesario ? total / necesario : 1, { tono: alcanza ? 'bien' : 'ojo' }),
        alcanza
          ? U.chip('El plan alcanza tu meta', 'bien', 'check')
          : U.chip(`Faltan ${D.decimal(necesario - total)} h por semana`, 'ojo', 'alerta'),
        el('dl', { class: 'datos vertical' },
          el('div', {}, el('dt', {}, 'Necesitas por semana'), el('dd', {}, `${D.decimal(necesario)} h`)),
          el('div', {}, el('dt', {}, 'Proyección al mes'), el('dd', {}, `${D.decimal(total * 52 / 12)} h`)),
          el('div', {}, el('dt', {}, 'Planeado para hoy'), el('dd', {}, `${D.decimal(plan[deHoy])} h`))));
    }

    const dias = U.tarjeta({ titulo: 'Horas planeadas por día', subtitulo: 'Se guarda automáticamente.', clase: 'c8' },
      el('ul', { class: 'plan' }, DIAS.map((dia, i) => {
        const barra = el('span', {});
        barras.push(barra);
        return el('li', { class: i === deHoy ? 'es-hoy' : '' },
          el('strong', {}, dia, i === deHoy ? U.chip('Hoy', 'info') : null),
          el('div', { class: 'plan-barra', 'aria-hidden': 'true' }, barra),
          U.contador({
            id: `dia-${i}`, valor: plan[i], max: 16, paso: 0.5, etiqueta: `horas del ${dia.toLowerCase()}`,
            alCambiar: n => { plan[i] = n; Almacen.guardar('semana', plan); calcular(); }
          }));
      })));
    calcular();

    return [U.cabecera('Mi semana', 'Reparte tus horas y comprueba si el plan alcanza la meta.'),
      el('div', { class: 'rejilla' }, guia('dias', dias), guia('plan', resultado))];
  }

  /* ---------- Rutina espiritual ---------- */
  const HABITOS = [
    { id: 'oracion', nombre: 'Oración sin prisas' },
    { id: 'texto', nombre: 'Texto diario' },
    { id: 'biblia', nombre: 'Lectura de la Biblia' },
    { id: 'estudio', nombre: 'Estudio personal' },
    { id: 'preparar', nombre: 'Preparar el ministerio o la reunión' }
  ];
  function leerRutina() {
    const r = D.objeto('rutina');
    return { habitos: Array.isArray(r.habitos) ? r.habitos : HABITOS, dias: r.dias || {} };
  }

  function panelRutina() {
    const r = leerRutina();
    const f = D.hoy();
    const clave = D.iso(f);
    const hechos = new Set(r.dias[clave] || []);
    const guardar = () => { Almacen.guardar('rutina', r); pintar(); };
    const cuenta = dia => (r.dias[dia] || []).filter(id => r.habitos.some(h => h.id === id)).length;
    const hace = n => new Date(f.getFullYear(), f.getMonth(), f.getDate() - n);
    const total = r.habitos.length;

    let racha = 0;
    for (let i = cuenta(clave) ? 0 : 1; cuenta(D.iso(hace(i))) > 0; i++) racha++;

    const habitos = el('ul', { class: 'habitos' }, r.habitos.map(h => el('li', { class: hechos.has(h.id) ? 'hecho' : '' },
      el('label', {},
        el('input', {
          type: 'checkbox', id: `habito-${h.id}`, checked: hechos.has(h.id),
          onchange: e => {
            if (e.target.checked) hechos.add(h.id); else hechos.delete(h.id);
            r.dias[clave] = [...hechos];
            guardar();
          }
        }),
        el('span', {}, h.nombre)),
      h.id === 'texto' ? U.enlace('Leer', TEXTO_DIARIO, { tipo: 'chico', ico: 'externo' }) : null,
      U.botonIcono('basura', `Quitar «${h.nombre}»`, async () => {
        if (!await U.confirmar({ titulo: 'Quitar de la rutina', texto: `«${h.nombre}» dejará de aparecer en tu lista.`, accion: 'Quitar' })) return;
        r.habitos = r.habitos.filter(x => x.id !== h.id);
        guardar();
      }, { tipo: 'peligro discreto' }))));

    const nuevo = U.formulario(datos => {
      const nombre = datos.get('habito').trim();
      if (!nombre) return;
      r.habitos = [...r.habitos, { id: D.nuevoId(), nombre }];
      guardar();
    }, el('div', { class: 'agregar' },
      U.entrada('habito', 'text', { id: 'habito-nuevo', maxlength: 60, placeholder: 'Agregar: adoración en familia, memorizar un texto…', 'aria-label': 'Nuevo hábito' }),
      U.boton('Agregar', null, { enviar: true, ico: 'mas' })));

    const hoyHechos = cuenta(clave);
    const lista = U.tarjeta({ titulo: 'Hoy', subtitulo: D.mayuscula(f.toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' })), clase: 'c7' },
      guia('habitos', habitos), guia('nuevo', nuevo));

    const semana = el('ol', { class: 'semana-puntos' }, Array.from({ length: 7 }, (_, i) => {
      const dia = hace(6 - i);
      const n = cuenta(D.iso(dia));
      const estado = total && n >= total ? 'lleno' : n ? 'medio' : '';
      return el('li', { class: estado, title: `${n} de ${total}` },
        el('span', {}, dia.toLocaleDateString('es', { weekday: 'short' }).replace('.', '')),
        el('b', {}, estado === 'lleno' ? U.icono('check') : String(n)),
        el('span', { class: 'solo-lector' }, `${n} de ${total}`));
    }));

    const lateral = el('div', { class: 'columna c5' },
      guia('racha', U.tarjeta({ clase: 'centrada' },
        U.anillo({ fraccion: total ? hoyHechos / total : 0, valor: `${hoyHechos}/${total}`, detalle: 'hoy', tono: 'bien' }),
        el('p', { class: 'racha' }, U.icono('llama'), racha ? `${racha} ${racha === 1 ? 'día seguido' : 'días seguidos'}` : 'Comienza tu racha hoy'))),
      guia('dias7', U.tarjeta({ titulo: 'Últimos 7 días' }, semana)));

    return [U.cabecera('Rutina espiritual', 'Cuida primero tu relación con Jehová.'), el('div', { class: 'rejilla' }, lista, lateral)];
  }

  /* ---------- Informe mensual ---------- */
  let mesInforme = null;

  function mesSugerido() {
    const f = D.hoy();
    /* Durante los primeros días del mes lo normal es informar el mes anterior. */
    return D.iso(f.getDate() <= 10 ? new Date(f.getFullYear(), f.getMonth() - 1, 1) : f).slice(0, 7);
  }

  function panelInforme() {
    mesInforme = mesInforme || mesSugerido();
    const inicio = D.deIso(`${mesInforme}-01`);
    const regs = D.delMes(inicio);
    const reales = regs.reduce((s, r) => s + r.min, 0);
    const credito = regs.reduce((s, r) => s + (r.credito || 0), 0);
    /* Los minutos sobrantes se acumulan para el mes siguiente del mismo año de servicio. */
    const anteriores = D.registrosEntre(D.inicioAnio(D.anioServicio(inicio)), new Date(inicio.getFullYear(), inicio.getMonth(), 0))
      .reduce((s, r) => s + r.min, 0);
    const horasInforme = Math.floor((anteriores + reales) / 60) - Math.floor(anteriores / 60);
    const sobrante = (anteriores + reales) % 60;

    const guardados = D.objeto('informes')[mesInforme] || {};
    const datos = {
      cursos: guardados.cursos ?? D.lista('visitas').filter(v => v.tipo === 'curso').length,
      comentario: guardados.comentario ?? (credito ? `Horas de crédito: ${D.decimal(credito / 60)}` : '')
    };
    const participo = reales || credito ? 'Sí' : 'No';
    const nombre = D.ajustes().nombre;
    const hoja = el('article', { class: 'hoja' });

    const redactar = () => [
      `Informe de predicación — ${D.nombreMes(inicio)}`,
      nombre ? `Nombre: ${nombre}` : null,
      `Participé en el ministerio: ${participo}`,
      `Cursos bíblicos: ${datos.cursos}`,
      `Horas: ${horasInforme}`,
      datos.comentario ? `Comentarios: ${datos.comentario}` : null
    ].filter(Boolean).join('\n');

    function pintarHoja() {
      const fila = (rotulo, valor) => el('div', {}, el('dt', {}, rotulo), el('dd', {}, valor));
      hoja.replaceChildren(
        el('header', {}, el('small', {}, 'Informe de predicación'), el('h4', {}, D.mayuscula(D.nombreMes(inicio)))),
        el('dl', {},
          fila('Nombre', nombre || '—'),
          fila('Participé en el ministerio', participo),
          fila('Cursos bíblicos', String(datos.cursos)),
          fila('Horas', String(horasInforme)),
          fila('Comentarios', datos.comentario || '—')));
    }
    function cambiar(clave, valor) {
      datos[clave] = valor;
      const todos = D.objeto('informes');
      todos[mesInforme] = { ...todos[mesInforme], [clave]: valor };
      Almacen.guardar('informes', todos);
      pintarHoja();
    }
    pintarHoja();

    const editor = U.tarjeta({ titulo: 'Datos del mes', clase: 'c5' },
      U.selectorMes({ mes: mesInforme, max: D.iso(D.hoy()).slice(0, 7), alCambiar: m => { mesInforme = m; pintar(); } }),
      el('div', { class: 'grupo' }, el('span', {}, 'Cursos bíblicos'),
        U.contador({ id: 'cursos', valor: datos.cursos, max: 99, etiqueta: 'cursos bíblicos', alCambiar: n => cambiar('cursos', Math.floor(n)) })),
      U.campo('Comentarios', el('textarea', { rows: 3, maxlength: 200, value: datos.comentario, oninput: e => cambiar('comentario', e.target.value) })),
      U.nota('cronometro', `Anotado este mes: ${D.horas(reales)}. Se informan horas completas; quedan ${sobrante} min para el mes siguiente.`),
      nombre ? null : el('button', { type: 'button', class: 'enlace', onclick: () => abrir('ajustes') }, 'Agregar mi nombre en Ajustes'));

    const vista = U.tarjeta({ titulo: 'Vista previa', clase: 'c7' }, hoja,
      guia('enviar', el('div', { class: 'fila derecha' },
        navigator.share ? U.boton('Compartir', async () => { try { await navigator.share({ text: redactar() }); } catch (e) { /* cancelado */ } }, { ico: 'compartir' }) : null,
        U.boton('Copiar informe', async () => avisar(await copiar(redactar()) ? 'Informe copiado' : 'No se pudo copiar'), { tipo: 'principal', ico: 'copiar' }))));

    return [U.cabecera('Informe mensual', 'Revísalo y envíalo como acostumbres.'), el('div', { class: 'rejilla' }, guia('datos', editor), vista)];
  }

  /* ---------- Ajustes y respaldo ---------- */
  const RESPALDO = {
    ajustes: 'objeto', registros: 'lista', previas: 'objeto', crono: 'objeto', visitas: 'lista', semana: 'lista',
    rutina: 'objeto', informes: 'objeto'
  };

  function exportar() {
    const datos = {};
    Object.keys(RESPALDO).forEach(k => { const v = Almacen.leer(k, null); if (v !== null) datos[k] = v; });
    const url = URL.createObjectURL(new Blob([JSON.stringify({ app: 'notitas', version: 1, datos }, null, 2)], { type: 'application/json' }));
    const a = el('a', { href: url, download: `respaldo-no-hay-vida-mejor-${D.iso(new Date())}.json` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /* Solo se aceptan datos con la forma esperada, para no romper la página. */
  function datosValidos(clave, valor) {
    const esObjeto = v => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
    if (RESPALDO[clave] === 'objeto') return esObjeto(valor);
    if (!Array.isArray(valor)) return false;
    if (clave === 'semana') return true;
    if (!valor.every(esObjeto)) return false;
    if (clave === 'registros') return valor.every(r => /^\d{4}-\d{2}-\d{2}$/.test(r.fecha) && Number.isFinite(r.min));
    if (clave === 'visitas') return valor.every(v => typeof v.nombre === 'string' && (!v.fecha || /^\d{4}-\d{2}-\d{2}$/.test(v.fecha)));
    return true;
  }

  async function importar(archivo) {
    try {
      const contenido = JSON.parse(await archivo.text());
      if (contenido.app !== 'notitas' || !contenido.datos) throw new Error('formato');
      const entradas = Object.entries(contenido.datos).filter(([k]) => k in RESPALDO);
      if (!entradas.every(([k, v]) => datosValidos(k, v))) throw new Error('formato');
      if (!await U.confirmar({ titulo: 'Restaurar respaldo', texto: 'Los datos actuales se reemplazarán por los del archivo.', accion: 'Restaurar', peligro: false })) return;
      entradas.forEach(([k, v]) => Almacen.guardar(k, v));
      pintar();
      avisar('Respaldo restaurado');
    } catch (e) {
      avisar('Ese archivo no es un respaldo válido');
    }
  }

  function panelAjustes() {
    const a = D.ajustes();
    const form = U.formulario(datos => {
      Almacen.guardar('ajustes', {
        nombre: datos.get('nombre').trim(),
        metaAnual: D.numero(datos.get('metaAnual'), 600),
        metaMensual: D.numero(datos.get('metaMensual'), 50),
        contarCredito: datos.get('contarCredito') === 'on'
      });
      pintar();
      avisar('Ajustes guardados');
    },
      el('div', { class: 'campos dos' },
        U.campo('Tu nombre', U.entrada('nombre', 'text', { maxlength: 60, value: a.nombre, placeholder: 'Opcional' }), 'ancho'),
        U.campo('Meta anual (horas)', U.entrada('metaAnual', 'number', { min: 0, step: 1, value: a.metaAnual, required: true })),
        U.campo('Meta mensual (horas)', U.entrada('metaMensual', 'number', { min: 0, step: 1, value: a.metaMensual, required: true }))),
      el('label', { class: 'interruptor' },
        el('span', {}, el('strong', {}, 'Sumar las horas de crédito'), el('small', {}, 'Incluirlas en el avance de tus metas.')),
        U.entrada('contarCredito', 'checkbox', { checked: a.contarCredito, role: 'switch' })),
      el('div', { class: 'fila derecha' }, U.boton('Guardar cambios', null, { tipo: 'principal', enviar: true })));

    const archivo = U.entrada('respaldo', 'file', { accept: '.json,application/json', hidden: true, onchange: e => e.target.files[0] && importar(e.target.files[0]) });
    const opcion = (titulo, texto, control) => el('div', { class: 'opcion' }, el('div', {}, el('strong', {}, titulo), el('p', {}, texto)), control);

    return [
      U.cabecera('Ajustes', 'Tus metas y tus datos.'),
      el('div', { class: 'rejilla' },
        guia('perfil', U.tarjeta({ titulo: 'Perfil y metas', clase: 'c6' }, form)),
        el('div', { class: 'columna c6' },
          guia('respaldo', U.tarjeta({ titulo: 'Respaldo', subtitulo: 'Tus datos viven solo en este navegador.' },
            opcion('Descargar copia', 'Incluye tus revisitas: guárdala en un lugar seguro.', U.boton('Descargar', exportar, { ico: 'bajar' })),
            opcion('Restaurar copia', 'Para recuperar datos o pasarlos a otro dispositivo.', U.boton('Restaurar', () => archivo.click(), { ico: 'subir' })),
            archivo)),
          U.tarjeta({ titulo: 'Zona de cuidado', clase: 'zona-peligro' },
            opcion('Borrar todos mis datos', 'Horas, revisitas, plan semanal y rutina.', U.boton('Borrar', async () => {
              if (!await U.confirmar({ titulo: 'Borrar todos los datos', texto: 'Se borrarán tus horas, revisitas, plan semanal y rutina. No se puede deshacer.', accion: 'Borrar todo' })) return;
              [...Object.keys(RESPALDO), 'bolsas', 'guardadas', 'mis-textos', 'preguntaHoras'].forEach(k => Almacen.borrar(k));
              pintar();
              avisar('Datos borrados');
            }, { tipo: 'peligro', ico: 'basura' })))))
    ];
  }

  /* ---------- Menú y cabecera ---------- */
  /* Cada apartado: [id, nombre, icono, panel, para qué sirve]. */
  const MENU = [
    ['', [
      ['inicio', 'Inicio', 'casa', panelInicio]
    ]],
    ['Ministerio', [
      ['progreso', 'Mis horas', 'barras', panelProgreso,
        'Anota y revisa tus horas, y mira cómo vas frente a tu meta del mes y del año.'],
      ['cronometro', 'Cronómetro', 'cronometro', panelCronometro,
        'Mide tu tiempo mientras predicas y anótalo con un toque.'],
      ['visitas', 'Revisitas y cursos', 'personas', panelVisitas,
        'Guarda a quién volver a visitar, cuándo y de qué hablar.'],
      ['semana', 'Mi semana', 'calendario', panelSemana,
        'Reparte tus horas entre los días y comprueba si el plan alcanza tu meta.'],
      ['informe', 'Informe', 'informe', panelInforme,
        'Prepara tu informe del mes para copiarlo o compartirlo.']
    ]],
    ['Personal', [
      ['rutina', 'Rutina espiritual', 'libro', panelRutina,
        'Marca cada día tu oración, lectura y estudio, y sigue tu constancia.'],
      ['ajustes', 'Ajustes', 'ajustes', panelAjustes,
        'Pon tu nombre y tus metas, y guarda una copia de tus datos.']
    ]]
  ];
  const PESTANAS = MENU.flatMap(([, items]) => items);

  /* Al entrar en las herramientas siempre se empieza por el inicio. */
  let activa = 'inicio';

  const menu = $('pestanas');
  const vista = $('paneles');

  MENU.forEach(([grupo, items]) => {
    if (grupo) menu.append(el('span', { class: 'menu-grupo', role: 'presentation' }, grupo));
    items.forEach(([id, texto, ico]) => menu.append(
      el('button', { type: 'button', role: 'tab', id: `tab-${id}`, 'aria-controls': 'paneles', onclick: () => abrir(id) },
        U.icono(ico), el('span', {}, texto), id === 'cronometro' ? el('i', { class: 'activo', id: 'crono-punto', hidden: true, title: 'Cronómetro en curso' }) : null)));
  });
  menu.addEventListener('keydown', e => {
    const paso = ['ArrowRight', 'ArrowDown'].includes(e.key) ? 1 : ['ArrowLeft', 'ArrowUp'].includes(e.key) ? -1 : 0;
    if (!paso) return;
    e.preventDefault();
    const i = PESTANAS.findIndex(p => p[0] === activa);
    const [id] = PESTANAS[(i + paso + PESTANAS.length) % PESTANAS.length];
    abrir(id);
    $(`tab-${id}`).focus({ preventScroll: true });
  });

  function pintarEstadoCrono(c = D.leerCrono()) {
    $('crono-punto').hidden = !c.inicio;
    const rotulo = $('rapida-crono');
    if (rotulo) rotulo.querySelector('span').textContent = c.inicio ? D.comoReloj(D.transcurrido(c)) : 'Cronómetro';
  }

  function pintarCabecera() {
    const { nombre } = D.ajustes();
    const ahora = new Date();
    const saludo = ahora.getHours() < 12 ? 'Buenos días' : ahora.getHours() < 19 ? 'Buenas tardes' : 'Buenas noches';
    $('app-fecha').textContent = D.mayuscula(ahora.toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
    $('app-saludo').textContent = nombre ? `${saludo}, ${nombre}` : saludo;
  }

  $('app-rapidas').append(
    U.boton('Cronómetro', () => abrir('cronometro'), { ico: 'cronometro', id: 'rapida-crono' }),
    U.boton('Anotar tiempo', anotarTiempo, { tipo: 'destacado', ico: 'mas' }));

  function abrir(id) {
    const cambia = id !== activa;
    activa = id;
    pintar();
    if (!cambia) return;
    vista.classList.remove('entrar');
    /* La primera vez que se abre un apartado, se explica cómo se usa. */
    if (window.Guia && window.Guia.primeraVez(id)) return;
    void vista.offsetWidth; // reinicia la animación
    vista.classList.add('entrar');
    /* Si se estaba más abajo, volver al inicio de la herramienta. */
    if (vista.getBoundingClientRect().top < 0) vista.scrollIntoView({ block: 'start' });
  }

  function pintar() {
    menu.querySelectorAll('button').forEach(b => {
      const elegida = b.id === `tab-${activa}`;
      b.setAttribute('aria-selected', String(elegida));
      b.tabIndex = elegida ? 0 : -1;
    });
    vista.setAttribute('aria-labelledby', `tab-${activa}`);
    const panel = PESTANAS.find(p => p[0] === activa)[3];
    /* Al volver a dibujar, el foco del teclado se queda donde estaba. */
    const enfocado = vista.contains(document.activeElement) ? document.activeElement.id : '';
    vista.dataset.apartado = activa;
    vista.replaceChildren(...panel().filter(Boolean));
    vista.querySelector('.vista-cabeza .fila').prepend(
      U.boton('¿Cómo se usa?', () => window.Guia.tutorial(activa), { tipo: 'ayuda', ico: 'ayuda', id: 'como-se-usa' }));
    if (enfocado && $(enfocado)) $(enfocado).focus({ preventScroll: true });
    pintarCabecera();
    pintarEstadoCrono();
  }

  /* Al volver con «Atrás», mostrar lo más reciente. */
  window.addEventListener('pageshow', e => { if (e.persisted) pintar(); });

  pintar();
})();
