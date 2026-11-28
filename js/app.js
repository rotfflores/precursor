/* Botones de sentimientos, elección de citas y la notita que se abre. */
(function () {
  'use strict';

  const { Almacen, el, enlaceBiblia } = window.Comun;
  const SENTIMIENTOS = window.SENTIMIENTOS;
  const TEXTOS = window.TEXTOS;

  const $ = id => document.getElementById(id);
  const botones = $('botones');
  const dialogo = $('nota');
  const papel = $('papel');
  const estado = $('estado');
  const escenario = $('escenario');
  const calma = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let ocupado = false;
  let anterior = null; // la última cita que salió

  const frascoListo = window.Frasco.crear($('lienzo'), { alTocar: () => pedir(alAzar(SENTIMIENTOS)) });
  frascoListo.then(() => escenario.classList.add('listo'));

  function alAzar(lista) {
    return lista[Math.floor(Math.random() * lista.length)];
  }

  /* Bolsa por sentimiento: no repite una cita hasta haber sacado todas. */
  function siguienteTexto(sentimiento) {
    const bolsas = Almacen.leer('bolsas', {});
    let bolsa = (bolsas[sentimiento.id] || []).filter(c => sentimiento.textos.includes(c));
    if (!bolsa.length) bolsa = [...sentimiento.textos];
    let opciones = bolsa.filter(c => c !== anterior);
    if (!opciones.length) opciones = bolsa;
    const clave = alAzar(opciones);
    bolsas[sentimiento.id] = bolsa.filter(c => c !== clave);
    Almacen.guardar('bolsas', bolsas);
    anterior = clave;
    return clave;
  }

  /* La notita: la cita, el resumen y el enlace al texto bíblico. */
  function pintarNota(sentimiento, clave) {
    const [cita, codigo, resumen] = TEXTOS[clave];
    dialogo.style.setProperty('--tono', sentimiento.color);
    $('nota-sello').textContent = sentimiento.emoji;
    /* El número del libro y los versículos no se separan al cambiar de renglón. */
    $('nota-cita').textContent = cita.replace(/^(\d) /, '$1 ').replace(/, /g, ', ');
    $('nota-resumen').textContent = resumen;
    $('nota-enlace').href = enlaceBiblia(codigo);
  }

  /* ---------- Efectos ---------- */
  function lanzarDestellos(color) {
    const caja = $('destellos');
    caja.replaceChildren();
    if (calma) return;
    for (let i = 0; i < 34; i++) {
      const lado = 6 + Math.random() * 14;
      caja.append(el('i', {
        style: `left:${Math.random() * 100}%;width:${lado}px;height:${lado}px;--color:${i % 3 ? '#ffdf94' : color};` +
          `--alto:-${35 + Math.random() * 75}vh;--dura:${2 + Math.random() * 2}s;--espera:${Math.random() * 0.8}s`
      }));
    }
  }

  function desenrollar(color) {
    const hoja = $('hoja-nota');
    papel.classList.remove('abrir');
    hoja.scrollTop = 0;
    papel.style.setProperty('--mitad', `${hoja.offsetHeight / 2}px`);
    void papel.offsetWidth; // reinicia la animación
    papel.classList.add('abrir');
    lanzarDestellos(color);
  }

  /* ---------- Abrir y cerrar ---------- */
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

    const clave = siguienteTexto(sentimiento);
    const frasco = await frascoListo;
    /* Si la pestaña está oculta la animación se pausa; la notita se abre de todos modos. */
    await Promise.race([frasco.sacar(sentimiento.color), new Promise(r => setTimeout(r, 6000))]);

    pintarNota(sentimiento, clave);
    dialogo.showModal();
    desenrollar(sentimiento.color);
    estado.textContent = `Notita abierta: ${TEXTOS[clave][0]}`;
  }

  function marcar(id) {
    botones.querySelectorAll('button').forEach(b => b.classList.toggle('elegido', b.dataset.id === id));
  }

  dialogo.addEventListener('close', async () => {
    papel.classList.remove('abrir');
    $('destellos').replaceChildren();
    marcar(null);
    estado.textContent = '';
    const frasco = await frascoListo;
    await Promise.race([frasco.cerrar(), new Promise(r => setTimeout(r, 2500))]);
    ocupado = false;
    botones.removeAttribute('aria-busy');
  });

  /* Se cierra con la ×, tocando fuera de la notita o con la tecla Esc. */
  dialogo.addEventListener('click', e => {
    if (e.target === dialogo || e.target.closest('[data-accion="cerrar"]')) dialogo.close();
  });

  SENTIMIENTOS.forEach(s => {
    botones.append(el('button', {
      type: 'button', class: 'sentimiento', 'data-id': s.id, style: `--tono:${s.color}`,
      onclick: () => pedir(s)
    }, el('span', { class: 'cara', 'aria-hidden': 'true' }, s.emoji), el('span', {}, s.boton)));
  });
  $('sorpresa').addEventListener('click', () => pedir(alAzar(SENTIMIENTOS)));
})();
