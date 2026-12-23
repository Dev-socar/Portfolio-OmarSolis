import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { palette, type Kit } from './kit';

/** [x, largo de la primera falange, largo de la punta], del índice al meñique. */
const FINGERS: [number, number, number][] = [
  [0.0435, 0.036, 0.03], [0.0145, 0.036, 0.037], [-0.0145, 0.036, 0.032], [-0.0425, 0.036, 0.02],
];
const RADIUS = 0.0165;
const KNUCKLES = -0.052;
const JOINT = -0.036;

function join(parts: THREE.BufferGeometry[]) {
  const flat = parts.map((part) => part.toNonIndexed());
  const merged = mergeGeometries(flat)!;
  [...parts, ...flat].forEach((part) => part.dispose());
  return merged;
}
const capsule = (radius: number, length: number) => new THREE.CapsuleGeometry(radius, length, 3, 8);

/**
 * Mano con los dedos hacia -Y, la palma hacia +Z y el pulgar hacia fuera (side).
 * Los cuatro dedos se doblan juntos, así que bastan tres mallas por mano.
 */
export function createHand(kit: Kit, side: 1 | -1) {
  const root = new THREE.Group();
  const palm = new THREE.SphereGeometry(1, 12, 8).scale(0.063, 0.058, 0.032).translate(0, -0.022, 0);
  const wrist = new THREE.CylinderGeometry(0.036, 0.04, 0.05, 10).scale(1, 1, 0.85).translate(0, 0.022, 0);
  const thumbBase = capsule(0.021, 0.034).rotateZ(0.75 * side).translate(0.056 * side, -0.022, 0.01);
  const thumbTip = capsule(0.0175, 0.026).rotateZ(0.3 * side).translate(0.077 * side, -0.052, 0.014);
  root.add(kit.mesh(join([palm, wrist, thumbBase, thumbTip]), palette.skin));

  const knuckles = new THREE.Group();
  knuckles.position.y = KNUCKLES;
  knuckles.add(kit.mesh(join(FINGERS.map(([x, length]) =>
    capsule(RADIUS, length).translate(x * side, -length / 2, 0))), palette.skin));
  const tips = new THREE.Group();
  tips.position.y = JOINT;
  tips.add(kit.mesh(join(FINGERS.map(([x, , length]) =>
    capsule(RADIUS * 0.96, length).translate(x * side, -length / 2, 0))), palette.skin));
  knuckles.add(tips);
  root.add(knuckles);

  root.scale.setScalar(1.25); // proporción de juguete, a juego con la cabeza

  /** curl: 0 extendida, 1 puño. turn: giro de la muñeca. */
  function set(curl: number, turn: number) {
    root.rotation.y = turn * side;
    knuckles.rotation.x = -curl * 1.35;
    tips.rotation.x = -curl * 1.7;
  }
  return { root, set };
}
