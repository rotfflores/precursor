/* Utilidades compartidas: almacenamiento local, creación de elementos y avisos. */
(function () {
  'use strict';

  const PREFIJO = 'notitas.';
  const memoria = {};

  const Almacen = {
    leer(clave, porDefecto) {
      try {
        const crudo = localStorage.getItem(PREFIJO + clave);
        if (crudo !== null) return JSON.parse(crudo);
      } catch (e) { /* sin almacenamiento disponible: se usa la memoria */ }
      return clave in memoria ? memoria[clave] : porDefecto;
    },
    guardar(clave, valor) {
      memoria[clave] = valor;
      try {
        localStorage.setItem(PREFIJO + clave, JSON.stringify(valor));
      } catch (e) {
        avisar('No se pudo guardar en este navegador. Tus datos se perderán al cerrar la página.');
      }
    },
    borrar(clave) {
      delete memoria[clave];
      try { localStorage.removeItem(PREFIJO + clave); } catch (e) { /* nada que borrar */ }
    }
  };

  /* el('button', {class: 'btn', onclick: fn}, 'Texto') — el texto nunca se interpreta como HTML. */
  function el(etiqueta, atributos, ...hijos) {
    const nodo = document.createElement(etiqueta);
    for (const [k, v] of Object.entries(atributos || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k.startsWith('on')) nodo.addEventListener(k.slice(2), v);
      else if (k === 'value') nodo.value = v;
      else if (k === 'checked') nodo.checked = true;
      else nodo.setAttribute(k, v === true ? '' : v);
    }
    for (const hijo of hijos.flat()) {
      if (hijo === null || hijo === undefined || hijo === false) continue;
      nodo.append(hijo);
    }
    return nodo;
  }

  let temporizador;
  function avisar(mensaje) {
    const caja = document.getElementById('aviso');
    if (!caja) return;
    /* Si hay una ventana abierta, el aviso debe vivir dentro de ella para verse. */
    (document.querySelector('dialog[open]') || document.body).append(caja);
    caja.textContent = mensaje;
    caja.classList.add('visible');
    clearTimeout(temporizador);
    temporizador = setTimeout(() => caja.classList.remove('visible'), 3200);
  }

  async function copiar(texto) {
    try {
      await navigator.clipboard.writeText(texto);
      return true;
    } catch (e) {
      const area = el('textarea', { value: texto, style: 'position:fixed;opacity:0' });
      (document.querySelector('dialog[open]') || document.body).append(area);
      area.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
      area.remove();
      return ok;
    }
  }

  const enlaceBiblia = codigo =>
    'https://www.jw.org/finder?srcid=jwlshare&wtlocale=S&prefer=lang&bible=' + codigo + '&pub=nwtsty';

  /* Para copiar o compartir una notita: la cita y el enlace oficial. */
  function textoPlano(clave) {
    const [cita, codigo, resumen] = window.TEXTOS[clave];
    return `📖 ${cita}\n${resumen}\nLéelo en la Traducción del Nuevo Mundo:\n${enlaceBiblia(codigo)}`;
  }

  window.Comun = { Almacen, el, avisar, copiar, enlaceBiblia, textoPlano };
})();
