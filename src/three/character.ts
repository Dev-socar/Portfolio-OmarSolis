import * as THREE from 'three';
import gsap from 'gsap';
import { createSuitTextures } from './art';
import { palette, type Kit } from './kit';

export type Pose = 'idle' | 'present';
export type Mood = 'angry' | 'sad' | 'shocked';

/** Omar en versión juguete low-poly: lentes redondos y playera de Spider-Man. */
export function createCharacter(kit: Kit) {
  const root = new THREE.Group();
  const sphere = (radius: number, detail = 2) => new THREE.IcosahedronGeometry(radius, detail);

  // --- Piernas -------------------------------------------------------------
  function leg(side: 1 | -1) {
    const hip = new THREE.Group();
    hip.position.set(0.12 * side, 0.6, 0);
    hip.add(kit.cylinder(0.105, 0.095, 0.3, 9, palette.denim, [0, -0.14, 0]));
    const knee = new THREE.Group();
    knee.position.y = -0.28;
    knee.add(kit.cylinder(0.095, 0.1, 0.25, 9, palette.denim, [0, -0.1, 0]));
    knee.add(kit.box([0.17, 0.1, 0.29], palette.chalk, [0, -0.245, 0.05]));
    knee.add(kit.box([0.175, 0.035, 0.3], palette.card, [0, -0.302, 0.05]));
    hip.add(knee);
    root.add(hip);
    return { hip, knee };
  }
  const left = leg(-1);
  const right = leg(1);

  const suit = createSuitTextures();
  const shirt = new THREE.MeshStandardMaterial({ map: suit.torso, roughness: 0.85 });
  const sleeve = new THREE.MeshStandardMaterial({ map: suit.sleeve, roughness: 0.85 });
  const hem = new THREE.MeshStandardMaterial({ color: palette.hem, roughness: 0.85 });
  const sleeveShape = [[0.07, -0.215], [0.101, -0.215], [0.1, -0.12], [0.096, -0.05], [0.089, 0.0], [0.074, 0.036], [0.05, 0.058], [0.024, 0.068], [0, 0.07]]
    .map(([x, y]) => new THREE.Vector2(x, y));

  // --- Torso ---------------------------------------------------------------
  // Una sola pieza torneada, de la cintura al cuello: los hombros caen en curva, sin costuras.
  const torso = new THREE.Group();
  torso.position.y = 0.58;
  const profile = [[0.0, 0], [0.222, 0], [0.228, 0.08], [0.224, 0.2], [0.226, 0.3], [0.224, 0.38], [0.21, 0.44], [0.182, 0.49], [0.14, 0.528], [0.1, 0.552], [0.088, 0.565]];
  const body = new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 40).rotateY(Math.PI);
  const height = profile[profile.length - 1][1];
  const bodyUv = body.getAttribute('uv');
  const bodyPosition = body.getAttribute('position');
  for (let i = 0; i < bodyUv.count; i++) bodyUv.setY(i, bodyPosition.getY(i) / height);
  const bodyMesh = kit.mesh(body, shirt);
  bodyMesh.scale.set(1.12, 1, 0.9);
  torso.add(bodyMesh);
  const collar = kit.mesh(new THREE.TorusGeometry(0.098, 0.014, 8, 28), hem, [0, 0.556, 0], [Math.PI / 2, 0, 0]);
  collar.scale.set(1.08, 0.95, 1);
  torso.add(collar);
  torso.add(kit.cylinder(0.082, 0.088, 0.2, 12, palette.skin, [0, 0.62, 0]));
  root.add(torso);

  // --- Brazos articulados --------------------------------------------------
  function arm(side: 1 | -1) {
    const shoulder = new THREE.Group();
    shoulder.position.set(0.2 * side, 0.418, 0);
    shoulder.add(kit.mesh(new THREE.LatheGeometry(sleeveShape, 24), sleeve));
    shoulder.add(kit.mesh(new THREE.TorusGeometry(0.1, 0.0085, 8, 24), hem, [0, -0.208, 0], [Math.PI / 2, 0, 0]));
    const elbow = new THREE.Group();
    elbow.position.y = -0.22;
    elbow.add(kit.cylinder(0.06, 0.05, 0.22, 8, palette.skin, [0, -0.09, 0]));
    const hand = new THREE.Group();
    hand.position.y = -0.24;
    hand.add(kit.mesh(sphere(0.07, 1), palette.skin));
    hand.add(kit.box([0.03, 0.07, 0.035], palette.skin, [-0.055 * side, -0.01, 0.045], [0.3, 0, 0.5 * side]));
    elbow.add(hand);
    shoulder.add(elbow);
    torso.add(shoulder);
    return { shoulder, elbow, hand };
  }
  const armLeft = arm(-1);
  const armRight = arm(1);

  // --- Cabeza --------------------------------------------------------------
  const neck = new THREE.Group();
  neck.position.y = 0.7;
  torso.add(neck);
  const head = new THREE.Group();
  head.position.y = 0.27;
  neck.add(head);
  const skull = kit.mesh(sphere(0.33, 3), palette.skin);
  skull.scale.set(1, 1.02, 0.95);
  head.add(skull);
  // Barba corta: casquete inferior apenas más grande que el cráneo.
  const jaw = kit.mesh(new THREE.SphereGeometry(0.333, 20, 8, 0, Math.PI, Math.PI * 0.66, Math.PI * 0.3), palette.stubble);
  jaw.scale.set(1, 1.02, 0.955);
  head.add(jaw);
  head.add(kit.mesh(sphere(0.04, 1), palette.skin, [0, -0.045, 0.325]));
  // La boca se centra en su origen: escalarla en Y la lleva de sonrisa a puchero.
  const mouth = kit.mesh(new THREE.TorusGeometry(0.075, 0.011, 6, 16, Math.PI * 0.7).rotateZ(Math.PI * 1.15).center(), palette.ink, [0, -0.142, 0.303], [0.3, 0, 0]);
  head.add(mouth);
  // Boca abierta de sorpresa (:o). Sustituye a la otra mientras dura el susto.
  const gasp = new THREE.Group();
  gasp.position.set(0, -0.158, 0.288);
  gasp.rotation.x = 0.35;
  const throat = kit.mesh(new THREE.SphereGeometry(0.05, 20, 14), 0x3a0d14);
  throat.scale.set(0.86, 1.12, 0.45);
  const lips = kit.mesh(new THREE.TorusGeometry(0.047, 0.011, 8, 26), palette.ink, [0, 0, 0.012]);
  lips.scale.set(0.9, 1.15, 1);
  gasp.add(throat, lips);
  gasp.visible = false;
  head.add(gasp);
  const brows: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    head.add(kit.mesh(sphere(0.065, 1), palette.skin, [0.325 * side, -0.02, 0]));
    const brow = kit.box([0.115, 0.024, 0.03], palette.hair, [0.125 * side, 0.15, 0.285], [-0.4, 0.4 * side, 0]);
    brows.push(brow);
    head.add(brow);
  }

  // Ojos y lentes
  const eyes: THREE.Mesh[] = [];
  const glasses = new THREE.Group();
  glasses.position.set(0, 0.025, 0.325);
  for (const side of [-1, 1]) {
    const eye = kit.mesh(sphere(0.031, 2), palette.ink, [0.125 * side, 0.02, 0.29]);
    eyes.push(eye);
    head.add(eye);
    glasses.add(kit.mesh(new THREE.TorusGeometry(0.098, 0.0105, 6, 22), palette.ink, [0.125 * side, 0, 0], [0, 0.16 * side, 0]));
    glasses.add(kit.box([0.012, 0.012, 0.3], palette.ink, [0.272 * side, 0.02, -0.155], [0, -0.33 * side, 0]));
  }
  glasses.add(kit.box([0.055, 0.012, 0.012], palette.ink, [0, 0.02, 0.012]));
  head.add(glasses);

  // Cabello: casquete más mechones peinados hacia un lado.
  const cap = kit.mesh(new THREE.SphereGeometry(0.352, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.52), palette.hair, [0, 0.03, -0.035], [-0.42, 0, 0]);
  head.add(cap);
  // [x, y, z, largo, giro lateral, inclinación]
  const locks: [number, number, number, number, number, number][] = [
    [-0.23, 0.22, 0.13, 0.2, -0.75, -0.25], [-0.13, 0.285, 0.17, 0.24, -0.35, -0.42],
    [-0.01, 0.315, 0.18, 0.26, 0.1, -0.5], [0.115, 0.3, 0.17, 0.25, 0.5, -0.42], [0.225, 0.225, 0.13, 0.2, 0.95, -0.25],
    [-0.15, 0.335, 0.0, 0.26, -0.3, -0.2], [0.0, 0.37, 0.01, 0.28, 0.15, -0.25], [0.15, 0.335, 0.0, 0.26, 0.5, -0.2],
  ];
  for (const [x, y, z, length, turn, tilt] of locks) {
    const lock = kit.mesh(sphere(1, 0), palette.hair, [x, y, z], [tilt, turn, turn * -0.35]);
    lock.scale.set(0.105, 0.075, length * 0.72);
    head.add(lock);
  }

  // Lágrimas: solo se ven cuando está triste.
  const tears = [-1, 1].map((side) => {
    const tear = kit.mesh(sphere(0.022, 1), 0x9fd0ff, [0.13 * side, 0, 0.31]);
    tear.castShadow = false;
    tear.visible = false;
    head.add(tear);
    return tear;
  });

  // --- Animación -----------------------------------------------------------
  // Un brazo se describe con cuatro ángulos; el izquierdo es el espejo del derecho.
  const poses = {
    rest: { z: 0.17, x: 0, bend: -0.25, inward: 0 },
    present: { z: 1.25, x: -0.25, bend: -0.25, inward: 0.25 },
    wave: { z: 2.15, x: -0.25, bend: -0.2, inward: 0.75 },
    hips: { z: 0.85, x: 0.1, bend: -0.25, inward: -1.55 },
    startled: { z: 0.7, x: -0.45, bend: -1.55, inward: 0.15 },
    droop: { z: 0.06, x: -0.18, bend: -0.12, inward: 0 },
  };
  const armR = { ...poses.rest };
  const armL = { ...poses.rest };
  const state = { waving: 0, anger: 0, sadness: 0, shock: 0, hop: 0 };
  const look = { x: 0, y: 0 };
  const skin = kit.material(palette.skin);
  const calm = new THREE.Color(palette.skin);
  const flushed = new THREE.Color(0xe8694f);
  let pose: Pose = 'idle';
  let tween: gsap.core.Timeline | undefined;

  const homePose = () => (pose === 'present' ? poses.present : poses.rest);

  /** Vuelve a la postura de la vista actual desde cualquier reacción. */
  function settle(timeline: gsap.core.Timeline, duration: number, at?: string) {
    return timeline
      .to(armR, { ...homePose(), duration, ease: 'power3.inOut' }, at)
      .to(armL, { ...poses.rest, duration, ease: 'power3.inOut' }, '<')
      .to(state, { waving: 0, anger: 0, sadness: 0, shock: 0, hop: 0, duration: duration * 0.7, ease: 'power2.inOut' }, '<');
  }

  function start(onUpdate?: () => void) {
    tween?.kill();
    tween = gsap.timeline({ onUpdate });
    return tween;
  }

  function setPose(next: Pose, immediate = false) {
    pose = next;
    settle(start(), immediate ? 0 : 0.8);
  }

  /** still: sin animación intermedia, para quien pidió menos movimiento. */
  function wave(still = false, onUpdate?: () => void) {
    const t = still ? 0.01 : 1;
    const timeline = start(onUpdate)
      .to(state, { anger: 0, sadness: 0, shock: 0, hop: 0, duration: 0.3 * t }, 0)
      .to(armL, { ...poses.rest, duration: 0.5 * t }, 0)
      .to(armR, { ...poses.wave, duration: 0.7 * t, ease: 'back.out(1.4)' }, 0)
      .to(state, { waving: 1, duration: 0.5 * t }, 0);
    settle(timeline, 0.8 * t, '+=1.8');
  }

  const moods = {
    angry: { state: { anger: 1, sadness: 0, shock: 0 }, arms: poses.hips, enter: 0.3, ease: 'back.out(1.6)', hold: 1.9 },
    sad: { state: { anger: 0, sadness: 1, shock: 0 }, arms: poses.droop, enter: 0.8, ease: 'power2.inOut', hold: 3.6 },
    shocked: { state: { anger: 0, sadness: 0, shock: 1 }, arms: poses.startled, enter: 0.18, ease: 'back.out(2)', hold: 2.6 },
  };

  /** hold: segundos que sostiene el gesto; por omisión, el de cada ánimo. */
  function react(mood: Mood, { still = false, hold = moods[mood].hold, onUpdate }: { still?: boolean; hold?: number; onUpdate?: () => void } = {}) {
    const t = still ? 0.01 : 1;
    const { state: face, arms, enter, ease } = moods[mood];
    const timeline = start(onUpdate)
      .to(state, { waving: 0, ...face, duration: enter * 0.8 * t, ease: 'power2.out' }, 0)
      .to([armR, armL], { ...arms, duration: enter * 1.2 * t, ease }, 0);
    if (mood !== 'sad' && !still) {
      timeline.to(state, { hop: 1, duration: 0.12, ease: 'power2.out', yoyo: true, repeat: 1 }, 0);
    }
    settle(timeline, (mood === 'shocked' ? 0.5 : 0.9) * t, `+=${hold}`);
  }

  function kick() {
    return gsap
      .timeline()
      .to(right.hip.rotation, { x: 0.55, duration: 0.18, ease: 'power2.out' })
      .to(right.knee.rotation, { x: 0.7, duration: 0.18, ease: 'power2.out' }, 0)
      .to(right.hip.rotation, { x: -0.95, duration: 0.13, ease: 'power3.in' })
      .to(right.knee.rotation, { x: 0.1, duration: 0.13, ease: 'power3.in' }, '<')
      .to([right.hip.rotation, right.knee.rotation], { x: 0, duration: 0.45, ease: 'power2.inOut' }, '+=0.08');
  }

  /** targetX/targetY: hacia dónde mira, en radianes. */
  function update(time: number, delta: number, targetX: number, targetY: number) {
    const { anger, sadness, shock, hop, waving } = state;
    const ease = 1 - Math.exp(-delta * 6);
    look.x += (targetX - look.x) * ease;
    look.y += (targetY - look.y) * ease;

    // Molesto niega con la cabeza; triste la baja y deja de seguir el puntero.
    const focus = 1 - sadness * 0.75;
    neck.rotation.set(
      look.y * 0.8 * focus + sadness * 0.34 + anger * 0.08 - shock * 0.07,
      look.x * 0.8 * focus + Math.sin(time * 15) * 0.13 * anger,
      Math.sin(time * 0.7) * 0.025 + sadness * 0.07,
    );
    torso.rotation.set(sadness * 0.09, look.x * 0.18 * focus, 0);
    root.position.y = hop * 0.07;

    // Cejas, boca, ojos y color de la cara
    brows.forEach((brow, i) => {
      const side = i ? 1 : -1;
      brow.rotation.z = side * (-0.06 + anger * 0.5 - sadness * 0.46);
      brow.position.y = 0.15 - anger * 0.028 + sadness * 0.012 + shock * 0.04;
    });
    mouth.scale.set(1 - anger * 0.25, 1 - anger * 1.55 - sadness * 1.9, 1);
    mouth.visible = shock < 0.4;
    gasp.visible = !mouth.visible;
    gasp.scale.setScalar(shock * (1 + Math.sin(time * 11) * 0.05));
    skin.color.lerpColors(calm, flushed, anger * 0.42);
    for (const [i, eye] of eyes.entries()) {
      eye.position.x = (i ? 0.125 : -0.125) + look.x * 0.022 * focus;
      eye.position.y = 0.02 - look.y * 0.03 * focus - sadness * 0.014;
      eye.scale.x = 1 + shock * 0.35;
      eye.scale.y = time % 4.2 > 4.08 && shock < 0.4 ? 0.12 : 1 - anger * 0.35 - sadness * 0.3 + shock * 0.35;
    }
    tears.forEach((tear, i) => {
      const fall = (time * 0.55 + i * 0.45) % 1;
      tear.visible = sadness > 0.6;
      tear.position.set((i ? 1 : -1) * (0.135 + fall * 0.012), -0.035 - fall * 0.15, 0.318 - fall * fall * 0.055);
      tear.scale.set(1, 1.35, 1).multiplyScalar(Math.min(1, fall * 5) * (1 - fall * 0.35));
    });

    const breath = Math.sin(time * 1.7);
    torso.position.y = 0.58 + breath * 0.006 - sadness * 0.012;
    torso.scale.set(1 + breath * 0.006, 1, 1 + breath * 0.012);
    armRight.shoulder.rotation.set(armR.x, 0, armR.z);
    armRight.elbow.rotation.set(armR.bend, 0, armR.inward + Math.sin(time * 9) * 0.32 * waving);
    armLeft.shoulder.rotation.set(armL.x + Math.sin(time * 0.9) * 0.04, 0, -armL.z);
    armLeft.elbow.rotation.set(armL.bend, 0, -armL.inward);
  }

  // Zona sensible: no se dibuja, pero el raycaster sí la detecta.
  const zone = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.17, 0.15), skin);
  zone.position.set(0, 0.505, 0.06);
  zone.visible = false;
  root.add(zone);

  update(0, 1, 0, 0);
  return {
    root, head, zone, setPose, wave, react, kick, update,
    dispose() {
      tween?.kill();
      gsap.killTweensOf([state, armR, armL, right.hip.rotation, right.knee.rotation, left.hip.rotation]);
    },
  };
}
