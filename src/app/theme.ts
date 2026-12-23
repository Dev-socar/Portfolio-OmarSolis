import { isDark, reducedMotion } from './env';

/**
 * El tema inicial lo fija un script en línea en Layout.astro, antes del primer pintado.
 * Al cambiarlo, el tema nuevo se abre en círculo desde el interruptor (View Transitions).
 */
export function setupTheme(onChange: (dark: boolean, immediate: boolean) => void) {
  const button = document.querySelector<HTMLButtonElement>('[data-theme-toggle]');
  if (!button) return;
  const html = document.documentElement;
  const sync = () => button.setAttribute('aria-checked', String(isDark()));
  sync();

  const apply = (immediate: boolean) => {
    const dark = html.classList.toggle('dark');
    try {
      localStorage.setItem('theme-choice', dark ? 'dark' : 'light');
    } catch {
      /* almacenamiento bloqueado: el cambio dura esta visita */
    }
    sync();
    onChange(dark, immediate);
  };

  let running = false;
  button.addEventListener('click', async () => {
    if (running) return;
    if (!document.startViewTransition || reducedMotion()) return apply(false);

    running = true;
    html.classList.add('theme-switching');
    const box = button.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const transition = document.startViewTransition(() => apply(true));
    try {
      await transition.ready;
      html.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 750, easing: 'cubic-bezier(.65,0,.25,1)', pseudoElement: '::view-transition-new(root)' },
      );
      await transition.finished;
    } catch {
      /* el navegador omitió la transición: el tema ya quedó aplicado */
    } finally {
      html.classList.remove('theme-switching');
      running = false;
    }
  });
}
