import { playTouch } from './voice';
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

async function load() {
  const { createStage } = await import('../three/stage');
  handle = createStage({ host: host(), dark: isDark(), reducedMotion: reducedMotion(), onLost: fallback, onTouch: playTouch });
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
