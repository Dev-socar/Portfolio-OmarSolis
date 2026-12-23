import * as THREE from 'three';

export const palette = {
  ink: 0x0c1230,
  chalk: 0xf2f5fc,
  card: 0xf5d000,
  wood: 0xd9c9a6,
  hem: 0x12267e,
  denim: 0x1b2657,
  skin: 0xdca57c,
  stubble: 0xb27d5b,
  hair: 0x211c1b,
  hairLight: 0x322a28,
  steel: 0x8d9b95,
};

/** Fábrica de piezas low-poly. Reutiliza un material por color. */
export class Kit {
  private readonly materials = new Map<string, THREE.MeshStandardMaterial>();

  material(color: number, options: { glow?: number; metal?: boolean } = {}) {
    const key = `${color}|${options.glow ?? 0}|${options.metal ?? false}`;
    let material = this.materials.get(key);
    if (!material) {
      material = new THREE.MeshStandardMaterial({
        color,
        flatShading: true,
        roughness: options.metal ? 0.35 : 0.85,
        metalness: options.metal ? 0.35 : 0,
        emissive: options.glow ? color : 0x000000,
        emissiveIntensity: options.glow ?? 0,
      });
      this.materials.set(key, material);
    }
    return material;
  }

  mesh(
    geometry: THREE.BufferGeometry,
    material: THREE.Material | number,
    position: [number, number, number] = [0, 0, 0],
    rotation: [number, number, number] = [0, 0, 0],
  ) {
    const mesh = new THREE.Mesh(geometry, typeof material === 'number' ? this.material(material) : material);
    mesh.position.set(...position);
    mesh.rotation.set(...rotation);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  box(size: [number, number, number], color: THREE.Material | number, position?: [number, number, number], rotation?: [number, number, number]) {
    return this.mesh(new THREE.BoxGeometry(...size), color, position, rotation);
  }

  cylinder(top: number, bottom: number, height: number, sides: number, color: THREE.Material | number, position?: [number, number, number], rotation?: [number, number, number]) {
    return this.mesh(new THREE.CylinderGeometry(top, bottom, height, sides), color, position, rotation);
  }
}

/** Libera geometrías, materiales, texturas y shadow maps de todo el árbol. */
export function disposeTree(root: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  root.traverse((object) => {
    if (object instanceof THREE.Mesh || object instanceof THREE.LineSegments) {
      geometries.add(object.geometry);
      for (const material of [object.material].flat()) materials.add(material);
    }
    if (object instanceof THREE.InstancedMesh) object.dispose();
    if (object instanceof THREE.Light) object.dispose();
  });
  for (const material of materials) {
    for (const value of Object.values(material)) {
      if (value instanceof THREE.Texture) value.dispose();
    }
    material.dispose();
  }
  geometries.forEach((geometry) => geometry.dispose());
  root.clear();
}
