/* Fechas, formatos y cálculos de las herramientas del precursor. */
(function () {
  'use strict';

  const { Almacen, DESTINATARIO } = window.Comun;

  /* ---------- Fechas y formatos ---------- */
  const dos = n => String(n).padStart(2, '0');
  const iso = f => `${f.getFullYear()}-${dos(f.getMonth() + 1)}-${dos(f.getDate())}`;
  const deIso = s => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d || 1); };
  const hoy = () => { const f = new Date(); f.setHours(0, 0, 0, 0); return f; };
  const diasEntre = (a, b) => Math.round((b - a) / 86400000);
  /* El año de servicio va de septiembre a agosto y toma el número del año en que termina. */
  const anioServicio = f => (f.getMonth() >= 8 ? f.getFullYear() + 1 : f.getFullYear());
  const inicioAnio = a => new Date(a - 1, 8, 1);
  const finAnio = a => new Date(a, 7, 31);
  const mayuscula = s => s.charAt(0).toUpperCase() + s.slice(1);
  const fechaCorta = s => deIso(s).toLocaleDateString('es', { weekday: 'short', day: 'numeric', month: 'short' });
  const nombreMes = f => f.toLocaleDateString('es', { month: 'long', year: 'numeric' });
  const mesCorto = f => mayuscula(f.toLocaleDateString('es', { month: 'short' }).replace('.', '').slice(0, 3));
  function horas(min) {
    const total = Math.round(min);
    const h = Math.floor(total / 60), m = total % 60;
    return m ? `${h} h ${m} min` : `${h} h`;
  }
  const decimal = n => n.toLocaleString('es', { maximumFractionDigits: 1 });
  const numero = (v, porDefecto = 0) => { const n = parseFloat(v); return Number.isFinite(n) && n >= 0 ? n : porDefecto; };
  const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  /* ---------- Datos guardados ---------- */
  const lista = clave => { const v = Almacen.leer(clave, []); return Array.isArray(v) ? v : []; };
  const objeto = clave => { const v = Almacen.leer(clave, {}); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; };
  const ajustes = () => ({ nombre: DESTINATARIO, metaAnual: 600, metaMensual: 50, contarCredito: false, ...objeto('ajustes') });

  const minutosDe = r => r.min + (ajustes().contarCredito ? r.credito || 0 : 0);
  const registrosEntre = (desde, hasta) => lista('registros').filter(r => r.fecha >= iso(desde) && r.fecha <= iso(hasta));
  const sumar = regs => regs.reduce((s, r) => s + minutosDe(r), 0);
  const delMes = f => registrosEntre(new Date(f.getFullYear(), f.getMonth(), 1), new Date(f.getFullYear(), f.getMonth() + 1, 0));

  function agregarRegistro(registro) {
    const registros = lista('registros');
    registros.push({ id: nuevoId(), ...registro });
    Almacen.guardar('registros', registros);
  }

  /* Resumen del año de servicio en curso o de uno anterior. */
  function progreso(anio) {
    const a = ajustes();
    const previas = numero(objeto('previas')[anio]);
    const total = previas + sumar(registrosEntre(inicioAnio(anio), finAnio(anio)));
    const meta = a.metaAnual * 60;
    const falta = Math.max(0, meta - total);
    const f = hoy();
    const enCurso = anio === anioServicio(f);
    const diasTotales = diasEntre(inicioAnio(anio), finAnio(anio)) + 1;
    const transcurridos = enCurso ? diasEntre(inicioAnio(anio), f) : diasTotales;
    const restantes = diasTotales - transcurridos;
    const esperado = meta * (transcurridos / diasTotales);
    return {
      anio, previas, total, meta, falta, enCurso, restantes, esperado,
      fraccion: meta ? total / meta : 0,
      fraccionEsperada: transcurridos / diasTotales,
      porSemana: restantes ? falta / Math.max(1, restantes / 7) : 0,
      porMes: restantes ? falta / Math.max(1, restantes / (365 / 12)) : 0,
      diferencia: total - esperado
    };
  }

  /* ---------- Cronómetro ---------- */
  const leerCrono = () => ({ inicio: null, acumulado: 0, fecha: null, ...objeto('crono') });
  const transcurrido = c => c.acumulado + (c.inicio ? Date.now() - c.inicio : 0);
  const comoReloj = ms => {
    const s = Math.floor(ms / 1000);
    return `${dos(Math.floor(s / 3600))}:${dos(Math.floor(s / 60) % 60)}:${dos(s % 60)}`;
  };

  window.Datos = {
    iso, deIso, hoy, diasEntre, anioServicio, inicioAnio, finAnio, mayuscula, fechaCorta, nombreMes, mesCorto,
    horas, decimal, numero, nuevoId, lista, objeto, ajustes, registrosEntre, sumar, delMes, agregarRegistro,
    progreso, leerCrono, transcurrido, comoReloj
  };
})();
