import { isDark, reducedMotion } from './env';
import type { StageHandle, StageView } from '../three/stage';

/**
 * Puente entre el router y Three.js. El canvas es persistente: al navegar cambia
 * el encuadre, y en las fichas (data-stage="none") se pausa sin destruirse.
 */
let handle: StageHandle | undefined;
let loading: Promise<void> | undefined;

const host = () => document.querySelector<HTMLElement>('[data-stage-host]')!;

function fallback() {
  handle?.dispose();
  handle = undefined;
  host().dataset.state = 'fallback';
}

const INTENT = ['pointerdown', 'pointermove', 'touchstart', 'wheel', 'keydown'] as const;

/**
 * Three.js y la GPU cuestan demasiado para la carga inicial: hasta la primera interacción
 * se ve el póster de la vista (.stage::before), que repite el mismo encuadre.
 */
const firstIntent = new Promise<void>((resolve) => {
  const go = () => {
    INTENT.forEach((type) => removeEventListener(type, go));
    resolve();
  };
  INTENT.forEach((type) => addEventListener(type, go, { passive: true }));
});

/** Cede el hilo principal para que el toque o el scroll en curso no se traben. */
const breathe = () =>
  new Promise<void>((resolve) => {
    if ('requestIdleCallback' in window) requestIdleCallback(() => resolve(), { timeout: 600 });
    else setTimeout(resolve, 50);
  });

async function load() {
  await firstIntent;
  const { createStage } = await import('../three/stage');
  await breathe();
  handle = createStage({ host: host(), dark: isDark(), reducedMotion: reducedMotion(), onLost: fallback });
  await handle.warmUp();
}

export function showStage(view: string, immediate = false) {
  document.documentElement.dataset.stage = view;
  if (view !== 'none' && !handle && host().dataset.state !== 'fallback') {
    loading ??= load().catch(fallback).then(() => {
      // La ruta pudo cambiar mientras se descargaba el módulo.
      handle?.setView(document.documentElement.dataset.stage as StageView, true);
      if (handle) host().dataset.state = 'ready';
    });
    return;
  }
  handle?.setView(view as StageView, immediate);
}

export const setStageTheme = (dark: boolean, immediate: boolean) => handle?.setTheme(dark, immediate);

export function setupStage() {
  host().addEventListener('click', (event) => {
    const target = event.target as HTMLElement;
    if (target.closest('[data-kick]')) handle?.kick();
    else if (target.closest('[data-greet]')) handle?.greet();
  });
  // Al salir del sitio se libera la GPU; si la página queda en bfcache se conserva.
  addEventListener('pagehide', (event) => {
    if (!event.persisted) handle?.dispose();
  });
}
