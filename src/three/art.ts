import * as THREE from 'three';
import type { Album } from '../data/albums';

function paint(width: number, height: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d')!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

const RED = '#d8141f';
const BLUE = '#12267e';
const LINE = '#3d060b';

/** Telaraña: radios desde un centro y arcos que cuelgan entre ellos. */
function web(c: CanvasRenderingContext2D, x: number, y: number, reach: number, spokes: number, step: number) {
  c.strokeStyle = LINE;
  c.lineWidth = 3;
  const point = (i: number, r: number): [number, number] => {
    const angle = (i / spokes) * Math.PI * 2;
    return [x + Math.cos(angle) * r, y + Math.sin(angle) * r];
  };
  c.beginPath();
  for (let i = 0; i < spokes; i++) {
    c.moveTo(x, y);
    c.lineTo(...point(i, reach));
    for (let r = step; r < reach; r += step) {
      c.moveTo(...point(i, r));
      c.quadraticCurveTo(...point(i + 0.5, r * 0.86), ...point(i + 1, r));
    }
  }
  c.stroke();
}

/** Frente de la playera: rojo con telaraña, costados azules y araña al pecho. */
export function createSuitTextures() {
  const torso = paint(1024, 384, (c) => {
    c.fillStyle = RED;
    c.fillRect(0, 0, 1024, 384);
    web(c, 512, 150, 620, 24, 44);
    // Costados azules que se abren hacia la cintura
    c.fillStyle = BLUE;
    for (const side of [-1, 1]) {
      c.beginPath();
      c.moveTo(512 + side * 235, 40);
      c.quadraticCurveTo(512 + side * 150, 210, 512 + side * 165, 384);
      c.lineTo(512 + side * 350, 384);
      c.lineTo(512 + side * 330, 40);
      c.fill();
    }
    // Araña
    c.fillStyle = '#0a0d1c';
    c.strokeStyle = '#0a0d1c';
    c.lineWidth = 9;
    c.lineJoin = 'round';
    c.beginPath();
    c.ellipse(512, 148, 13, 17, 0, 0, 7);
    c.ellipse(512, 190, 17, 32, 0, 0, 7);
    c.fill();
    for (const side of [-1, 1]) {
      for (const [x1, y1, x2, y2] of [[38, 128, 52, 84], [54, 150, 84, 118], [54, 186, 80, 226], [36, 206, 50, 268]]) {
        c.beginPath();
        c.moveTo(512, 164);
        c.lineTo(512 + side * x1, y1);
        c.lineTo(512 + side * x2, y2);
        c.stroke();
      }
    }
  });
  const sleeve = paint(256, 256, (c) => {
    c.fillStyle = RED;
    c.fillRect(0, 0, 256, 256);
    c.strokeStyle = LINE;
    c.lineWidth = 3;
    c.beginPath();
    for (let i = 0; i <= 8; i++) {
      c.moveTo(i * 32, 0);
      c.lineTo(i * 32, 256);
      for (let y = 20; y < 256; y += 42) {
        c.moveTo(i * 32, y);
        c.quadraticCurveTo(i * 32 + 16, y + 14, i * 32 + 32, y);
      }
    }
    c.stroke();
  });
  return { torso, sleeve };
}

const motifs: Record<Album['motif'], (c: CanvasRenderingContext2D) => void> = {
  vessel(c) {
    c.fillStyle = '#bcd6e6'; c.fillRect(0, 0, 256, 256);
    c.fillStyle = '#f3efe4'; c.beginPath(); c.arc(128, 92, 62, 0, 7); c.fill();
    c.fillStyle = '#2b3442';
    for (const x of [92, 140]) { c.fillRect(x, 92, 24, 90); c.beginPath(); c.arc(x + 12, 76, 14, 0, 7); c.fill(); }
  },
  blurryface(c) {
    c.fillStyle = '#efe9e1'; c.fillRect(0, 0, 256, 256);
    const colors = ['#d3202a', '#111111', '#7d8790'];
    for (let i = 0; i < 9; i++) {
      const x = 48 + (i % 3) * 80, y = 36 + Math.floor(i / 3) * 62;
      c.strokeStyle = colors[i % 3]; c.lineWidth = 7;
      for (const r of [25, 13]) { c.beginPath(); c.arc(x, y, r, i, i + 5.2); c.stroke(); }
    }
  },
  trench(c) {
    c.fillStyle = '#2c3326'; c.fillRect(0, 0, 256, 256);
    c.fillStyle = '#4b543d'; c.beginPath(); c.moveTo(0, 196); c.lineTo(70, 60); c.lineTo(128, 196); c.lineTo(196, 40); c.lineTo(256, 196); c.fill();
    c.strokeStyle = '#fce300'; c.lineWidth = 15; c.beginPath(); c.moveTo(36, 78); c.lineTo(128, 132); c.lineTo(220, 78); c.stroke();
  },
  scaled(c) {
    c.fillStyle = '#ff8fc0'; c.fillRect(0, 0, 256, 256);
    c.fillStyle = '#39c6e8';
    for (let row = 0; row < 4; row++) for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(i * 52 + (row % 2) * 26, 40 + row * 46, 24, 0, Math.PI); c.fill(); }
    c.fillStyle = '#fff27a'; c.beginPath(); c.arc(192, 44, 22, 0, 7); c.fill();
  },
  clancy(c) {
    c.fillStyle = '#c3161c'; c.fillRect(0, 0, 256, 256);
    c.strokeStyle = '#fce300'; c.lineWidth = 20;
    for (const x of [-20, 50, 120]) { c.beginPath(); c.moveTo(x, 200); c.lineTo(x + 170, -10); c.stroke(); }
    c.fillStyle = '#111111'; c.beginPath(); c.arc(128, 104, 42, 0, 7); c.fill();
  },
  breach(c) {
    c.fillStyle = '#111114'; c.fillRect(0, 0, 256, 256);
    c.fillStyle = '#e8262c'; c.beginPath();
    [[118, 0], [150, 0], [124, 62], [166, 86], [118, 196], [96, 196], [126, 104], [86, 78]].forEach(([x, y]) => c.lineTo(x, y)); c.fill();
  },
};

export function createPoster(album: Album) {
  if (album.cover) {
    const texture = new THREE.TextureLoader().load(album.cover);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }
  return paint(256, 256, (c) => {
    motifs[album.motif](c);
    c.fillStyle = '#0b0e1a';
    c.fillRect(0, 198, 256, 58);
    c.fillStyle = '#f0f3fa';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '800 36px "Archivo Variable", sans-serif';
    c.fillText(album.title, 128, 229, 236);
  });
}
