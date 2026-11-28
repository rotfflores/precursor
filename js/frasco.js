/*
 * El frasco de vidrio en 3D (three.js).
 * Se carga desde un CDN; si no hay internet o WebGL, se muestra un frasco dibujado con CSS.
 *
 * window.Frasco.crear(contenedor, { alTocar }) -> Promise<{ sacar(color), cerrar() }>
 */
(function () {
  'use strict';

  const URL_THREE = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js';
  const COLORES = ['#9ec9f5', '#ffd36e', '#c3e6a8', '#d7c3f7', '#a9e4de', '#ffb3a0', '#f7b7d2', '#fff1c9', '#ffc48c'];
  const calma = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const suave = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const salida = t => 1 - Math.pow(1 - t, 3);
  const mezcla = (a, b, t) => a + (b - a) * t;

  /* Azar repetible: el frasco se ve igual en cada visita. */
  function semilla(n) {
    return () => {
      n |= 0; n = (n + 0x6D2B79F5) | 0;
      let t = Math.imul(n ^ (n >>> 15), 1 | n);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  async function crear3D(contenedor, opciones) {
    const THREE = await import(URL_THREE);
    const azar = semilla(1914);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    contenedor.append(renderer.domElement);

    const escena = new THREE.Scene();
    const camara = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    const objetivo = new THREE.Vector3(0, 2.12, 0);

    escena.add(new THREE.HemisphereLight(0xdfefff, 0x6a4a33, 1.9));
    const principal = new THREE.DirectionalLight(0xffe2b8, 2.1);
    principal.position.set(4, 7, 5);
    escena.add(principal);
    const contra = new THREE.DirectionalLight(0x8fc3ff, 1.1);
    contra.position.set(-5, 3, -4);
    escena.add(contra);

    /* ---------- Texturas dibujadas en canvas ---------- */
    function lienzo(ancho, alto, dibujar) {
      const c = document.createElement('canvas');
      c.width = ancho; c.height = alto;
      dibujar(c.getContext('2d'), ancho, alto);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      return t;
    }

    const texturaPapel = lienzo(256, 256, (g, w, h) => {
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(70,60,90,.28)'; g.lineWidth = 5; g.lineCap = 'round';
      for (let y = 52; y < h - 30; y += 36) {
        g.beginPath(); g.moveTo(32, y);
        for (let x = 32; x < w - 40 - azar() * 70; x += 12) g.lineTo(x, y + (azar() - 0.5) * 8);
        g.stroke();
      }
      g.strokeStyle = 'rgba(0,0,0,.14)'; g.lineWidth = 8; g.strokeRect(0, 0, w, h);
    });

    const texturaCorcho = lienzo(256, 256, (g, w, h) => {
      g.fillStyle = '#c4925c'; g.fillRect(0, 0, w, h);
      const tonos = ['#a8743f', '#d8ac76', '#8d5d31', '#e2bd8c'];
      for (let i = 0; i < 1500; i++) {
        g.fillStyle = tonos[(azar() * tonos.length) | 0];
        g.beginPath();
        g.ellipse(azar() * w, azar() * h, 1 + azar() * 4, 1 + azar() * 2.5, azar() * 3, 0, Math.PI * 2);
        g.fill();
      }
    });

    const texturaMadera = lienzo(512, 512, (g, w, h) => {
      g.fillStyle = '#8a5a36'; g.fillRect(0, 0, w, h);
      for (let r = 6; r < 380; r += 7 + azar() * 9) {
        g.strokeStyle = azar() > 0.5 ? 'rgba(60,32,14,.38)' : 'rgba(214,160,105,.24)';
        g.lineWidth = 1.5 + azar() * 4;
        g.beginPath(); g.ellipse(w * 0.47, h * 0.54, r, r * 0.93, 0.3, 0, Math.PI * 2); g.stroke();
      }
    });

    const texturaSombra = lienzo(256, 256, (g, w, h) => {
      const d = g.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, w / 2);
      d.addColorStop(0, 'rgba(20,10,5,.62)'); d.addColorStop(0.6, 'rgba(20,10,5,.3)'); d.addColorStop(1, 'rgba(20,10,5,0)');
      g.fillStyle = d; g.fillRect(0, 0, w, h);
    });

    /* ---------- Base de madera ---------- */
    const matLado = new THREE.MeshStandardMaterial({ color: '#6e4426', roughness: 0.75 });
    const matTapa = new THREE.MeshStandardMaterial({ map: texturaMadera, roughness: 0.65 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.2, 0.24, 72), [matLado, matTapa, matLado]);
    base.position.y = -0.14;
    escena.add(base);

    const sombra = new THREE.Mesh(
      new THREE.PlaneGeometry(4.1, 4.1),
      new THREE.MeshBasicMaterial({ map: texturaSombra, transparent: true, depthWrite: false })
    );
    sombra.rotation.x = -Math.PI / 2;
    sombra.position.y = -0.012;
    escena.add(sombra);

    /* ---------- Frasco ---------- */
    const frasco = new THREE.Group();
    escena.add(frasco);

    function material(lado, base, brillo) {
      return new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: lado,
        uniforms: { uBase: { value: base }, uBrillo: { value: brillo } },
        vertexShader: `
          varying vec3 vN; varying vec3 vP; varying float vY;
          void main() {
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vN = normalize(normalMatrix * normal);
            vP = mv.xyz; vY = position.y;
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: `
          uniform float uBase; uniform float uBrillo;
          varying vec3 vN; varying vec3 vP; varying float vY;
          void main() {
            vec3 N = normalize(vN);
            vec3 V = normalize(-vP);
            if (dot(N, V) < 0.0) N = -N;
            float borde = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.6);
            float franja = smoothstep(0.11, 0.0, abs(N.x + 0.62)) * 0.55
                         + smoothstep(0.028, 0.0, abs(N.x + 0.42)) * 0.45
                         + smoothstep(0.06, 0.0, abs(N.x - 0.72)) * 0.28;
            franja *= smoothstep(0.15, 0.7, vY) * smoothstep(3.0, 2.2, vY);
            vec3 tinte = vec3(0.66, 0.86, 0.90);
            vec3 color = mix(tinte, vec3(1.0), clamp(franja * 1.6 + borde * 0.6, 0.0, 1.0));
            float alfa = uBase + borde * 0.7 + franja * uBrillo;
            gl_FragColor = vec4(color, clamp(alfa, 0.0, 0.9));
          }`
      });
    }

    const perfil = new THREE.Path();
    perfil.moveTo(0.001, 0.05);
    perfil.lineTo(1.3, 0.02);
    perfil.quadraticCurveTo(1.66, 0.02, 1.66, 0.4);
    perfil.lineTo(1.66, 2.45);
    perfil.bezierCurveTo(1.66, 2.9, 1.2, 2.9, 1.2, 3.2);
    perfil.lineTo(1.2, 3.52);
    perfil.quadraticCurveTo(1.31, 3.54, 1.31, 3.62);
    perfil.quadraticCurveTo(1.31, 3.7, 1.18, 3.7);
    const geoVidrio = new THREE.LatheGeometry(perfil.getPoints(14), 96);
    geoVidrio.computeVertexNormals();

    const atras = new THREE.Mesh(geoVidrio, material(THREE.BackSide, 0.035, 0.12));
    atras.renderOrder = 1;
    const frente = new THREE.Mesh(geoVidrio, material(THREE.FrontSide, 0.05, 0.75));
    frente.renderOrder = 3;
    frasco.add(atras, frente);

    const matAro = material(THREE.FrontSide, 0.2, 0.4);
    [[1.31, 3.62, 0.045], [1.22, 3.4, 0.028], [1.5, 0.07, 0.05]].forEach(([r, y, g]) => {
      const aro = new THREE.Mesh(new THREE.TorusGeometry(r, g, 12, 96), matAro);
      aro.rotation.x = Math.PI / 2;
      aro.position.y = y;
      aro.renderOrder = 4;
      frasco.add(aro);
    });

    /* Cordel y etiqueta */
    const matCordel = new THREE.MeshStandardMaterial({ color: '#c9a46a', roughness: 0.95 });
    [3.2, 3.27].forEach((y, i) => {
      const vuelta = new THREE.Mesh(new THREE.TorusGeometry(1.235, 0.028, 8, 96), matCordel);
      vuelta.rotation.x = Math.PI / 2 + (i ? 0.012 : -0.008);
      vuelta.position.y = y;
      frasco.add(vuelta);
    });
    function cordel(puntos) {
      const curva = new THREE.CatmullRomCurve3(puntos.map(p => new THREE.Vector3(...p)));
      frasco.add(new THREE.Mesh(new THREE.TubeGeometry(curva, 40, 0.022, 8), matCordel));
    }
    cordel([[0, 3.24, 1.27], [-0.34, 3.42, 1.36], [-0.42, 3.16, 1.4], [0, 3.22, 1.3]]);
    cordel([[0, 3.24, 1.27], [0.34, 3.42, 1.36], [0.42, 3.16, 1.4], [0, 3.22, 1.3]]);
    cordel([[0, 3.22, 1.3], [0.2, 2.9, 1.55], [0.28, 2.55, 1.74]]);
    cordel([[0, 3.22, 1.3], [-0.12, 2.95, 1.5], [-0.3, 2.78, 1.64]]);

    const texturaEtiqueta = lienzo(512, 320, () => {});
    function pintarEtiqueta() {
      const g = texturaEtiqueta.image.getContext('2d');
      g.clearRect(0, 0, 512, 320);
      g.fillStyle = '#f3e3bd';
      g.beginPath();
      g.moveTo(90, 8); g.lineTo(504, 8); g.lineTo(504, 312); g.lineTo(90, 312); g.lineTo(8, 160); g.closePath();
      g.fill();
      g.strokeStyle = '#9a7442'; g.lineWidth = 6; g.setLineDash([16, 12]); g.stroke(); g.setLineDash([]);
      g.fillStyle = '#4a3220'; g.beginPath(); g.arc(72, 160, 17, 0, Math.PI * 2); g.fill();
      g.textAlign = 'center';
      g.font = '700 108px Caveat, cursive';
      g.fillText('No hay', 296, 142, 380);
      g.font = '700 94px Caveat, cursive';
      g.fillText('vida mejor', 296, 238, 380);
      texturaEtiqueta.needsUpdate = true;
    }
    pintarEtiqueta();
    if (document.fonts) document.fonts.load('700 100px Caveat').then(pintarEtiqueta).catch(() => {});

    const etiqueta = new THREE.Mesh(
      new THREE.PlaneGeometry(1.12, 0.7),
      new THREE.MeshBasicMaterial({ map: texturaEtiqueta, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide })
    );
    etiqueta.position.set(0.62, 2.34, 1.8);
    etiqueta.rotation.set(0, 0.18, -0.2);
    etiqueta.renderOrder = 5;
    frasco.add(etiqueta);

    /* ---------- Notitas dentro del frasco (instanciadas) ---------- */
    const total = 290;
    const geoRollo = new THREE.CylinderGeometry(0.105, 0.105, 0.52, 18);
    const geoCinta = new THREE.CylinderGeometry(0.112, 0.112, 0.075, 18, 1, true);
    const geoDoblada = new THREE.BoxGeometry(0.46, 0.035, 0.38);
    const matRollo = new THREE.MeshStandardMaterial({ roughness: 0.85 });
    const matCinta = new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide });
    const matDoblada = new THREE.MeshStandardMaterial({ map: texturaPapel, roughness: 0.85 });
    const nRollos = Math.round(total * 0.52);
    const rollos = new THREE.InstancedMesh(geoRollo, matRollo, nRollos);
    const cintas = new THREE.InstancedMesh(geoCinta, matCinta, nRollos);
    const dobladas = new THREE.InstancedMesh(geoDoblada, matDoblada, total - nRollos);
    frasco.add(rollos, cintas, dobladas);

    const posiciones = [];
    const molde = new THREE.Object3D();
    const color = new THREE.Color();
    let iRollo = 0, iDoblada = 0;
    for (let i = 0; i < total; i++) {
      const nivel = i / total;
      const radio = Math.sqrt(azar()) * 1.38;
      const angulo = azar() * Math.PI * 2;
      const orilla = radio > 0.95;
      const y = 0.2 + nivel * 1.85 + (azar() - 0.5) * 0.18;
      const posicion = new THREE.Vector3(Math.cos(angulo) * radio, y, Math.sin(angulo) * radio);
      /* Cerca del vidrio las notitas se acomodan a lo largo de la pared para no atravesarla. */
      const giro = orilla ? -angulo + Math.PI / 2 + (azar() - 0.5) * 0.35 : azar() * Math.PI * 2;
      const esRollo = (i * 0.52) % 1 < 0.52 ? iRollo < nRollos : iDoblada >= total - nRollos;
      const inclinacion = (azar() - 0.5) * (nivel > 0.85 ? 1.3 : 0.8);
      const ladeo = (azar() - 0.5) * (orilla ? 0.5 : 1.1);
      molde.position.copy(posicion);
      color.set(COLORES[(azar() * COLORES.length) | 0]);
      if (esRollo) {
        molde.rotation.set(orilla ? 0 : ladeo, giro, Math.PI / 2 + inclinacion * 0.7, 'YXZ');
        molde.updateMatrix();
        rollos.setMatrixAt(iRollo, molde.matrix);
        cintas.setMatrixAt(iRollo, molde.matrix);
        rollos.setColorAt(iRollo, color);
        color.set(azar() > 0.5 ? '#b5473f' : '#8a6a3f');
        cintas.setColorAt(iRollo, color);
        posiciones.push({ mallas: [rollos, cintas], indice: iRollo++, matriz: molde.matrix.clone(), fase: azar() * 6.28 });
      } else {
        /* En la orilla se ven de frente, como papelitos apoyados en el vidrio. */
        if (orilla) molde.rotation.set(Math.PI / 2 + (azar() - 0.5) * 0.5, giro, (azar() - 0.5) * 0.9, 'YXZ');
        else molde.rotation.set(inclinacion, giro, ladeo, 'YXZ');
        molde.updateMatrix();
        dobladas.setMatrixAt(iDoblada, molde.matrix);
        dobladas.setColorAt(iDoblada, color);
        posiciones.push({ mallas: [dobladas], indice: iDoblada++, matriz: molde.matrix.clone(), fase: azar() * 6.28 });
      }
    }
    rollos.count = cintas.count = iRollo;
    dobladas.count = iDoblada;

    const matrizTemporal = new THREE.Matrix4();
    function agitarNotas(fuerza, tiempo) {
      posiciones.forEach(n => {
        matrizTemporal.copy(n.matriz);
        matrizTemporal.elements[13] += Math.abs(Math.sin(tiempo * 17 + n.fase)) * 0.13 * fuerza;
        n.mallas.forEach(m => m.setMatrixAt(n.indice, matrizTemporal));
      });
      [rollos, cintas, dobladas].forEach(m => { m.instanceMatrix.needsUpdate = true; });
    }

    /* ---------- Tapa de corcho ---------- */
    const tapa = new THREE.Group();
    const matCorcho = new THREE.MeshStandardMaterial({ map: texturaCorcho, roughness: 0.95 });
    const corcho = new THREE.Mesh(new THREE.CylinderGeometry(1.27, 1.13, 0.58, 64), matCorcho);
    const remate = new THREE.Mesh(new THREE.TorusGeometry(1.24, 0.04, 10, 72), matCorcho);
    remate.rotation.x = Math.PI / 2; remate.position.y = 0.28;
    tapa.add(corcho, remate);
    const reposoTapa = new THREE.Vector3(0, 3.74, 0);
    tapa.position.copy(reposoTapa);
    frasco.add(tapa);

    /* ---------- La notita que sale ---------- */
    const voladora = new THREE.Group();
    const matVoladora = new THREE.MeshStandardMaterial({ roughness: 0.8, emissive: '#000000' });
    const matHoja = new THREE.MeshStandardMaterial({ map: texturaPapel, roughness: 0.85, side: THREE.DoubleSide });
    const matLazo = new THREE.MeshStandardMaterial({ color: '#b5473f', roughness: 0.55 });
    const rodilloA = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.8, 24), matVoladora);
    rodilloA.rotation.z = Math.PI / 2;
    const rodilloB = rodilloA.clone();
    const lazo = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.1, 24, 1, true), matLazo);
    lazo.rotation.z = Math.PI / 2;
    const hoja = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 1), matHoja);
    voladora.add(rodilloA, rodilloB, hoja, lazo);
    voladora.visible = false;
    escena.add(voladora);

    function desenrollar(t) {
      const alto = Math.max(0.001, t * 0.95);
      hoja.scale.y = alto;
      hoja.visible = t > 0.01;
      rodilloA.position.y = alto / 2;
      rodilloB.position.y = -alto / 2;
      const grosor = mezcla(1, 0.55, t);
      rodilloA.scale.set(grosor, 1, grosor);
      rodilloB.scale.set(grosor, 1, grosor);
      lazo.visible = t < 0.05;
    }

    /* ---------- Animaciones ---------- */
    const activas = new Set();
    function animar(ms, paso) {
      return new Promise(resolver => {
        activas.add({ inicio: null, ms: calma ? Math.min(ms, 120) : ms, paso, resolver });
      });
    }

    let giro = 0, velocidad = 0, abierta = false, ocupado = false, agitando = 0;
    let anchoVisible = 3;

    function ajustar() {
      const w = contenedor.clientWidth, h = contenedor.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camara.aspect = w / h;
      const t = Math.tan(THREE.MathUtils.degToRad(camara.fov / 2));
      const distancia = Math.max(6.25 / (2 * t), 4.7 / (2 * t * camara.aspect));
      camara.position.set(0, objetivo.y + distancia * 0.22, distancia * 0.976);
      camara.lookAt(objetivo);
      camara.updateProjectionMatrix();
      anchoVisible = distancia * t * camara.aspect;
    }
    new ResizeObserver(ajustar).observe(contenedor);
    ajustar();

    /* Girar con el dedo o el ratón; un toque corto pide una notita sorpresa. */
    let arrastre = null;
    const tela = renderer.domElement;
    tela.addEventListener('pointerdown', e => {
      arrastre = { x: e.clientX, inicioX: e.clientX, inicioY: e.clientY };
      try { tela.setPointerCapture(e.pointerId); } catch (err) { /* puntero ya liberado */ }
    });
    tela.addEventListener('pointermove', e => {
      if (!arrastre) return;
      velocidad = (e.clientX - arrastre.x) * 0.008;
      giro += velocidad;
      arrastre.x = e.clientX;
    });
    tela.addEventListener('pointerup', e => {
      if (arrastre && Math.hypot(e.clientX - arrastre.inicioX, e.clientY - arrastre.inicioY) < 6) {
        const r = tela.getBoundingClientRect();
        const rayo = new THREE.Raycaster();
        rayo.setFromCamera(new THREE.Vector2(
          ((e.clientX - r.left) / r.width) * 2 - 1,
          -((e.clientY - r.top) / r.height) * 2 + 1
        ), camara);
        if (rayo.intersectObjects([frente, corcho], false).length && opciones.alTocar) opciones.alTocar();
      }
      arrastre = null;
    });
    tela.addEventListener('pointercancel', () => { arrastre = null; });

    let visible = true;
    new IntersectionObserver(([entrada]) => { visible = entrada.isIntersecting; }).observe(contenedor);

    renderer.setAnimationLoop(ahora => {
      if (!visible && activas.size === 0) return;
      activas.forEach(a => {
        if (a.inicio === null) a.inicio = ahora;
        const t = Math.min(1, (ahora - a.inicio) / a.ms);
        a.paso(t);
        if (t >= 1) { activas.delete(a); a.resolver(); }
      });
      const s = ahora / 1000;
      if (!arrastre) { giro += velocidad; velocidad *= 0.93; }
      if (ocupado) {
        /* Mientras sale la notita, el frasco mira al frente. */
        const frenteCercano = Math.round(giro / (Math.PI * 2)) * Math.PI * 2;
        giro = mezcla(giro, frenteCercano, 0.08);
        velocidad = 0;
      }
      frasco.rotation.y = giro + (calma || ocupado ? 0 : Math.sin(s * 0.45) * 0.28);
      frasco.rotation.z = agitando * Math.sin(s * 34) * 0.05;
      if (abierta && voladora.visible && !calma) voladora.rotation.z = Math.sin(s * 1.6) * 0.04;
      renderer.render(escena, camara);
    });

    async function sacar(tono) {
      if (abierta) await cerrar();
      ocupado = true;
      matVoladora.color.set(tono);
      matHoja.color.set(tono);
      matVoladora.emissive.set(tono).multiplyScalar(0.12);

      await animar(520, t => {
        agitando = calma ? 0 : Math.sin(t * Math.PI);
        agitarNotas(agitando, t * 0.9);
      });
      agitando = 0; agitarNotas(0, 0);

      const lado = Math.min(2.15, Math.max(1.0, anchoVisible - 1.15));
      await animar(650, t => {
        const sube = salida(Math.min(1, t * 1.8));
        const aparta = suave(Math.max(0, (t - 0.35) / 0.65));
        tapa.position.set(lado * aparta, reposoTapa.y + sube * 0.95 - aparta * 0.35, aparta * 0.2);
        tapa.rotation.z = -0.55 * aparta;
      });

      voladora.visible = true;
      desenrollar(0);
      await animar(800, t => {
        const e = suave(t);
        voladora.position.set(Math.sin(e * Math.PI) * 0.12, mezcla(1.7, 4.45, e), 0);
        voladora.rotation.set(0, e * Math.PI * 2, mezcla(1.35, 0, e));
        voladora.scale.setScalar(mezcla(0.75, 1.1, e));
      });

      const desde = voladora.position.clone();
      const hasta = objetivo.clone().lerp(camara.position, 0.42);
      await animar(750, t => {
        const e = suave(t);
        voladora.position.lerpVectors(desde, hasta, e);
        voladora.position.y += Math.sin(e * Math.PI) * 0.35;
        voladora.scale.setScalar(mezcla(1.1, 1.35, e));
        desenrollar(suave(Math.max(0, (t - 0.4) / 0.6)));
      });
      abierta = true;
    }

    async function cerrar() {
      if (!voladora.visible && tapa.position.equals(reposoTapa)) { ocupado = false; return; }
      abierta = false;
      const desdeNota = voladora.position.clone();
      const escala = voladora.scale.x;
      await animar(420, t => {
        const e = suave(t);
        desenrollar(1 - e);
        voladora.position.set(desdeNota.x, desdeNota.y - e * 0.6, desdeNota.z);
        voladora.scale.setScalar(escala * (1 - e));
      });
      voladora.visible = false;
      const desdeTapa = tapa.position.clone();
      const giroTapa = tapa.rotation.z;
      await animar(520, t => {
        const regresa = suave(Math.min(1, t * 1.4));
        const baja = suave(Math.max(0, (t - 0.55) / 0.45));
        tapa.position.set(
          mezcla(desdeTapa.x, 0, regresa),
          mezcla(mezcla(desdeTapa.y, reposoTapa.y + 0.8, regresa), reposoTapa.y, baja),
          mezcla(desdeTapa.z, 0, regresa)
        );
        tapa.rotation.z = mezcla(giroTapa, 0, regresa);
      });
      tapa.position.copy(reposoTapa);
      ocupado = false;
    }

    return { sacar, cerrar };
  }

  /* Frasco sencillo dibujado con CSS, por si el 3D no está disponible. */
  function crearPlano(contenedor, opciones) {
    const azar = semilla(1914);
    const { el } = window.Comun;
    const notas = el('div', { class: 'plano-notas' });
    for (let i = 0; i < 70; i++) {
      notas.append(el('i', {
        style: `left:${azar() * 82 + 2}%;bottom:${(i / 70) * 82}%;background:${COLORES[i % COLORES.length]};rotate:${(azar() - 0.5) * 80}deg`
      }));
    }
    const voladora = el('span', { class: 'plano-voladora' });
    const tarro = el('button', {
      type: 'button', class: 'plano', 'aria-label': 'Sacar una notita sorpresa',
      onclick: () => opciones.alTocar && opciones.alTocar()
    }, el('span', { class: 'plano-tapa' }), el('span', { class: 'plano-vidrio' }, notas), voladora);
    contenedor.append(tarro);
    const pista = document.getElementById('pista');
    if (pista) pista.textContent = 'Toca el frasco para una sorpresa';
    const esperar = ms => new Promise(r => setTimeout(r, calma ? 50 : ms));
    return {
      async sacar(tono) { voladora.style.background = tono; tarro.classList.add('abierto'); await esperar(900); },
      async cerrar() { tarro.classList.remove('abierto'); await esperar(400); }
    };
  }

  async function crear(contenedor, opciones) {
    try {
      const limite = new Promise((_, rechazar) => setTimeout(() => rechazar(new Error('tiempo agotado')), 9000));
      return await Promise.race([crear3D(contenedor, opciones), limite]);
    } catch (e) {
      console.warn('El frasco 3D no está disponible, se usa el frasco sencillo.', e);
      contenedor.replaceChildren();
      return crearPlano(contenedor, opciones);
    }
  }

  window.Frasco = { crear };
})();
