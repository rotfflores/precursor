# No hay vida mejor · Para precursores regulares

Un frasco de vidrio en 3D lleno de notitas. Al tocar un botón («Me siento triste», «Me siento cansado»…),
el frasco se abre y saca una cita bíblica al azar para leerla en la Traducción del Nuevo Mundo.

## Cómo abrirlo

Haz doble clic en `index.html` (el frasco) o en `herramientas.html` (las herramientas). Cada página enlaza
con la otra. No hay que instalar nada.
El frasco 3D necesita internet (carga three.js desde un CDN); sin conexión se muestra un frasco sencillo.

## Qué incluye

- 15 botones de sentimientos y «Sorpréndeme». No repite una cita hasta haber salido todas.
- Cada notita: cita, resumen propio y enlace al texto en jw.org / JW Library.
- Inicio de las herramientas: horas que llevas en el mes y en el año, y para qué sirve cada apartado.
  La primera vez pregunta cuántas horas llevas en el año de servicio y, opcionalmente, en el mes
  (o se agregan más tarde).
- La bienvenida está personalizada: el nombre va al final del enlace (`…/#para=Lety`), sirve para un
  código QR por persona. Sin nombre en el enlace se usa el de `js/comun.js`.
- Las herramientas salen en azul; con `&color=rosa` al final del enlace salen en rosa.
- Mis horas (meta anual y mensual, año de servicio de septiembre a agosto).
- Cronómetro, revisitas y cursos, plan semanal, rutina espiritual e informe mensual.
- Ajustes y respaldo.
- Bienvenida (solo la primera vez) y un tutorial sencillo la primera vez que se abre el frasco y cada
  apartado de las herramientas. El botón «¿Cómo se usa?» (o el enlace del pie) lo repite. Los textos
  están en `js/guia.js`.
- Letra y botones grandes, pensando en personas mayores.

## Sobre el texto bíblico

La página no copia el texto de la Traducción del Nuevo Mundo: las
[condiciones de uso de jw.org](https://www.jw.org/es/condiciones-de-uso/) no permiten reproducirlo en otro
sitio o aplicación. Cada notita enlaza al versículo oficial.

## Cambiar citas o botones

Todo está en `js/versiculos.js`.

## Datos

Se guardan en el navegador (localStorage). No se envían a ningún servidor.

Proyecto personal y no oficial; no está afiliado a jw.org ni a Watch Tower.
