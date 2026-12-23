import * as THREE from 'three';
import gsap from 'gsap';
import { createBall } from './ball';
import { createCharacter } from './character';
import { Kit, disposeTree } from './kit';
import { createRoom } from './room';

export type StageView = 'home' | 'about' | 'projects' | 'none';

export interface StageHandle {
  setView(view: StageView, immediate?: boolean): void;
  setTheme(dark: boolean, immediate?: boolean): void;
  kick(): void;
  greet(): void;
  dispose(): void;
}

interface Options {
  host: HTMLElement;
  dark: boolean;
  reducedMotion: boolean;
  onLost: () => void;
  /** Se tocó la zona sensible. Devuelve cuántos segundos sonará el audio. */
  onTouch: () => number;
}

/** Cada encuadre declara qué caja debe caber; la distancia sale del aspecto del escenario. */
interface Shot {
  center: [number, number, number];
  width: number;
  height: number;
  yaw: number;
  pitch: number;
}

const FOV = 26;
const MAX_DPR = 1.75;
// Justo delante de la punta del pie que patea (cadera en x = 0.12).
const BALL = { x: 0.13, z: 0.94, r: 0.165 };

const shots: Record<Exclude<StageView, 'none'>, { wide: Shot; tall: Shot }> = {
  home: {
    wide: { center: [0.36, 1.26, 0], width: 5.5, height: 3.45, yaw: -0.2, pitch: 0.12 },
    tall: { center: [0.68, 1.82, 0], width: 2.55, height: 4.6, yaw: -0.2, pitch: 0.12 },
  },
  about: {
    wide: { center: [-0.85, 1.3, 0.5], width: 2.6, height: 1.62, yaw: 0.1, pitch: 0.04 },
    tall: { center: [-0.12, 1.36, 0.5], width: 1.25, height: 1.75, yaw: 0.16, pitch: 0.04 },
  },
  projects: {
    wide: { center: [0.2, 1.3, 0], width: 5, height: 2.3, yaw: -0.14, pitch: 0.06 },
    tall: { center: [1.75, 1.45, -0.8], width: 2.1, height: 2.1, yaw: 0.3, pitch: 0.06 },
  },
};

/** Dónde cuelgan los discos en cada encuadre, para no quedar detrás del texto. */
const walls: Record<Exclude<StageView, 'none'>, Record<'wide' | 'tall', [x: number, y: number, scale: number]>> = {
  home: { wide: [-1.47, 0.86, 0.84], tall: [0.31, 2.46, 0.8] },
  about: { wide: [-1.95, 1.85, 1], tall: [0, 2.3, 1] },
  projects: { wide: [-1.9, 1.85, 1], tall: [0, 2.3, 1] },
};

const themes = {
  light: { wall: 0x1c43e0, grassA: 0x2f5cf5, grassB: 0x2a54ea, sky: 0xffffff, ground: 0x7f9cf5, hemi: 1.9, sun: 2.3, screen: 0.6, lamp: 0 },
  dark: { wall: 0x142ea8, grassA: 0x1a38bd, grassB: 0x1733b0, sky: 0xb9c8ff, ground: 0x1a2766, hemi: 1.0, sun: 0.7, screen: 7, lamp: 9 },
};

