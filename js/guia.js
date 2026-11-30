/* Bienvenida (una sola vez) y un tutorial la primera vez que se ve cada parte. */
(function () {
  'use strict';

  const { Almacen, el, DESTINATARIO } = window.Comun;
  const pagina = document.body.classList.contains('pagina-herramientas') ? 'herramientas' : 'frasco';
  const parte = nombre => `[data-guia="${nombre}"]`;

  /* Un tutorial para el frasco y otro para cada apartado del menú de herramientas.
     Frases cortas y sencillas. Cada paso señala una parte de la página ("en"). */
  const TUTORIALES = {
    frasco: [
      { en: '#botones', titulo: '¿Cómo te sientes?', texto: 'Toca el botón que mejor describa tu ánimo. El frasco se abrirá y sacará una notita para ti.' },
      { en: '#escenario', titulo: 'Tu frasco', texto: 'Puedes girarlo con el dedo. Si lo tocas, saca una notita.' },
      { en: '#sorpresa', titulo: 'Sorpréndeme', texto: '¿No sabes cuál elegir? Toca este botón.' },
      { titulo: 'La notita', texto: 'Para leer el texto, toca «Leer el texto bíblico». Para cerrar la notita, toca la ×.' },
      { en: '.barra nav a[href="herramientas.html"]', titulo: 'Tus herramientas', texto: 'Toca «Herramientas» para anotar tus horas y mucho más.' }
    ],
    inicio: [
      { en: '#pestanas', titulo: 'El menú', texto: 'Toca un dibujo para abrirlo. El de color azul es el que estás viendo.' },
      { en: '#llevas', titulo: 'Tus horas', texto: 'Aquí ves las horas que llevas este mes y este año.' },
      { en: '#app-rapidas .btn.destacado', titulo: 'Anotar tiempo', texto: 'Después de predicar, toca este botón, escribe tus horas y toca «Guardar».' },
      { en: parte('apartados'), titulo: '¿Para qué sirve cada uno?', texto: 'Aquí se explica cada apartado. Toca cualquiera para abrirlo.' },
      { en: '#como-se-usa', titulo: '¿Necesitas ayuda?', texto: 'Cada apartado tiene el botón «¿Cómo se usa?». Tócalo cuando tengas dudas.' }
    ],
    progreso: [
      { en: parte('avance'), titulo: 'Tu año', texto: 'El círculo muestra cuánto llevas de tu meta del año, y cuántas horas te faltan.' },
      { en: parte('mes'), titulo: 'Este mes', texto: 'Aquí ves tus horas de este mes y cuántas te faltan.' },
      { en: '#app-rapidas .btn.destacado', titulo: 'Añadir horas', texto: 'Toca «Anotar tiempo», escribe las horas y los minutos, y toca «Guardar».' },
      { en: parte('grafica'), titulo: 'Mes por mes', texto: 'Cada columna es un mes. Toca una para ver lo que anotaste.' },
      { en: parte('registros'), titulo: '¿Te equivocaste?', texto: 'Aquí está lo que anotaste. Con el bote de basura borras una línea.' },
      { en: parte('previas'), titulo: 'Horas anteriores', texto: 'Son las que ya llevabas antes de usar la página. Si cambias el número, toca «Guardar».' }
    ],
    cronometro: [
      { en: '#crono-principal', titulo: '1. Empieza', texto: 'Cuando comiences a predicar, toca este botón. El reloj empezará a contar.' },
      { en: '.anillo.reloj', titulo: 'El reloj', texto: 'Aquí ves el tiempo. Aunque cierres la página, sigue contando.' },
      { en: parte('controles'), titulo: '2. Pausa o guarda', texto: 'Si descansas, toca «Pausar». Al terminar, toca «Anotar tiempo».' },
      { en: parte('hoy'), titulo: '3. Revisa', texto: 'Aquí aparece lo que anotaste hoy.' }
    ],
    visitas: [
      { en: '#agregar-visita', titulo: 'Agregar una persona', texto: 'Toca «Agregar». Escribe su nombre, de qué hablaron y cuándo volverás. Luego toca «Guardar».' },
      { en: parte('cifras'), titulo: 'De un vistazo', texto: 'Cuántas revisitas y cursos tienes, cuáles tocan hoy y cuáles están atrasadas.' },
      { en: parte('buscar'), titulo: 'Buscar', texto: 'Escribe un nombre para encontrarlo, o toca «Revisitas» o «Cursos».' },
      { en: parte('lista'), titulo: 'Tu lista', texto: 'Después de visitar, toca «Visitada hoy». El lápiz sirve para cambiar y el bote de basura para borrar.' }
    ],
    semana: [
      { en: parte('dias'), titulo: 'Tus días', texto: 'Con los botones + y − pon cuántas horas piensas predicar cada día. Se guarda solo.' },
      { en: parte('plan'), titulo: '¿Te alcanza?', texto: 'Aquí dice si con ese plan alcanzas tu meta, o cuántas horas faltan.' }
    ],
    informe: [
      { en: parte('datos'), titulo: '1. Elige el mes', texto: 'Con las flechas elige el mes. Pon tus cursos bíblicos y, si quieres, un comentario.' },
      { en: '.hoja', titulo: '2. Revisa', texto: 'Así queda tu informe. Las horas salen de lo que anotaste.' },
      { en: parte('enviar'), titulo: '3. Envíalo', texto: 'Toca «Copiar informe». Luego abre tus mensajes, deja el dedo apretado y toca «Pegar».' }
    ],
    rutina: [
      { en: parte('habitos'), titulo: 'Marca lo que hiciste', texto: 'Cuando termines una actividad, toca su círculo.' },
      { en: parte('nuevo'), titulo: 'Agregar otra', texto: 'Escribe una actividad y toca «Agregar».' },
      { en: parte('racha'), titulo: 'Hoy', texto: 'Aquí ves cuántas llevas hoy y cuántos días seguidos.' },
      { en: parte('dias7'), titulo: 'Tu semana', texto: 'Un círculo verde quiere decir que ese día completaste todo.' }
    ],
    ajustes: [
      { en: parte('perfil'), titulo: 'Tu nombre y metas', texto: 'Escribe tu nombre y tus metas de horas. Después toca «Guardar cambios».' },
      { en: '.interruptor', titulo: 'Horas de crédito', texto: 'Enciéndelo solo si quieres que cuenten en tus metas.' },
      { en: parte('respaldo'), titulo: 'Guarda una copia', texto: '«Descargar» guarda una copia de tus datos. «Restaurar» los recupera.' },
      { en: '.zona-peligro', titulo: '¡Cuidado!', texto: '«Borrar» elimina todos tus datos y ya no se pueden recuperar.' }
    ]
  };

  /* Abre una ventana y avisa una sola vez cuando se cierra (botón o tecla Esc). */
  function abrirVentana(clase, idTitulo, alCerrar, ...hijos) {
    const dialogo = el('dialog', { class: clase, 'aria-labelledby': idTitulo }, ...hijos);
    let cerrada = false;
    const cerrar = () => {
      if (cerrada) return;
      cerrada = true;
      if (dialogo.open) dialogo.close();
      const aviso = document.getElementById('aviso');
      if (aviso && dialogo.contains(aviso)) document.body.append(aviso);
      dialogo.remove();
      alCerrar();
    };
    dialogo.addEventListener('close', cerrar);
    document.body.append(dialogo);
    dialogo.showModal();
    return cerrar;
  }

  /* ---------- Bienvenida ---------- */
  function bienvenida(alTerminar) {
    Almacen.guardar('bienvenida', true);
    const rincon = (emoji, nombre, texto) => el('li', {},
      el('span', { 'aria-hidden': 'true' }, emoji),
      el('div', {}, el('b', {}, nombre), el('small', {}, texto)));
    let cerrar = null;
    const comenzar = el('button', { type: 'button', class: 'btn principal', autofocus: true, onclick: () => cerrar() }, 'Comenzar');
    cerrar = abrirVentana('bienvenida', 'bienvenida-nombre bienvenida-titulo', alTerminar,
      el('div', { class: 'bienvenida-caja' },
        el('span', { class: 'bienvenida-frasco', 'aria-hidden': 'true' }, '🫙'),
        el('p', { class: 'bienvenida-nombre', id: 'bienvenida-nombre' }, `¡Hola, ${DESTINATARIO}!`),
        el('p', { class: 'bienvenida-sobre' }, 'Te damos la bienvenida a'),
        el('h2', { id: 'bienvenida-titulo' }, 'No hay ', el('span', {}, 'vida mejor')),
        el('p', { class: 'bienvenida-texto' }, 'Este regalo es para ti.'),
        el('ul', {},
          rincon('💌', 'El frasco', 'Notitas según cómo te sientes'),
          rincon('🗓️', 'Herramientas', 'Horas, revisitas, informe y más')),
        comenzar));
  }

  /* ---------- Tutorial ---------- */
  /* Devuelve true si el tutorial quedó abierto. */
  function tutorial(clave) {
    if (document.querySelector('dialog[open]')) return false;
    /* Se omiten los pasos cuya parte no está en pantalla. */
    const pasos = (TUTORIALES[clave] || []).filter(p => !p.en || document.querySelector(p.en));
    if (!pasos.length) return false;
    let actual = 0;
    let abierto = true;
    let cerrar = null;

    const foco = el('div', { class: 'guia-foco', 'aria-hidden': 'true' });
    const cuenta = el('p', { class: 'guia-cuenta' });
    const titulo = el('h2', { id: 'guia-titulo' });
    const texto = el('p', { class: 'guia-texto' });
    const saltar = el('button', { type: 'button', class: 'guia-saltar', onclick: () => cerrar() }, 'Salir');
    const atras = el('button', { type: 'button', class: 'btn', onclick: () => ir(actual - 1) }, 'Atrás');
    const sigue = el('button', {
      type: 'button', class: 'btn principal',
      onclick: () => (actual < pasos.length - 1 ? ir(actual + 1) : cerrar())
    });
    const tarjeta = el('div', { class: 'guia-tarjeta' },
      cuenta,
      el('div', { 'aria-live': 'polite' }, titulo, texto),
      el('div', { class: 'guia-botones' }, saltar, atras, sigue));

    /* Resalta la parte del paso y pone la tarjeta donde no la tape. */
    function colocar(desplazar) {
      const ancho = document.documentElement.clientWidth;
      const alto = window.innerHeight;
      const margen = 12;
      const aire = 6;
      const w = tarjeta.offsetWidth;
      const h = tarjeta.offsetHeight;
      const entre = (v, min, max) => Math.max(min, Math.min(max, v));
      const poner = (nodo, medidas) => Object.entries(medidas).forEach(([k, v]) => { nodo.style[k] = `${Math.round(v)}px`; });
      const destino = pasos[actual].en && document.querySelector(pasos[actual].en);

      foco.classList.toggle('sin-destino', !destino);
      if (!destino) {
        poner(foco, { left: ancho / 2, top: alto / 2, width: 0, height: 0 });
        poner(tarjeta, { left: (ancho - w) / 2, top: Math.max(margen, (alto - h) / 2) });
        return;
      }
      if (desplazar) window.scrollBy({ top: destino.getBoundingClientRect().top - margen - aire, behavior: 'instant' });

      const r = destino.getBoundingClientRect();
      const x1 = Math.max(r.left - aire, 3);
      const x2 = Math.min(r.right + aire, ancho - 3);
      const y1 = Math.max(r.top - aire, 3);
      let y2 = Math.min(r.bottom + aire, alto - 3);
      let x = entre((x1 + x2) / 2 - w / 2, margen, ancho - w - margen);
      let y;
      if (alto - y2 >= h + 2 * margen) y = y2 + margen;
      else if (y1 >= h + 2 * margen) y = y1 - h - margen;
      else if (ancho - x2 >= w + 2 * margen) { x = x2 + margen; y = entre(y1, margen, alto - h - margen); }
      else if (x1 >= w + 2 * margen) { x = x1 - w - margen; y = entre(y1, margen, alto - h - margen); }
      else {
        /* Parte muy grande para la pantalla: se resalta lo que cabe sobre la tarjeta. */
        y = alto - h - margen;
        y2 = Math.min(y2, y - margen);
      }
      poner(foco, { left: x1, top: y1, width: Math.max(0, x2 - x1), height: Math.max(0, y2 - y1) });
      poner(tarjeta, { left: x, top: y });
    }

    function ir(n) {
      actual = n;
      cuenta.textContent = `Paso ${n + 1} de ${pasos.length}`;
      titulo.textContent = pasos[n].titulo;
      texto.textContent = pasos[n].texto;
      atras.hidden = n === 0;
      saltar.hidden = n === pasos.length - 1;
      sigue.textContent = n === pasos.length - 1 ? 'Entendido' : 'Siguiente';
      colocar(true);
      sigue.focus({ preventScroll: true });
    }

    const alDesplazar = () => colocar(false);
    const alCambiarTamano = () => colocar(true);

    cerrar = abrirVentana('guia', 'guia-titulo', () => {
      abierto = false;
      window.removeEventListener('scroll', alDesplazar);
      window.removeEventListener('resize', alCambiarTamano);
      Almacen.guardar('tutoriales', { ...Almacen.leer('tutoriales', {}), [clave]: true });
      /* Se regresa de inmediato al principio de lo que se estaba explicando: un desplazamiento
         suave podría seguir en marcha al abrir otro tutorial y descolocarlo. */
      const vista = document.getElementById('paneles');
      if (vista && clave !== 'inicio') vista.scrollIntoView({ behavior: 'instant', block: 'start' });
      else window.scrollTo({ top: 0, behavior: 'instant' });
    }, foco, tarjeta);

    window.addEventListener('scroll', alDesplazar, { passive: true });
    window.addEventListener('resize', alCambiarTamano);
    ir(0);
    /* Las tipografías pueden llegar después y mover la página. */
    if (document.fonts) document.fonts.ready.then(() => { if (abierto) colocar(true); });
    return true;
  }

  const claveActual = () => (pagina === 'frasco' ? 'frasco' : document.getElementById('paneles').dataset.apartado);
  const primeraVez = clave => (Almacen.leer('tutoriales', {})[clave] ? false : tutorial(clave));
  /* En las herramientas, antes del tutorial se preguntan las horas que ya se llevan. */
  const alEntrar = () => {
    const explicar = () => primeraVez(claveActual());
    if (window.preguntarHoras) window.preguntarHoras(explicar);
    else explicar();
  };

  window.Guia = { tutorial, primeraVez };
  document.querySelectorAll('[data-tutorial]').forEach(b => b.addEventListener('click', () => tutorial(claveActual())));
  if (Almacen.leer('bienvenida', false)) alEntrar();
  else bienvenida(alEntrar);
})();
