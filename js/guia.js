/* Bienvenida (una sola vez) y tutorial la primera vez que se entra en cada página. */
(function () {
  'use strict';

  const { Almacen, el, DESTINATARIO } = window.Comun;
  const pagina = document.body.classList.contains('pagina-herramientas') ? 'herramientas' : 'frasco';

  /* Cada paso señala una parte de la página ("en"); sin ella, la tarjeta sale al centro. */
  const TUTORIALES = {
    frasco: [
      { en: '#botones', titulo: '¿Cómo te sientes?', texto: 'Toca el botón que mejor describa tu ánimo. El frasco se abrirá y sacará una notita para ti.' },
      { en: '#escenario', titulo: 'Tu frasco', texto: 'Arrástralo para girarlo. Si lo tocas, saca una notita al azar.' },
      { en: '#sorpresa', titulo: 'Sorpréndeme', texto: '¿No sabes cuál elegir? Este botón saca una notita de cualquier sentimiento.' },
      { titulo: 'La notita', texto: 'Verás la cita, un resumen y el botón «Leer el texto bíblico». Para cerrarla, toca la × o fuera de ella.' },
      { en: '.barra nav a[href="herramientas.html"]', titulo: 'Tus herramientas', texto: 'Aquí tienes tus horas, tus revisitas, tu informe y más.' }
    ],
    herramientas: [
      { en: '#app-rapidas', titulo: 'Anota tu tiempo', texto: 'Con «Anotar tiempo» registras tus horas. El cronómetro las mide mientras predicas.' },
      { en: '#pestanas', titulo: 'El menú', texto: 'Toca una opción para abrir cada herramienta.' },
      { en: '#llevas', titulo: 'Lo que llevas', texto: 'En «Inicio» ves tus horas del mes y del año, y para qué sirve cada apartado.' },
      { en: '#tab-informe', titulo: 'Informe', texto: 'Revisa los datos del mes y copia o comparte tu informe.' },
      { en: '#tab-ajustes', titulo: 'Ajustes y respaldo', texto: 'Cambia tus metas y descarga una copia. Tus datos se guardan solo en este dispositivo.' }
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
  function tutorial() {
    if (document.querySelector('dialog[open]')) return;
    const pasos = TUTORIALES[pagina];
    let actual = 0;
    let abierto = true;
    let cerrar = null;

    const foco = el('div', { class: 'guia-foco', 'aria-hidden': 'true' });
    const cuenta = el('p', { class: 'guia-cuenta' });
    const titulo = el('h2', { id: 'guia-titulo' });
    const texto = el('p', { class: 'guia-texto' });
    const saltar = el('button', { type: 'button', class: 'guia-saltar', onclick: () => cerrar() }, 'Saltar');
    const atras = el('button', { type: 'button', class: 'btn chico', onclick: () => ir(actual - 1) }, 'Atrás');
    const sigue = el('button', {
      type: 'button', class: 'btn chico principal',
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
      Almacen.guardar('tutoriales', { ...Almacen.leer('tutoriales', {}), [pagina]: true });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, foco, tarjeta);

    window.addEventListener('scroll', alDesplazar, { passive: true });
    window.addEventListener('resize', alCambiarTamano);
    ir(0);
    /* Las tipografías pueden llegar después y mover la página. */
    if (document.fonts) document.fonts.ready.then(() => { if (abierto) colocar(true); });
  }

  const primeraVez = () => { if (!Almacen.leer('tutoriales', {})[pagina]) tutorial(); };
  /* En las herramientas, antes del tutorial se preguntan las horas que ya se llevan. */
  const alEntrar = () => (window.preguntarHoras ? window.preguntarHoras(primeraVez) : primeraVez());

  document.querySelectorAll('[data-tutorial]').forEach(b => b.addEventListener('click', tutorial));
  if (Almacen.leer('bienvenida', false)) alEntrar();
  else bienvenida(alEntrar);
})();
