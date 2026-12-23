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

/**
 * En móvil Three.js espera a que la página termine de cargar, para no competir por la red
 * con texto, fuentes e imágenes. Mientras tanto se ve el póster (.stage::before).
 */
async function pageSettled() {
  if (!matchMedia('(max-width: 1023px)').matches) return;
  if (document.readyState !== 'complete') {
    await new Promise((resolve) => addEventListener('load', resolve, { once: true }));
  }
  await new Promise<void>((resolve) => {
    if ('requestIdleCallback' in window) requestIdleCallback(() => resolve(), { timeout: 1500 });
    else setTimeout(resolve, 200);
  });
}

async function load() {
  await pageSettled();
  const { createStage } = await import('../three/stage');
  handle = createStage({ host: host(), dark: isDark(), reducedMotion: reducedMotion(), onLost: fallback });
  host().dataset.state = 'ready';
}

export function showStage(view: string, immediate = false) {
  document.documentElement.dataset.stage = view;
  if (view !== 'none' && !handle && host().dataset.state !== 'fallback') {
    loading ??= load().catch(fallback).then(() => {
      // La ruta pudo cambiar mientras se descargaba el módulo.
      handle?.setView(document.documentElement.dataset.stage as StageView, true);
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
