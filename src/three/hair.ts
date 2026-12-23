import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Proporciones del cráneo de character.ts: radio 0.33 con esta escala. */
const SKULL = new THREE.Vector3(1, 1.02, 0.95);
const rad = THREE.MathUtils.degToRad;

/** Punto alrededor de la cabeza. azimuth 0 = frente; polar 0 = coronilla. En grados. */
function around(azimuth: number, polar: number, radius: number) {
  const a = rad(azimuth), p = rad(polar);
  return new THREE.Vector3(Math.sin(a) * Math.sin(p), Math.cos(p), Math.cos(a) * Math.sin(p)).multiplyScalar(radius).multiply(SKULL);
}

/** Línea del cabello: [azimuth, polar]. Frente despejada, patilla, hueco de la oreja y nuca. */
const HAIRLINE: [number, number][] = [
  [0, 53], [25, 54], [42, 60], [56, 68], [66, 88], [76, 92], [84, 77], [100, 77], [112, 98], [135, 112], [180, 116],
];
function hairline(azimuth: number) {
  const a = Math.abs(azimuth);
  const i = Math.max(1, HAIRLINE.findIndex(([limit]) => a <= limit));
  const [a0, p0] = HAIRLINE[i - 1], [a1, p1] = HAIRLINE[i];
  return p0 + ((p1 - p0) * (a - a0)) / (a1 - a0);
}

/** Base ceñida al cráneo: corta en los lados y con más cuerpo arriba. */
function scalp() {
  const columns = 60, rings = 9;
  const points: number[] = [], index: number[] = [];
  for (let j = 0; j <= rings + 1; j++) {
    for (let i = 0; i <= columns; i++) {
      const azimuth = -180 + (360 * i) / columns;
      const polar = hairline(azimuth) * Math.min(j / rings, 1);
      const body = 0.342 + 0.026 * THREE.MathUtils.smoothstep(75 - polar, 0, 60);
      // El último anillo se mete bajo la piel para cerrar el borde.
      points.push(...around(azimuth, polar, j > rings ? 0.31 : body).toArray());
    }
  }
  const row = columns + 1;
  for (let j = 0; j <= rings; j++) {
    for (let i = 0; i < columns; i++) {
      const a = j * row + i, b = a + row;
      index.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.setIndex(index);
  return geometry;
}

type Spot = [azimuth: number, polar: number, radius: number];

/** Mechón: tubo aplanado que se afila hacia la punta y sigue una curva sobre la cabeza. */
function lock(from: Spot, through: Spot, to: Spot, width: number, thickness: number) {
  const curve = new THREE.QuadraticBezierCurve3(around(...from), around(...through), around(...to));
  const steps = 7, sides = 6;
  const points: number[] = [], index: number[] = [];
  const out = new THREE.Vector3(), across = new THREE.Vector3(), tangent = new THREE.Vector3();
  for (let j = 0; j <= steps; j++) {
    const t = j / steps;
    const center = curve.getPoint(t);
    curve.getTangent(t, tangent);
    across.crossVectors(tangent, out.copy(center).normalize()).normalize();
    out.crossVectors(across, tangent).normalize();
    const taper = Math.sqrt(Math.max(0, 1 - t ** 2.6)) * (0.72 + 0.28 * Math.sin(Math.PI * Math.min(t * 1.6, 1)));
    for (let i = 0; i < sides; i++) {
      const angle = (i / sides) * Math.PI * 2;
      const point = center.clone()
        .addScaledVector(across, Math.cos(angle) * width * taper)
        .addScaledVector(out, Math.sin(angle) * thickness * taper);
      points.push(point.x, point.y, point.z);
    }
  }
  for (let j = 0; j < steps; j++) {
    for (let i = 0; i < sides; i++) {
      const a = j * sides + i, b = j * sides + ((i + 1) % sides);
      index.push(a, a + sides, b, b, a + sides, b + sides);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.setIndex(index);
  return geometry;
}

/** Peinado hacia arriba y a un lado. Dos tonos para que los mechones se distingan. */
export function createHair() {
  const base: THREE.BufferGeometry[] = [scalp()];
  const light: THREE.BufferGeometry[] = [];
  // Fleco: nace en la frente, sube y cae hacia la derecha de la imagen.
  [-44, -29, -14, 1, 16, 31, 45].forEach((azimuth, i) => {
    const lift = 0.485 - Math.abs(azimuth + 4) * 0.0014 - (i % 2) * 0.012;
    (i % 2 ? light : base).push(
      lock([azimuth, 55, 0.335], [azimuth - 2, 46, lift + 0.03], [azimuth + 26, 27, lift], 0.058, 0.044),
    );
  });
  // Segunda fila, por detrás del fleco.
  [-75, -45, -15, 15, 45, 72].forEach((azimuth, i) => {
    (i % 2 ? base : light).push(
      lock([azimuth, 44, 0.35], [azimuth + 4, 32, 0.475], [azimuth + 50, 18, 0.44], 0.068, 0.042),
    );
  });
  // Coronilla y nuca: caen pegados a la cabeza.
  [-150, -115, -80, 85, 120, 155, 190].forEach((azimuth, i) => {
    (i % 2 ? light : base).push(
      lock([azimuth - 25, 12, 0.36], [azimuth - 8, 38, 0.43], [azimuth + 6, 72, 0.355], 0.08, 0.03),
    );
  });
  const join = (parts: THREE.BufferGeometry[]) => {
    const merged = mergeGeometries(parts)!;
    parts.forEach((part) => part.dispose());
    merged.computeVertexNormals();
    return merged;
  };
  return { base: join(base), light: join(light) };
}
