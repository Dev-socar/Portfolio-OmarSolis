import { reducedMotion } from './env';

const COLORS = ['#f5d000', '#4678ff', '#d8141f', '#7db4ff', '#12267e'];
const LIFE = 3.2;

/** Ráfaga de confeti que sale del elemento indicado. El canvas se retira solo al terminar. */
export function confetti(origin: HTMLElement) {
  if (reducedMotion()) return;
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) return;

  const width = innerWidth;
  const height = innerHeight;
  const ratio = Math.min(devicePixelRatio, 2);
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.dataset.confetti = '';
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:80;pointer-events:none';
  document.body.append(canvas);

  const box = origin.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = Math.min(Math.max(box.top, 0), height);
  const power = Math.min(Math.max(height * 1.5, 900), 1400);
  const pieces = Array.from({ length: width < 768 ? 90 : 150 }, (_, i) => {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
    const speed = power * (0.45 + Math.random() * 0.75);
    return {
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 6 + Math.random() * 6,
      turn: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 14,
      color: COLORS[i % COLORS.length],
      round: i % 4 === 0,
    };
  });

  let previous = performance.now();
  let elapsed = 0;
  const tick = (now: number) => {
    const delta = Math.min(Math.max(now - previous, 0) / 1000, 0.05);
    previous = now;
    elapsed += delta;
    if (elapsed >= LIFE) {
      canvas.remove();
      return;
    }
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);
    context.globalAlpha = Math.min(1, (LIFE - elapsed) / 0.6);
    const drag = Math.exp(-delta * 1.7);
    for (const piece of pieces) {
      piece.vx *= drag;
      piece.vy = piece.vy * drag + 950 * delta;
      piece.x += piece.vx * delta;
      piece.y += piece.vy * delta;
      piece.turn += piece.spin * delta;
      context.setTransform(ratio, 0, 0, ratio, piece.x * ratio, piece.y * ratio);
      context.rotate(piece.turn);
      context.scale(1, Math.cos(piece.turn * 1.6)); // simula el giro del papel
      context.fillStyle = piece.color;
      if (piece.round) {
        context.beginPath();
        context.arc(0, 0, piece.size / 2, 0, Math.PI * 2);
        context.fill();
      } else {
        context.fillRect(-piece.size / 2, -piece.size / 3, piece.size, piece.size / 1.5);
      }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
