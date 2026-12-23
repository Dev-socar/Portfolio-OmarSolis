import * as THREE from 'three';
import { palette } from './kit';

/** Icosaedro truncado: 12 pentágonos oscuros y 20 hexágonos claros, como el balón clásico. */
export function createBall(radius: number) {
  const base = new THREE.IcosahedronGeometry(1, 0);
  const attribute = base.getAttribute('position');
  const faces: THREE.Vector3[][] = [];
  const corners: THREE.Vector3[] = [];
  for (let i = 0; i < attribute.count; i += 3) {
    faces.push(
      [0, 1, 2].map((offset) => {
        const point = new THREE.Vector3().fromBufferAttribute(attribute, i + offset);
        const known = corners.find((corner) => corner.distanceTo(point) < 1e-4);
        if (!known) corners.push(point);
        return known ?? point;
      }),
    );
  }
  base.dispose();

  const positions: number[] = [];
  const colors: number[] = [];
  const fan = (ring: THREE.Vector3[], color: THREE.Color) => {
    const center = ring.reduce((sum, p) => sum.add(p), new THREE.Vector3()).normalize().multiplyScalar(radius);
    ring.forEach((point, i) => {
      const a = point.clone().normalize().multiplyScalar(radius);
      const b = ring[(i + 1) % ring.length].clone().normalize().multiplyScalar(radius);
      const outward = b.clone().sub(a).cross(center.clone().sub(a)).dot(center) > 0;
      for (const p of outward ? [a, b, center] : [b, a, center]) {
        positions.push(p.x, p.y, p.z);
        colors.push(color.r, color.g, color.b);
      }
    });
  };
  const third = (from: THREE.Vector3, to: THREE.Vector3) => from.clone().lerp(to, 1 / 3);

  const light = new THREE.Color(palette.chalk);
  const dark = new THREE.Color(palette.ink);
  for (const [a, b, c] of faces) fan([third(a, b), third(b, a), third(b, c), third(c, b), third(c, a), third(a, c)], light);
  for (const corner of corners) {
    const around = corners.filter((other) => other !== corner && other.distanceTo(corner) < 1.1);
    const axisX = around[0].clone().projectOnPlane(corner).normalize();
    const axisY = corner.clone().cross(axisX);
    around.sort((p, q) => Math.atan2(p.dot(axisY), p.dot(axisX)) - Math.atan2(q.dot(axisY), q.dot(axisX)));
    fan(around.map((other) => third(corner, other)), dark);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const ball = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.7 }),
  );
  ball.castShadow = true;
  return ball;
}
