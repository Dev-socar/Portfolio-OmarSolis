import barba from '@barba/core';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { setupContactForm } from './contact';
import { reducedMotion } from './env';

gsap.registerPlugin(ScrollTrigger);

type View = (root: HTMLElement, signal: AbortSignal) => void;

/** Descubre las capturas al entrar en pantalla. Se usa en portada y fichas. */
function revealMedia(root: HTMLElement) {
  root.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => {
    gsap.from(el, {
      clipPath: 'inset(0% 0% 100% 0%)',
      duration: 0.9,
      ease: 'power3.inOut',
      clearProps: 'clipPath',
      scrollTrigger: { trigger: el, start: 'top 88%', once: true },
    });
  });
}

function revealTitle(root: HTMLElement) {
  const lines = root.querySelectorAll('[data-line] > span');
  if (lines.length) {
    gsap.from(lines, { yPercent: 110, duration: 0.9, ease: 'power4.out', stagger: 0.08, clearProps: 'transform' });
  }
}

const home: View = (root, signal) => {
  setupContactForm(root, signal);
  if (reducedMotion()) return;
  revealTitle(root);
  revealMedia(root);
};

/** Al tocar el final de la ficha se dispara la transición normal hacia la siguiente. */
function continueToNext(root: HTMLElement, signal: AbortSignal) {
  const runway = root.querySelector<HTMLElement>('[data-runway]');
  const href = root.querySelector<HTMLAnchorElement>('[data-next-link]')?.href;
  if (!runway || !href) return;
  barba.prefetch(href);

  let left = false;
  const check = () => {
    if (left || signal.aborted || runway.getBoundingClientRect().bottom > innerHeight + 2) return;
    if (barba.transitions.isRunning) {
      setTimeout(check, 80);
      return;
    }
    left = true;
    void barba.go(href, 'barba');
  };
  addEventListener('scroll', check, { signal, passive: true });
}

const project: View = (root, signal) => {
  continueToNext(root, signal);
  if (reducedMotion()) return;
  revealTitle(root);
  revealMedia(root);
};

const about: View = (root) => {
  if (!reducedMotion()) revealTitle(root);
};

/** Índice: la captura sigue al puntero sobre las filas que tienen preview. */
const projects: View = (root, signal) => {
  if (!reducedMotion()) revealTitle(root);
  const float = root.querySelector<HTMLElement>('[data-float]');
  const image = float?.querySelector('img');
  if (!float || !image || !matchMedia('(hover: hover) and (min-width: 1024px)').matches) return;

  const duration = reducedMotion() ? 0 : 0.45;
  const x = gsap.quickTo(float, 'x', { duration, ease: 'power3.out' });
  const y = gsap.quickTo(float, 'y', { duration, ease: 'power3.out' });

  root.querySelectorAll<HTMLElement>('[data-row]').forEach((row) => {
    row.addEventListener(
      'pointerenter',
      () => {
        const src = row.dataset.preview;
        if (src) image.src = src;
        gsap.to(float, { autoAlpha: src ? 1 : 0, duration: 0.2, overwrite: 'auto' });
      },
      { signal },
    );
  });
  const list = root.querySelector<HTMLElement>('[data-list]');
  list?.addEventListener(
    'pointermove',
    (event) => {
      x(Math.min(event.clientX + 28, innerWidth - float.offsetWidth - 24));
      y(Math.min(Math.max(event.clientY - float.offsetHeight / 2, 16), innerHeight - float.offsetHeight - 16));
    },
    { signal },
  );
  list?.addEventListener('pointerleave', () => gsap.to(float, { autoAlpha: 0, duration: 0.2, overwrite: 'auto' }), { signal });
};

const views: Record<string, View> = { home, projects, project, about };

let unmount: (() => void) | undefined;

/**
 * Un solo view montado a la vez. AbortController retira los listeners y
 * gsap.context revierte tweens y ScrollTriggers, de modo que nada se duplica.
 */
export function mountView(root: HTMLElement) {
  unmountView();
  const controller = new AbortController();
  const context = gsap.context(() => views[root.dataset.barbaNamespace ?? '']?.(root, controller.signal), root);
  unmount = () => {
    controller.abort();
    context.revert();
  };
}

export function unmountView() {
  unmount?.();
  unmount = undefined;
}

export const refreshScroll = () => ScrollTrigger.refresh();
