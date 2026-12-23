import gsap from 'gsap';
import { reducedMotion } from './env';

/** Transición de ecualizador. Vive fuera del contenedor de Barba, así que nunca se desmonta. */
const root = () => document.querySelector<HTMLElement>('[data-overlay]')!;
/** Solo las visibles: en móvil el CSS deja 5, y el escalonado debe calcularse sobre ellas. */
const bars = () => [...root().querySelectorAll<HTMLElement>('i')].filter((bar) => bar.offsetWidth > 0);

export async function cover() {
  const el = root();
  el.style.visibility = 'visible';
  if (reducedMotion()) {
    gsap.set(bars(), { scaleY: 1 });
    await gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.15 });
    return;
  }
  gsap.set(el, { opacity: 1 });
  const peaks = [0.35, 0.7, 0.5, 0.9, 0.6, 0.8, 0.4, 0.65, 0.3, 0.55];
  await gsap
    .timeline()
    .fromTo(
      bars(),
      { scaleY: 0, transformOrigin: '50% 100%' },
      { scaleY: (i) => peaks[i % peaks.length], duration: 0.28, ease: 'power2.out', stagger: 0.012 },
    )
    .to(bars(), { scaleY: 1.01, duration: 0.3, ease: 'power3.inOut' });
}

export async function uncover() {
  const el = root();
  if (reducedMotion()) {
    await gsap.to(el, { opacity: 0, duration: 0.15 });
  } else {
    await gsap.to(bars(), {
      scaleY: 0,
      transformOrigin: '50% 0%',
      duration: 0.55,
      ease: 'power3.inOut',
      stagger: { each: 0.025, from: 'center' },
    });
  }
  el.style.visibility = 'hidden';
}
