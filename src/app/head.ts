/**
 * Barba solo cambia el contenedor. Todo lo que varía por página dentro de <head>
 * lleva data-head en Layout.astro y aquí se sustituye en bloque:
 * title, description, canonical, Open Graph, Twitter y JSON-LD.
 */
export function syncHead(html: string) {
  const next = new DOMParser().parseFromString(html, 'text/html');
  const incoming = next.head.querySelectorAll('[data-head]');
  if (!incoming.length) return;
  document.head.querySelectorAll('[data-head]').forEach((el) => el.remove());
  incoming.forEach((el) => document.head.append(document.importNode(el, true)));
}
