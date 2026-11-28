/* Botones de sentimientos, elección de textos y la notita que se abre. */
(function () {
  'use strict';

  const { Almacen, el, avisar, copiar, enlaceBiblia, textoPlano } = window.Comun;
  const SENTIMIENTOS = window.SENTIMIENTOS;
  const TEXTOS = window.TEXTOS;

  const $ = id => document.getElementById(id);
  const botones = $('botones');
  const dialogo = $('nota');
  const estado = $('estado');
  const escenario = $('escenario');

  let ocupado = false;
  let actual = null; // { sentimiento, clave, idea }

  const frascoListo = window.Frasco.crear($('lienzo'), { alTocar: () => pedir(alAzar(SENTIMIENTOS)) });
  frascoListo.then(() => escenario.classList.add('listo'));

  function alAzar(lista) {
    return lista[Math.floor(Math.random() * lista.length)];
  }

  /* Bolsa por sentimiento: no repite un texto hasta haber sacado todos. */
  function siguienteTexto(sentimiento) {
    const bolsas = Almacen.leer('bolsas', {});
    let bolsa = (bolsas[sentimiento.id] || []).filter(c => sentimiento.textos.includes(c));
    const anterior = actual ? actual.clave : null;
    if (!bolsa.length) bolsa = [...sentimiento.textos];
    let opciones = bolsa.filter(c => c !== anterior);
    if (!opciones.length) opciones = bolsa;
    const clave = alAzar(opciones);
    bolsas[sentimiento.id] = bolsa.filter(c => c !== clave);
    Almacen.guardar('bolsas', bolsas);
    return clave;
  }

  /* Texto que la propia persona pegó desde su Biblia (solo en su dispositivo). */
  const textoPropio = clave => Almacen.leer('mis-textos', {})[clave] || '';

  function pintarPropio() {
    const propio = textoPropio(actual.clave);
    $('nota-mio').textContent = propio;
    $('nota-mio').hidden = !propio;
    $('nota-campo').value = propio;
    $('nota-pegar').open = false;
    $('nota-pegar-titulo').textContent = propio ? 'Cambiar el texto pegado' : 'Pegar el texto en esta notita';
  }

  function pintarNota() {
    const { sentimiento, clave, idea } = actual;
    const [cita, codigo, resumen] = TEXTOS[clave];
    $('papel').style.setProperty('--tono', sentimiento.color);
    $('nota-titulo').textContent = `${sentimiento.emoji} ${sentimiento.titulo}`;
    $('nota-cita').textContent = cita;
    $('nota-resumen').textContent = resumen;
    $('nota-idea').textContent = idea;
    $('nota-enlace').href = enlaceBiblia(codigo);
    $('nota-compartir').hidden = !navigator.share;
    pintarPropio();
    pintarGuardar();
  }

  function pintarGuardar() {
    const guardada = Almacen.leer('guardadas', []).some(g => g.clave === actual.clave);
    const boton = $('nota-guardar');
    boton.textContent = guardada ? '♥ Guardada' : '♡ Guardar';
    boton.setAttribute('aria-pressed', String(guardada));
  }

  function elegir(sentimiento) {
    actual = { sentimiento, clave: siguienteTexto(sentimiento), idea: alAzar(sentimiento.ideas) };
  }

  async function pedir(sentimiento) {
    if (ocupado || dialogo.open) return;
    ocupado = true;
    botones.setAttribute('aria-busy', 'true');
    marcar(sentimiento.id);
    estado.textContent = 'Abriendo el frasco…';

    const caja = escenario.getBoundingClientRect();
    if (caja.top < 0 || caja.bottom > window.innerHeight) {
      escenario.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    elegir(sentimiento);
    const frasco = await frascoListo;
    /* Si la pestaña está oculta la animación se pausa; la notita se abre de todos modos. */
    await Promise.race([frasco.sacar(sentimiento.color), new Promise(r => setTimeout(r, 6000))]);

    pintarNota();
    dialogo.showModal();
    estado.textContent = `Notita abierta: ${TEXTOS[actual.clave][0]}`;
  }

  function marcar(id) {
    botones.querySelectorAll('button').forEach(b => b.classList.toggle('elegido', b.dataset.id === id));
  }

  dialogo.addEventListener('close', async () => {
    document.body.append($('aviso'));
    marcar(null);
    estado.textContent = '';
    const frasco = await frascoListo;
    await Promise.race([frasco.cerrar(), new Promise(r => setTimeout(r, 2500))]);
    ocupado = false;
    botones.removeAttribute('aria-busy');
  });

  dialogo.addEventListener('click', async e => {
    if (e.target === dialogo) { dialogo.close(); return; }
    const boton = e.target.closest('[data-accion]');
    if (!boton) return;
    const accion = boton.dataset.accion;

    if (accion === 'cerrar') dialogo.close();

    if (accion === 'otra') {
      elegir(actual.sentimiento);
      const papel = $('papel');
      papel.classList.remove('desdoblar');
      void papel.offsetWidth; // reinicia la animación
      pintarNota();
      papel.classList.add('desdoblar');
    }

    if (accion === 'guardar') {
      let guardadas = Almacen.leer('guardadas', []);
      if (guardadas.some(g => g.clave === actual.clave)) {
        guardadas = guardadas.filter(g => g.clave !== actual.clave);
        avisar('Notita quitada de tus guardadas');
      } else {
        guardadas.unshift({ clave: actual.clave, sentimiento: actual.sentimiento.id });
        avisar('Guardada. La verás en «Herramientas»');
      }
      Almacen.guardar('guardadas', guardadas);
      pintarGuardar();
    }

    if (accion === 'fijar') {
      const propios = Almacen.leer('mis-textos', {});
      const valor = $('nota-campo').value.trim();
      if (valor) propios[actual.clave] = valor;
      else delete propios[actual.clave];
      Almacen.guardar('mis-textos', propios);
      pintarPropio();
      avisar(valor ? 'Texto guardado en este dispositivo' : 'Texto quitado');
    }

    if (accion === 'copiar') {
      avisar(await copiar(textoPlano(actual.clave)) ? 'Texto copiado' : 'No se pudo copiar');
    }

    if (accion === 'compartir') {
      try { await navigator.share({ text: textoPlano(actual.clave) }); }
      catch (err) { /* la persona canceló */ }
    }
  });

  SENTIMIENTOS.forEach(s => {
    botones.append(el('button', {
      type: 'button', class: 'sentimiento', 'data-id': s.id, style: `--tono:${s.color}`,
      onclick: () => pedir(s)
    }, el('span', { class: 'cara', 'aria-hidden': 'true' }, s.emoji), el('span', {}, s.boton)));
  });
  $('sorpresa').addEventListener('click', () => pedir(alAzar(SENTIMIENTOS)));
})();
