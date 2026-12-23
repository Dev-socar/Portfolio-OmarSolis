import * as THREE from 'three';
import { palette, type Kit } from './kit';
import { createScreens } from './screens';
import { createPoster } from './art';
import { albums } from '../data/albums';

const WALL_Z = -1.6;

/** Estudio sobre una cancha: escritorio, monitores, audio, sintetizador, repisa y trofeo. */
export function createRoom(kit: Kit) {
  const root = new THREE.Group();
  const wall = new THREE.MeshStandardMaterial({ roughness: 1 });
  const grassA = new THREE.MeshStandardMaterial({ roughness: 1 });
  const grassB = new THREE.MeshStandardMaterial({ roughness: 1 });
  const line = new THREE.MeshStandardMaterial({ color: palette.chalk, roughness: 1 });

  const add = (parent: THREE.Object3D, ...children: THREE.Object3D[]) => parent.add(...children);
  const flat = (mesh: THREE.Mesh) => {
    mesh.castShadow = false;
    return mesh;
  };

  // --- Pared y cancha ------------------------------------------------------
  add(root, flat(kit.mesh(new THREE.PlaneGeometry(40, 16), wall, [0, 8, WALL_Z])));
  for (let i = -14; i < 14; i++) {
    add(root, flat(kit.mesh(new THREE.PlaneGeometry(1.2, 14), i % 2 ? grassA : grassB, [i * 1.2, 0, WALL_Z + 7], [-Math.PI / 2, 0, 0])));
  }
  const floorLine = (w: number, d: number, x: number, z: number) =>
    flat(kit.mesh(new THREE.PlaneGeometry(w, d), line, [x, 0.004, z], [-Math.PI / 2, 0, 0]));
  add(
    root,
    flat(kit.mesh(new THREE.RingGeometry(1.32, 1.375, 64), line, [0, 0.004, 0.55], [-Math.PI / 2, 0, 0])),
    floorLine(0.055, 14, 0, WALL_Z + 7),
    floorLine(34, 0.055, 0, WALL_Z + 0.35),
  );
  // Zócalo
  add(root, flat(kit.box([40, 0.1, 0.04], palette.chalk, [0, 0.05, WALL_Z + 0.02])));

  // --- Escritorio ----------------------------------------------------------
  const desk = new THREE.Group();
  desk.position.set(2.3, 0, -0.98);
  root.add(desk);
  add(desk, kit.box([3.0, 0.07, 1.05], palette.wood, [0, 0.76, 0]));
  for (const x of [-1.4, 1.4]) for (const z of [-0.42, 0.42]) add(desk, kit.box([0.07, 0.73, 0.07], palette.ink, [x, 0.365, z]));
  add(desk, kit.box([2.7, 0.06, 0.04], palette.ink, [0, 0.3, -0.42]));
  // Cajonera
  add(desk, kit.box([0.55, 0.52, 0.7], palette.chalk, [1.02, 0.42, -0.02]));
  for (const y of [0.55, 0.32]) add(desk, kit.box([0.18, 0.025, 0.03], palette.ink, [1.02, y, 0.345]));

  // --- Monitores -----------------------------------------------------------
  const screens = createScreens();
  function monitor(w: number, h: number, x: number, y: number, turn: number, face: THREE.Material) {
    const group = new THREE.Group();
    group.position.set(x, y, -0.22);
    group.rotation.y = turn;
    add(group, kit.box([w + 0.06, h + 0.06, 0.05], palette.ink));
    add(group, flat(kit.mesh(new THREE.PlaneGeometry(w, h), face, [0, 0, 0.027])));
    add(group, kit.cylinder(0.03, 0.03, y - 0.8, 6, palette.ink, [0, -(y - 0.8) / 2, -0.05]));
    add(group, kit.cylinder(0.14, 0.16, 0.025, 8, palette.ink, [0, -(y - 0.8) + 0.01, -0.02]));
    desk.add(group);
  }
  monitor(1.28, 0.72, -0.28, 1.42, 0.04, screens.main);
  monitor(0.51, 0.85, 0.75, 1.42, -0.22, screens.side);

  // --- Monitores de audio --------------------------------------------------
  const woofers: THREE.Object3D[] = [];
  for (const [x, turn] of [[-1.22, 0.22], [1.26, -0.3]] as const) {
    const speaker = new THREE.Group();
    speaker.position.set(x, 0.8, -0.2);
    speaker.rotation.y = turn;
    add(speaker, kit.box([0.32, 0.5, 0.3], palette.ink, [0, 0.25, 0]));
    const woofer = kit.cylinder(0.115, 0.07, 0.04, 14, palette.card, [0, 0.17, 0.155], [Math.PI / 2, 0, 0]);
    woofers.push(woofer);
    add(speaker, woofer);
    add(speaker, kit.cylinder(0.04, 0.04, 0.05, 10, palette.ink, [0, 0.17, 0.165], [Math.PI / 2, 0, 0]));
    add(speaker, kit.cylinder(0.05, 0.04, 0.03, 12, palette.chalk, [0, 0.385, 0.155], [Math.PI / 2, 0, 0]));
    desk.add(speaker);
  }

  // --- Sintetizador --------------------------------------------------------
  const synth = new THREE.Group();
  synth.position.set(-0.45, 0.8, 0.26);
  synth.rotation.x = 0.1;
  add(synth, kit.box([1.3, 0.085, 0.4], palette.ink, [0, 0.055, 0]));
  const white = new THREE.InstancedMesh(new THREE.BoxGeometry(0.052, 0.03, 0.2), kit.material(palette.chalk), 21);
  const black = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.035, 0.12), kit.material(palette.ink), 15);
  const matrix = new THREE.Matrix4();
  let blackIndex = 0;
  for (let i = 0; i < 21; i++) {
    white.setMatrixAt(i, matrix.makeTranslation(-0.58 + i * 0.058, 0.105, 0.09));
    if (![2, 6].includes(i % 7)) black.setMatrixAt(blackIndex++, matrix.makeTranslation(-0.551 + i * 0.058, 0.13, 0.055));
  }
  add(synth, white, black);
  for (let i = 0; i < 8; i++) {
    add(synth, kit.cylinder(0.02, 0.024, 0.045, 8, i % 3 ? palette.steel : palette.card, [-0.52 + i * 0.09, 0.115, -0.12]));
  }
  add(synth, flat(kit.box([0.26, 0.01, 0.09], kit.material(0x7db4ff, { glow: 0.7 }), [0.42, 0.1, -0.12])));
  desk.add(synth);

  // Teclado de la computadora y taza
  add(desk, kit.box([0.5, 0.03, 0.17], palette.chalk, [0.68, 0.81, 0.24], [0.06, -0.12, 0]));
  add(desk, kit.cylinder(0.05, 0.045, 0.11, 9, palette.card, [1.2, 0.85, 0.3]));

  // --- Repisa: trofeo, portería y discos -----------------------------------
  const shelf = new THREE.Group();
  shelf.position.set(2.15, 2.2, WALL_Z + 0.17);
  root.add(shelf);
  add(shelf, kit.box([2.1, 0.05, 0.32], palette.wood));
  const gold = kit.material(palette.card, { metal: true });
  const cup = [[0.0, 0], [0.05, 0], [0.03, 0.05], [0.025, 0.1], [0.09, 0.17], [0.125, 0.27], [0.13, 0.34], [0.11, 0.34], [0.0, 0.24]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  add(shelf, kit.box([0.17, 0.08, 0.17], palette.ink, [-0.75, 0.065, 0]));
  add(shelf, kit.mesh(new THREE.LatheGeometry(cup, 10), gold, [-0.75, 0.105, 0]));
  for (const side of [-1, 1]) add(shelf, kit.mesh(new THREE.TorusGeometry(0.06, 0.013, 5, 10), gold, [-0.75 + 0.135 * side, 0.36, 0]));

  // Portería en miniatura con red
  const goal = new THREE.Group();
  goal.position.set(-0.1, 0.025, 0);
  add(goal,
    kit.cylinder(0.014, 0.014, 0.34, 6, palette.chalk, [-0.29, 0.17, 0.08]),
    kit.cylinder(0.014, 0.014, 0.34, 6, palette.chalk, [0.29, 0.17, 0.08]),
    kit.cylinder(0.014, 0.014, 0.6, 6, palette.chalk, [0, 0.34, 0.08], [0, 0, Math.PI / 2]));
  const net: number[] = [];
  for (let i = 0; i <= 10; i++) { const x = -0.29 + i * 0.058; net.push(x, 0.34, 0.08, x, 0, -0.1); }
  for (let i = 0; i <= 6; i++) { const t = i / 6; net.push(-0.29, 0.34 * t, -0.1 + 0.18 * t, 0.29, 0.34 * t, -0.1 + 0.18 * t); }
  const netGeometry = new THREE.BufferGeometry();
  netGeometry.setAttribute('position', new THREE.Float32BufferAttribute(net, 3));
  goal.add(new THREE.LineSegments(netGeometry, new THREE.LineBasicMaterial({ color: palette.chalk, transparent: true, opacity: 0.55 })));
  shelf.add(goal);

  // Lomos de vinilos
  [0x7db4ff, 0xd8141f, 0xf5d000, 0x0c1230, 0xd8141f, 0xf2f5fc, 0x0c1230].forEach((color, i) =>
    add(shelf, kit.box([0.045, 0.34, 0.27], color, [0.5 + i * 0.056, 0.195, 0], [0, 0, i === 6 ? -0.14 : 0])));

  // Vinilos en la pared
  for (const [y, label] of [[2.4, palette.card], [1.74, palette.chalk]] as const) {
    add(root, kit.cylinder(0.29, 0.29, 0.025, 28, palette.ink, [3.78, y, WALL_Z + 0.02], [Math.PI / 2, 0, 0]));
    add(root, flat(kit.cylinder(0.1, 0.1, 0.03, 16, label, [3.78, y, WALL_Z + 0.022], [Math.PI / 2, 0, 0])));
  }

  // --- Discos de Twenty One Pilots, enmarcados ------------------------------
  const gallery = new THREE.Group();
  root.add(gallery);
  albums.forEach((album, i) => {
    const frame = new THREE.Group();
    frame.position.set(((i % 3) - 1) * 0.6, i < 3 ? 0.3 : -0.3, 0);
    add(frame, kit.box([0.53, 0.53, 0.05], palette.ink));
    add(frame, flat(kit.box([0.49, 0.49, 0.012], palette.chalk, [0, 0, 0.024])));
    const art = new THREE.MeshStandardMaterial({ map: createPoster(album), roughness: 0.6 });
    add(frame, flat(kit.mesh(new THREE.PlaneGeometry(0.43, 0.43), art, [0, 0, 0.032])));
    gallery.add(frame);
  });
  /** Cada encuadre deja libre una zona distinta de la pared. */
  function hang(x: number, y: number, scale: number) {
    gallery.scale.setScalar(scale);
    gallery.position.set(x, y, WALL_Z + 0.03);
  }

  function update(time: number) {
    screens.draw(time);
    const beat = Math.pow(Math.max(0, Math.sin(time * Math.PI * 1.6)), 6);
    for (const woofer of woofers) woofer.scale.set(1 + beat * 0.09, 1 + beat * 0.5, 1 + beat * 0.09);
  }

  return { root, surfaces: { wall, grassA, grassB }, hang, update };
}
