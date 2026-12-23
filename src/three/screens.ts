import * as THREE from 'three';

const SKY = '#7db4ff';
const CHALK = '#f2f5fc';
const CARD = '#f5d000';
const BACK = '#080d26';

function surface(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const context = canvas.getContext('2d')!;
  return { context, texture, material: new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }) };
}

/** Monitores: grid con un wireframe girando y un editor de código. Se repintan a 15 fps. */
export function createScreens() {
  const main = surface(640, 360);
  const side = surface(240, 400);

  const solid = new THREE.TorusKnotGeometry(0.62, 0.2, 48, 5);
  const wire = new THREE.WireframeGeometry(solid);
  const points = wire.getAttribute('position').array.slice() as Float32Array;
  solid.dispose();
  wire.dispose();

  // Longitudes de línea fijas para que el "código" no cambie al desplazarse.
  const code = Array.from({ length: 46 }, (_, i) => ({
    indent: [0, 1, 1, 2, 2, 3, 2, 1, 0][i % 9],
    width: 40 + ((i * 53) % 96),
    color: i % 7 === 0 ? CARD : i % 3 === 0 ? SKY : CHALK,
  }));

  let last = -1;
  function draw(time: number) {
    if (last >= 0 && time - last < 1 / 15) return;
    last = time;

    const m = main.context;
    m.fillStyle = BACK;
    m.fillRect(0, 0, 640, 360);
    m.lineWidth = 1;
    m.strokeStyle = 'rgba(125,180,255,.24)';
    m.beginPath();
    for (let x = 0; x <= 640; x += 32) { m.moveTo(x, 0); m.lineTo(x, 360); }
    for (let y = 8; y <= 360; y += 32) { m.moveTo(0, y); m.lineTo(640, y); }
    m.stroke();

    const cy = Math.cos(time * 0.5), sy = Math.sin(time * 0.5);
    const cx = Math.cos(time * 0.3), sx = Math.sin(time * 0.3);
    m.strokeStyle = CHALK;
    m.lineWidth = 1.4;
    m.beginPath();
    for (let i = 0; i < points.length; i += 3) {
      const x = points[i] * cy + points[i + 2] * sy;
      const z = points[i + 2] * cy - points[i] * sy;
      const y = points[i + 1] * cx - z * sx;
      const depth = 420 / (3.2 + points[i + 1] * sx + z * cx);
      if (i % 6 === 0) m.moveTo(250 + x * depth, 180 + y * depth);
      else m.lineTo(250 + x * depth, 180 + y * depth);
    }
    m.stroke();

    // Medidor de audio junto al modelo.
    for (let i = 0; i < 8; i++) {
      const level = 0.35 + 0.65 * Math.abs(Math.sin(time * (1.4 + i * 0.23) + i * 1.7));
      const steps = Math.round(level * 12);
      m.fillStyle = steps > 10 ? CARD : SKY;
      m.fillRect(488 + i * 16, 316 - steps * 20, 11, steps * 20);
    }
    main.texture.needsUpdate = true;

    const s = side.context;
    s.fillStyle = BACK;
    s.fillRect(0, 0, 240, 400);
    const offset = (time * 14) % (code.length * 16);
    code.forEach((line, i) => {
      const y = ((i * 16 - offset + code.length * 16) % (code.length * 16)) - 16;
      if (y > 400) return;
      s.fillStyle = line.color;
      s.globalAlpha = 0.85;
      s.fillRect(18 + line.indent * 18, y, line.width, 6);
    });
    s.globalAlpha = 1;
    side.texture.needsUpdate = true;
  }

  draw(0);
  return { main: main.material, side: side.material, draw };
}
