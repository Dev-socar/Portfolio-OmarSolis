import barba, { type BarbaData } from '@barba/core';
import { syncHead } from './head';
import { cover, uncover } from './overlay';
import { setStageTheme, setupStage, showStage } from './stage';
import { setupTheme } from './theme';
import { mountView, refreshScroll, unmountView } from './views';

/**
 * Contrato con Astro:
 * - Layout.astro es el shell: cabecera, escenario 3D y overlay viven fuera de
 *   [data-barba="container"] y persisten entre rutas.
 * - Barba no ejecuta scripts ni carga hojas de estilo de la página entrante. Por eso
 *   todo el CSS está en styles/global.css y todo el JS entra por este archivo.
 *   No uses <script> ni <style> dentro de páginas o componentes.
 */
const scrollByUrl = new Map<string, number>();
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function markCurrentLink() {
  document.querySelectorAll<HTMLAnchorElement>('[data-nav]').forEach((link) => {
    const active = location.pathname.startsWith(new URL(link.href).pathname);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

function placeScroll({ trigger, next }: BarbaData) {
  const isHistory = trigger === 'back' || trigger === 'forward' || trigger === 'popstate';
  // Barba pierde el hash al resolver la respuesta; la barra de direcciones sí lo conserva.
  const target = location.hash ? document.getElementById(location.hash.slice(1)) : null;
  if (isHistory) scrollTo({ top: scrollByUrl.get(next.url.href) ?? 0, behavior: 'instant' });
  else if (target) target.scrollIntoView({ behavior: 'instant' });
  else scrollTo({ top: 0, behavior: 'instant' });
}

const container = () => document.querySelector<HTMLElement>('[data-barba="container"]')!;

setupTheme(setStageTheme);
setupStage();
showStage(container().dataset.stageView ?? 'none', true);

// Enlaces a la página actual (anclas o la misma ruta). Barba los ignora y el navegador
// recargaría o crearía entradas de historial ajenas a Barba: aquí solo se desplaza.
document.addEventListener('click', (event) => {
  if (event.metaKey || event.ctrlKey || event.shiftKey) return;
  const link = (event.target as Element).closest?.<HTMLAnchorElement>('a[href]');
  if (!link || link.target || link.pathname !== location.pathname || link.host !== location.host) return;
  const target = link.hash ? document.getElementById(link.hash.slice(1)) : container();
  if (!target) return;
  event.preventDefault();
  history.replaceState(history.state, '', link.pathname + link.hash);
  if (!link.hash) {
    scrollTo({ top: 0, behavior: reduce() ? 'instant' : 'smooth' });
    return;
  }
  target.scrollIntoView({ behavior: reduce() ? 'instant' : 'smooth' });
  target.focus({ preventScroll: true });
});

barba.init({
  preventRunning: true,
  timeout: 8000,
  transitions: [
    {
      name: 'ecualizador',
      leave: cover,
      enter: ({ next }) => {
        // Con el overlay cerrado: se mueve la cámara y se revela la nueva vista.
        showStage(next.container.dataset.stageView ?? 'none');
      },
    },
  ],
});

barba.hooks.before(({ current }) => {
  // En una ficha nunca se guarda el final: al volver atrás saltaría otra vez.
  const runway = current.container.querySelector<HTMLElement>('[data-runway]');
  const limit = runway ? runway.getBoundingClientRect().top + scrollY - innerHeight : Infinity;
  scrollByUrl.set(current.url.href, Math.max(0, Math.min(scrollY, limit)));
});
barba.hooks.afterLeave(() => unmountView());
barba.hooks.beforeEnter(({ next, current }) => {
  if (!next.html || !current.container) return;
  syncHead(next.html);
});
barba.hooks.after(async (data) => {
  const { container: root } = data.next;
  markCurrentLink();
  placeScroll(data);
  mountView(root);
  refreshScroll();
  // El foco pasa a la vista nueva y el lector de pantalla anuncia su título.
  root.focus({ preventScroll: true });
  document.querySelector('[data-route-status]')!.textContent = document.title;
  await uncover();
});

// Después de init: las fichas precargan la siguiente y necesitan la caché de Barba.
mountView(container());