export function createStage({ host, dark, reducedMotion, onLost, onTouch }: Options): StageHandle {
  const canvas = host.querySelector('canvas')!;
  // Three r163+ solo admite WebGL2: si no existe, el constructor lanza y se muestra el respaldo.
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60);

  // --- Contenido -----------------------------------------------------------
  const kit = new Kit();
  const room = createRoom(kit);
  const omar = createCharacter(kit);
  omar.root.position.set(0, 0, 0.55);
  const ball = createBall(BALL.r);
  ball.position.set(BALL.x, BALL.r, BALL.z);
  ball.rotation.set(0.4, 0.3, 0.2);
  scene.add(room.root, omar.root, ball);

  // --- Luces ---------------------------------------------------------------
  const hemi = new THREE.HemisphereLight();
  const sun = new THREE.DirectionalLight(0xfff4dc);
  sun.position.set(-3.2, 5.5, 5);
  sun.target.position.set(1, 0.6, -0.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, { left: -4, right: 4.5, top: 3.5, bottom: -3.5, near: 1, far: 14 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.02;
  const screenLight = new THREE.PointLight(0xa9c8ff, 1, 5, 1.6);
  screenLight.position.set(1.7, 1.5, 0.1);
  const lamp = new THREE.PointLight(0xffd9a0, 0, 7, 1.7);
  lamp.position.set(-0.9, 2.5, 2.3);
  scene.add(hemi, sun, sun.target, screenLight, lamp);

  // --- Estado --------------------------------------------------------------
  const shot = { x: 0, y: 0, z: 0, width: 5, height: 3, yaw: 0, pitch: 0 };
  const pointer = { x: 0, y: 0, active: false };
  const parallax = { x: 0, y: 0 };
  let view: StageView = 'none';
  let visible = true;
  let disposed = false;
  let frame = 0;
  let previous = 0;
  let elapsed = 0;
  let kicking: gsap.core.Timeline | undefined;
  const controller = new AbortController();
  const { signal } = controller;

  // --- Etiquetas DOM ancladas a objetos ------------------------------------
  const anchors: Record<string, () => THREE.Vector3> = {
    omar: () => new THREE.Vector3(-0.5, 0.3, 0.7),
    screen: () => new THREE.Vector3(2.02, 1.92, -1.15),
    synth: () => new THREE.Vector3(1.95, 0.62, -0.1),
    ball: () => new THREE.Vector3(BALL.x + 0.52, BALL.r, BALL.z),
    greet: () => new THREE.Vector3(-0.585, 1.5, 0.55),
  };
  const labels = [...host.querySelectorAll<HTMLElement>('[data-anchor]')].map((element) => ({
    element,
    position: anchors[element.dataset.anchor!](),
    // En vertical no hay aire junto a la cara: la etiqueta baja a un lado del pie.
    tall: element.dataset.anchor === 'greet' ? new THREE.Vector3(-0.5, -0.14, 0.8) : undefined,
  }));
  const projected = new THREE.Vector3();
  function placeLabels(width: number, height: number) {
    for (const { element, position, tall } of labels) {
      projected.copy((camera.aspect < 1 && tall) || position).project(camera);
      const half = element.offsetWidth / 2 + 10;
      const x = THREE.MathUtils.clamp((projected.x * 0.5 + 0.5) * width, half, width - half);
      element.style.transform = `translate(-50%,-50%) translate(${x.toFixed(1)}px,${((0.5 - projected.y * 0.5) * height).toFixed(1)}px)`;
    }
  }

  // --- Render --------------------------------------------------------------
  function placeCamera() {
    const tangent = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const distance = Math.max(shot.height / (2 * tangent), shot.width / (2 * tangent * camera.aspect));
    const yaw = shot.yaw + parallax.x * 0.05;
    const pitch = shot.pitch - parallax.y * 0.025;
    camera.position.set(
      shot.x + Math.sin(yaw) * Math.cos(pitch) * distance,
      shot.y + Math.sin(pitch) * distance,
      shot.z + Math.cos(yaw) * Math.cos(pitch) * distance,
    );
    camera.lookAt(shot.x, shot.y, shot.z);
    camera.updateMatrixWorld();
  }

  const headPosition = new THREE.Vector3();
  function render(delta: number) {
    if (disposed || !host.clientWidth) return;
    const ease = 1 - Math.exp(-delta * 4);
    parallax.x += (pointer.x - parallax.x) * ease;
    parallax.y += (pointer.y - parallax.y) * ease;
    placeCamera();

    // Mira al puntero; sin puntero, recorre el cuarto con calma.
    let lookX = shot.yaw + Math.sin(elapsed * 0.45) * 0.3;
    let lookY = Math.sin(elapsed * 0.31) * 0.06;
    if (pointer.active && !reducedMotion) {
      omar.head.getWorldPosition(headPosition).project(camera);
      lookX = shot.yaw + THREE.MathUtils.clamp((pointer.x - headPosition.x) * 0.85, -0.85, 0.85);
      lookY = THREE.MathUtils.clamp((headPosition.y - pointer.y) * 0.4, -0.35, 0.4);
    }
    omar.update(elapsed, delta, lookX, lookY);
    room.update(elapsed);
    renderer.render(scene, camera);
    if (view === 'home') placeLabels(host.clientWidth, host.clientHeight);
  }

  const shouldRun = () => !disposed && !reducedMotion && visible && !document.hidden && view !== 'none';
  function tick(now: number) {
    frame = 0;
    if (!shouldRun()) return;
    const delta = Math.min((now - previous) / 1000, 0.1);
    previous = now;
    elapsed += delta;
    render(delta);
    frame = requestAnimationFrame(tick);
  }
  /** Arranca el bucle, o pinta un solo cuadro si se pidió menos movimiento. */
  function wake() {
    if (shouldRun()) {
      if (!frame) {
        previous = performance.now();
        frame = requestAnimationFrame(tick);
      }
    } else if (reducedMotion && view !== 'none') {
      render(1);
    }
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = host;
    if (!width || !height) return;
    const coarse = matchMedia('(pointer: coarse)').matches;
    renderer.setPixelRatio(Math.min(devicePixelRatio, coarse ? 1.5 : MAX_DPR));
    renderer.setSize(width, height, false);
    const wasTall = camera.aspect < 1;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    if (view !== 'none' && wasTall !== camera.aspect < 1) aim(true);
    render(0); // setSize limpia el buffer: se repinta en el mismo cuadro para no parpadear
  }

  function aim(immediate: boolean) {
    if (view === 'none') return;
    const tall = camera.aspect < 1;
    room.hang(...walls[view][tall ? 'tall' : 'wide']);
    const { center, ...rest } = shots[view][tall ? 'tall' : 'wide'];
    const target = { x: center[0], y: center[1], z: center[2], ...rest };
    gsap.killTweensOf(shot);
    if (immediate || reducedMotion) Object.assign(shot, target);
    else gsap.to(shot, { ...target, duration: 1.5, ease: 'power3.inOut' });
  }

  // --- API -----------------------------------------------------------------
  function setView(next: StageView, immediate = false) {
    const from = view;
    view = next;
    if (next === 'none') return;
    resize();
    aim(immediate || from === 'none');
    if (next === 'projects') omar.setPose('present', reducedMotion);
    else if (next === 'home' && !reducedMotion) omar.wave();
    else omar.setPose('idle', reducedMotion);
    wake();
  }

  function setTheme(isDark: boolean, immediate = false) {
    const t = isDark ? themes.dark : themes.light;
    const duration = immediate || reducedMotion ? 0 : 0.7;
    const colors: [THREE.Color, number][] = [
      [room.surfaces.wall.color, t.wall], [room.surfaces.grassA.color, t.grassA], [room.surfaces.grassB.color, t.grassB],
      [scene.background as THREE.Color, t.wall], [hemi.color, t.sky], [hemi.groundColor, t.ground],
    ];
    for (const [color, value] of colors) {
      const { r, g, b } = new THREE.Color(value);
      gsap.to(color, { r, g, b, duration, overwrite: true });
    }
    gsap.to(hemi, { intensity: t.hemi, duration, overwrite: true });
    gsap.to(sun, { intensity: t.sun, duration, overwrite: true });
    gsap.to(screenLight, { intensity: t.screen, duration, overwrite: true });
    gsap.to(lamp, { intensity: t.lamp, duration, overwrite: true });
    if (reducedMotion && view !== 'none') requestAnimationFrame(() => render(1));
  }

  function kick() {
    if (kicking?.isActive() || reducedMotion) return;
    omar.kick();
    kicking = gsap
      .timeline({ delay: 0.3 })
      .to(ball.position, { y: 1.75, duration: 0.5, ease: 'power2.out' })
      .to(ball.position, { y: BALL.r, duration: 0.48, ease: 'power2.in' })
      .to(ball.position, { y: 0.75, duration: 0.28, ease: 'power2.out' })
      .to(ball.position, { y: BALL.r, duration: 0.27, ease: 'power2.in' })
      .to(ball.position, { y: 0.34, duration: 0.15, ease: 'power2.out' })
      .to(ball.position, { y: BALL.r, duration: 0.14, ease: 'power2.in' })
      .to(ball.rotation, { x: '-=9', z: '+=2', duration: 1.82, ease: 'power1.out' }, 0);
  }

  const greet = () => omar.wave(reducedMotion, reducedMotion ? () => render(1) : undefined);

  // Tocar a Omar lo molesta; a la tercera se pone triste. Se le pasa si lo dejan en paz.
  let pokes = 0;
  let sadUntil = 0;
  let forgive: ReturnType<typeof setTimeout> | undefined;
  const still = { still: reducedMotion, onUpdate: reducedMotion ? () => render(1) : undefined };
  function poke(inSensitiveZone = false) {
    // El audio arranca siempre; el gesto espera si aún está triste.
    const hold = inSensitiveZone ? onTouch() : undefined;
    if (performance.now() < sadUntil) return;
    clearTimeout(forgive);
    pokes += 1;
    const sad = pokes >= 3;
    if (sad) {
      pokes = 0;
      sadUntil = performance.now() + 4500;
    } else {
      forgive = setTimeout(() => (pokes = 0), 6000);
    }
    if (sad) omar.react('sad', still);
    else if (hold) omar.react('shocked', { ...still, hold });
    else omar.react('angry', still);
  }

  const raycaster = new THREE.Raycaster();
  const cursor = new THREE.Vector2();
  function hit(event: MouseEvent) {
    const box = canvas.getBoundingClientRect();
    cursor.set(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2);
    raycaster.setFromCamera(cursor, camera);
    const [first] = raycaster.intersectObjects([omar.root, ball], true);
    if (!first) return undefined;
    if (first.object === omar.zone) return 'zone';
    return first.object === ball ? 'ball' : 'omar';
  }

  // Con el mouse basta pasar por encima; reacciona al entrar, no en cada movimiento.
  let inZone = false;
  function touch() {
    const hold = onTouch();
    if (performance.now() >= sadUntil) omar.react('shocked', { ...still, hold });
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frame);
    controller.abort();
    resizeObserver.disconnect();
    viewObserver.disconnect();
    kicking?.kill();
    clearTimeout(forgive);
    omar.dispose();
    gsap.killTweensOf([
      shot, ball.position, ball.rotation, hemi, sun, screenLight, lamp, hemi.color, hemi.groundColor,
      scene.background, room.surfaces.wall.color, room.surfaces.grassA.color, room.surfaces.grassB.color,
    ]);
    disposeTree(scene);
    renderer.renderLists.dispose();
    renderer.dispose();
  }

  // --- Eventos -------------------------------------------------------------
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);
  const viewObserver = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    wake();
  });
  viewObserver.observe(host);
  document.addEventListener('visibilitychange', wake, { signal });
  canvas.addEventListener('webglcontextlost', () => !disposed && onLost(), { signal });
  addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType !== 'mouse') return;
      const box = host.getBoundingClientRect();
      pointer.x = THREE.MathUtils.clamp(((event.clientX - box.left) / box.width) * 2 - 1, -1.2, 1.2);
      pointer.y = THREE.MathUtils.clamp(1 - ((event.clientY - box.top) / box.height) * 2, -1.2, 1.2);
      pointer.active = true;
    },
    { signal, passive: true },
  );
  document.documentElement.addEventListener('pointerleave', () => {
    Object.assign(pointer, { x: 0, y: 0, active: false });
  }, { signal });

  canvas.addEventListener('click', (event) => {
    const target = hit(event);
    if (target === 'omar' || target === 'zone') poke(target === 'zone');
    else if (target === 'ball') kick();
  }, { signal });
  canvas.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse') return;
    const target = hit(event);
    canvas.style.cursor = target ? 'pointer' : '';
    if (target === 'zone' && !inZone) touch();
    inZone = target === 'zone';
  }, { signal, passive: true });

  setTheme(dark, true);
  if (import.meta.env.DEV) Object.assign(window, { __stage: { renderer, scene, dispose, get running() { return frame !== 0; } } });
  return { setView, setTheme, kick, greet, dispose };
}
