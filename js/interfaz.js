/* Piezas visuales del panel: iconos, tarjetas, anillos, gráfica y ventanas. */
(function () {
  'use strict';

  const { el } = window.Comun;
  const { decimal, horas, deIso, iso, nombreMes, mayuscula } = window.Datos;

  /* Iconos de línea dibujados en una rejilla de 24 × 24. */
  const ICONOS = {
    ayuda: '<circle cx="12" cy="12" r="9"/><path d="M9.300 9.300a2.700 2.700 0 1 1 3.900 2.400c-.8.4-1.200 1-1.200 1.900M12 17v.1"/>',
    casa: '<path d="M3 11 12 3.500 21 11M5.500 9.500v11h13v-11M10 20.500v-6h4v6"/>',
    barras: '<path d="M4 20v-9M10 20V4M16 20v-6M22 20H2"/>',
    cronometro: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 13.5V10M9.5 2.5h5M18.5 6.5l1.5-1.5"/>',
    personas: '<circle cx="9" cy="8" r="3.5"/><path d="M2.500 20v-1a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v1M15.500 4.800a3.500 3.500 0 0 1 0 6.500M18 14.300a5 5 0 0 1 3.500 4.700v1"/>',
    calendario: '<rect x="3" y="4.500" width="18" height="16.500" rx="2.500"/><path d="M8 2.500v4M16 2.500v4M3 10h18"/>',
    libro: '<path d="M2.500 4.500H8a4 4 0 0 1 4 4V20a3 3 0 0 0-3-3H2.500zM21.500 4.500H16a4 4 0 0 0-4 4V20a3 3 0 0 1 3-3h6.500z"/>',
    informe: '<path d="M14 2.500H6.500a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8zM14 2.500V8h5.500M8.500 13h7M8.500 17h5"/>',
    ajustes: '<path d="M4 21v-6M4 11V3M12 21v-9M12 8V3M20 21v-4M20 13V3M1.500 15h5M9.500 8h5M17.500 17h5"/>',
    mas: '<path d="M12 5v14M5 12h14"/>',
    menos: '<path d="M5 12h14"/>',
    play: '<path d="M7 4.500v15l12-7.500z"/>',
    pausa: '<path d="M8.500 5v14M15.500 5v14"/>',
    check: '<path d="M20 6.500 9.500 17 4 11.500"/>',
    basura: '<path d="M3.500 6.500h17M9 6V3.500h6V6M18.500 6.500l-1 14h-11l-1-14M10 11v5.500M14 11v5.500"/>',
    lapiz: '<path d="M16.500 3.500a2.100 2.100 0 0 1 3 3L8 18l-4.500 1.500L5 15zM14.500 5.500l3 3"/>',
    copiar: '<rect x="9" y="9" width="11.500" height="11.500" rx="2"/><path d="M5.500 15H5a1.500 1.500 0 0 1-1.500-1.500V5A1.500 1.500 0 0 1 5 3.500h8.500A1.500 1.500 0 0 1 15 5v.500"/>',
    compartir: '<circle cx="18" cy="5" r="2.800"/><circle cx="6" cy="12" r="2.800"/><circle cx="18" cy="19" r="2.800"/><path d="m8.500 13.400 7 4.200M15.500 6.400l-7 4.200"/>',
    bajar: '<path d="M12 3v12M7 10.500l5 5 5-5M4 20.500h16"/>',
    subir: '<path d="M12 16V4M7 8.500l5-5 5 5M4 20.500h16"/>',
    externo: '<path d="M14 3.500h6.500V10M20 4l-9 9M18 13.500v5a2 2 0 0 1-2 2H5.500a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5"/>',
    candado: '<rect x="4.500" y="10.500" width="15" height="10.500" rx="2"/><path d="M8 10.500V7a4 4 0 0 1 8 0v3.500"/>',
    llama: '<path d="M12 2.500c.8 4 6.500 6.500 6.500 12a6.500 6.500 0 0 1-13 0c0-2.200 1-4 2.300-5.300.2 1.800 1.100 2.800 2.200 2.800-.3-3.700.500-6.700 2-9.500z"/>',
    tendencia: '<path d="m2.500 17 6.500-6.500 4.500 4.500 8-8.500M15.500 6.500h6v6"/>',
    meta: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.500"/><circle cx="12" cy="12" r=".8"/>',
    lugar: '<path d="M19.500 10c0 5.500-7.500 11.500-7.500 11.500S4.500 15.500 4.500 10a7.500 7.500 0 0 1 15 0z"/><circle cx="12" cy="10" r="2.500"/>',
    buscar: '<circle cx="11" cy="11" r="7"/><path d="m20.500 20.500-4.500-4.500"/>',
    izquierda: '<path d="m15 5-7 7 7 7"/>',
    derecha: '<path d="m9 5 7 7-7 7"/>',
    cerrar: '<path d="M6 6l12 12M18 6 6 18"/>',
    alerta: '<path d="M12 3.500 22 20.500H2zM12 10v4.500M12 17.500v.1"/>'
  };

  function dibujo(marcado) {
    const molde = document.createElement('template');
    molde.innerHTML = marcado;
    return molde.content.firstElementChild;
  }

  const icono = (nombre, clase = '') => dibujo(
    `<svg class="ico ${clase}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONOS[nombre] || ''}</svg>`);

  /* ---------- Controles ---------- */
  function boton(texto, alPulsar, { tipo = '', ico, id, enviar } = {}) {
    return el('button', { type: enviar ? 'submit' : 'button', class: `btn ${tipo}`, id, onclick: alPulsar },
      ico ? icono(ico) : null, el('span', {}, texto));
  }
  const botonIcono = (ico, etiqueta, alPulsar, { tipo = '', id, inactivo } = {}) =>
    el('button', { type: 'button', class: `icono-btn ${tipo}`, 'aria-label': etiqueta, title: etiqueta, id, disabled: inactivo, onclick: alPulsar }, icono(ico));
  const enlace = (texto, href, { tipo = '', ico } = {}) =>
    el('a', { class: `btn ${tipo}`, href, target: '_blank', rel: 'noopener' }, ico ? icono(ico) : null, el('span', {}, texto));

  const campo = (rotulo, control, clase) => el('label', { class: clase }, el('span', {}, rotulo), control);
  const entrada = (nombre, tipo, extra) => el('input', { name: nombre, type: tipo, ...extra });
  const formulario = (alEnviar, ...hijos) =>
    el('form', { onsubmit: e => { e.preventDefault(); alEnviar(new FormData(e.target), e.target); } }, ...hijos);

  /* Número con botones − y +. */
  function contador({ id, valor, min = 0, max = 99, paso = 1, etiqueta, alCambiar }) {
    const caja = el('input', { type: 'number', id, min, max, step: paso, value: valor, inputmode: 'decimal', 'aria-label': etiqueta });
    const fijar = n => {
      const limpio = Math.min(max, Math.max(min, Number.isFinite(n) ? n : min));
      caja.value = limpio;
      alCambiar(limpio);
    };
    caja.addEventListener('input', () => { if (caja.value !== '') alCambiar(Math.min(max, Math.max(min, parseFloat(caja.value) || 0))); });
    caja.addEventListener('change', () => fijar(parseFloat(caja.value)));
    return el('div', { class: 'contador' },
      botonIcono('menos', `Restar: ${etiqueta}`, () => fijar((parseFloat(caja.value) || 0) - paso)),
      caja,
      botonIcono('mas', `Sumar: ${etiqueta}`, () => fijar((parseFloat(caja.value) || 0) + paso)));
  }

  /* Selector de mes con flechas. Los meses van como "AAAA-MM". */
  function selectorMes({ mes, min, max, alCambiar }) {
    const mover = n => { const f = deIso(`${mes}-01`); return iso(new Date(f.getFullYear(), f.getMonth() + n, 1)).slice(0, 7); };
    return el('div', { class: 'selector-mes' },
      botonIcono('izquierda', 'Mes anterior', () => alCambiar(mover(-1)), { id: 'mes-antes', inactivo: Boolean(min) && mes <= min }),
      el('strong', { 'aria-live': 'polite' }, mayuscula(nombreMes(deIso(`${mes}-01`)))),
      botonIcono('derecha', 'Mes siguiente', () => alCambiar(mover(1)), { id: 'mes-despues', inactivo: Boolean(max) && mes >= max }));
  }

  /* ---------- Bloques ---------- */
  function tarjeta({ titulo, subtitulo, accion, clase = '' } = {}, ...hijos) {
    return el('section', { class: `tarjeta ${clase}` },
      titulo || accion ? el('header', { class: 'tarjeta-cabeza' },
        el('div', {}, titulo ? el('h4', {}, titulo) : null, subtitulo ? el('p', {}, subtitulo) : null),
        accion || null) : null,
      ...hijos);
  }
  const cabecera = (titulo, descripcion, ...acciones) => el('header', { class: 'vista-cabeza' },
    el('div', {}, el('h3', {}, titulo), el('p', {}, descripcion)),
    el('div', { class: 'fila' }, ...acciones));

  const medidor = (fraccion, { marca, tono = '' } = {}) => el('div', { class: `medidor ${tono}`, 'aria-hidden': 'true' },
    el('span', { style: `width:${Math.min(100, Math.max(0, fraccion * 100))}%` }),
    marca === undefined ? null : el('i', { style: `left:${Math.min(100, marca * 100)}%` }));

  const indicador = ({ rotulo, valor, detalle, ico, tono = '' }) => el('div', { class: `indicador ${tono}` },
    el('span', { class: 'indicador-ico' }, icono(ico)),
    el('div', {}, el('small', {}, rotulo), el('strong', {}, valor), detalle ? el('span', {}, detalle) : null));

  /* Anillo de avance; "marca" señala dónde se debería ir hoy. */
  function anillo({ fraccion, marca, valor, detalle, id, tono = '' }) {
    const r = 52, vuelta = 2 * Math.PI * r;
    const parte = Math.min(1, Math.max(0, fraccion));
    let tic = '';
    if (marca !== undefined) {
      const a = marca * 2 * Math.PI - Math.PI / 2;
      tic = `<line class="anillo-marca" x1="${60 + Math.cos(a) * 43}" y1="${60 + Math.sin(a) * 43}" x2="${60 + Math.cos(a) * 60}" y2="${60 + Math.sin(a) * 60}"/>`;
    }
    return el('div', { class: `anillo ${tono}` },
      dibujo(`<svg viewBox="-2 -2 124 124" aria-hidden="true"><circle class="anillo-fondo" cx="60" cy="60" r="${r}"/><circle class="anillo-avance" cx="60" cy="60" r="${r}" stroke-dasharray="${parte * vuelta} ${vuelta}" style="opacity:${parte ? 1 : 0}" transform="rotate(-90 60 60)"/>${tic}</svg>`),
      el('div', { class: 'anillo-centro' }, el('strong', { id }, valor), detalle ? el('span', {}, detalle) : null));
  }

  const chip = (texto, tono = '', ico) => el('span', { class: `chip ${tono}` }, ico ? icono(ico) : null, texto);
  const vacio = (ico, titulo, texto, accion) => el('div', { class: 'vacio' },
    el('span', {}, icono(ico)), el('strong', {}, titulo), el('p', {}, texto), accion || null);
  const nota = (ico, texto) => el('p', { class: 'nota-info' }, icono(ico), el('span', {}, texto));

  /* ---------- Gráfica de horas por mes (una sola serie + línea de meta) ---------- */
  function graficaMeses({ meses, meta, alElegir }) {
    const metaH = meta / 60;
    const mayor = Math.max(metaH * 1.15, ...meses.map(m => m.min / 60), 4);
    const paso = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500].find(p => mayor / p <= 4.2) || 1000;
    const tope = Math.ceil(mayor / paso) * paso;
    const alto = v => `${(v / tope) * 100}%`;
    const globo = el('div', { class: 'globo', hidden: true });
    const lienzo = el('div', { class: 'g-lienzo' });

    function mostrar(m, columna) {
      const dif = m.min - meta;
      globo.replaceChildren(...[
        el('strong', {}, horas(m.min)),
        el('span', {}, m.nombre),
        meta && m.min ? el('span', {}, dif >= 0 ? `Meta alcanzada (+${horas(dif)})` : `A ${horas(-dif)} de la meta`) : null
      ].filter(Boolean));
      globo.hidden = false;
      const centro = columna.offsetLeft + columna.offsetWidth / 2;
      const mitad = globo.offsetWidth / 2;
      globo.style.left = `${Math.min(lienzo.offsetWidth - mitad, Math.max(mitad, centro))}px`;
      globo.style.bottom = `calc(${alto(Math.min(m.min / 60, tope * 0.62))} + 14px)`;
    }

    for (let v = 0; v <= tope; v += paso) {
      lienzo.append(el('div', { class: 'g-guia', style: `bottom:${alto(v)}` }, el('span', {}, decimal(v))));
    }
    if (metaH) lienzo.append(el('div', { class: 'g-meta', style: `bottom:${alto(metaH)}` }, el('span', {}, `Meta ${decimal(metaH)} h`)));

    const columnas = el('div', { class: 'g-columnas' }, meses.map(m => {
      const cumplida = meta && m.min >= meta;
      const columna = el('button', {
        type: 'button', class: `g-columna ${m.elegido ? 'elegida' : ''}`, id: `mes-${m.clave}`,
        'aria-label': `${m.nombre}: ${horas(m.min)}${cumplida ? ', meta alcanzada' : ''}`, 'aria-pressed': String(m.elegido),
        onclick: () => alElegir(m.clave),
        onpointerenter: e => mostrar(m, e.currentTarget), onfocus: e => mostrar(m, e.currentTarget),
        onpointerleave: () => { globo.hidden = true; }, onblur: () => { globo.hidden = true; }
      }, m.min ? el('span', { class: 'g-barra', style: `height:${alto(m.min / 60)}` },
        cumplida || m.elegido ? el('b', {}, cumplida ? icono('check') : null, m.elegido ? decimal(Math.floor(m.min / 6) / 10) : null) : null) : null);
      return columna;
    }));
    lienzo.append(columnas, globo);

    return el('div', { class: 'grafica' }, lienzo,
      el('div', { class: 'g-meses', 'aria-hidden': 'true' }, meses.map(m => el('span', { class: m.elegido ? 'elegido' : '' }, m.corto))));
  }

  /* ---------- Ventanas ---------- */
  let cuenta = 0;
  function ventana(titulo, ...contenido) {
    const idTitulo = `ventana-${++cuenta}`;
    const dialogo = el('dialog', { class: 'modal', 'aria-labelledby': idTitulo });
    dialogo.append(el('div', { class: 'modal-caja' },
      el('header', {}, el('h3', { id: idTitulo }, titulo), botonIcono('cerrar', 'Cerrar', () => dialogo.close())),
      ...contenido));
    dialogo.addEventListener('close', () => {
      const aviso = document.getElementById('aviso');
      if (aviso && dialogo.contains(aviso)) document.body.append(aviso);
      dialogo.remove();
    });
    document.getElementById('herramientas').append(dialogo);
    dialogo.showModal();
    return dialogo;
  }

  function confirmar({ titulo, texto, accion = 'Eliminar', peligro = true }) {
    return new Promise(resolver => {
      const pie = el('div', { class: 'modal-pie' });
      const dialogo = ventana(titulo, el('p', { class: 'modal-texto' }, texto), pie);
      const cancelar = boton('Cancelar', () => dialogo.close());
      pie.append(cancelar, boton(accion, () => { resolver(true); dialogo.close(); }, { tipo: peligro ? 'peligro-lleno' : 'principal' }));
      cancelar.focus();
      /* Cerrar de cualquier otra forma equivale a cancelar. */
      dialogo.addEventListener('close', () => resolver(false));
    });
  }

  window.UI = {
    icono, boton, botonIcono, enlace, campo, entrada, formulario, contador, selectorMes, tarjeta, cabecera,
    medidor, indicador, anillo, chip, vacio, nota, graficaMeses, ventana, confirmar
  };
})();
