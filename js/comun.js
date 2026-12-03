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

  /* Para quién es la página: sale en la bienvenida y es el nombre inicial en Ajustes.
     Cada enlace o código QR puede traer su nombre (…/#para=Lety). Lo que va después de «#»
     no se envía al servidor. El nombre se recuerda en el teléfono para las demás páginas. */
  const datosEnlace = new URLSearchParams(location.hash.slice(1));
  function destinatario() {
    const delEnlace = (datosEnlace.get('para') || '').trim().slice(0, 60);
    const guardado = Almacen.leer('destinatario', null);
    if (!delEnlace) return guardado || 'Yazmin';
    if (delEnlace !== guardado) {
      Almacen.guardar('destinatario', delEnlace);
      Almacen.borrar('bienvenida'); /* nombre nuevo: se vuelve a saludar */
    }
    return delEnlace;
  }
  const DESTINATARIO = destinatario();

  /* Color de las herramientas: «…&color=rosa» en el enlace. Un enlace con nombre y sin color
     usa el azul. También se recuerda en el teléfono. */
  const colorEnlace = datosEnlace.get('color') || (datosEnlace.get('para') ? 'azul' : null);
  if (colorEnlace) Almacen.guardar('color', colorEnlace);
  document.documentElement.classList.toggle('rosa', (colorEnlace || Almacen.leer('color', 'azul')) === 'rosa');

  window.Comun = { Almacen, el, avisar, copiar, enlaceBiblia, DESTINATARIO };
})();
