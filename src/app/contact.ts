import { confetti } from './confetti';

const PUBLIC_KEY = 'G8rbfsBtHKz9un_zw';
const SERVICE_ID = 'service_w6go0rb';
const TEMPLATE_ID = 'template_bvkb7fl';

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

function messageFor(field: Field): string {
  if (field.validity.valid) return '';
  if (field.validity.valueMissing) {
    return field instanceof HTMLSelectElement ? 'Selecciona una opción.' : 'Este campo es obligatorio.';
  }
  return 'Ingresa un correo válido, por ejemplo nombre@correo.com.';
}

export function setupContactForm(root: HTMLElement, signal: AbortSignal) {
  const form = root.querySelector<HTMLFormElement>('[data-contact-form]');
  if (!form) return;
  const status = form.querySelector<HTMLElement>('[data-form-status]')!;
  const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const fields = [...form.querySelectorAll<Field>('input, select, textarea')];

  form.noValidate = true; // Sin JS se conserva la validación nativa del navegador.

  const paint = (field: Field) => {
    const message = messageFor(field);
    const slot = form.querySelector<HTMLElement>(`#${field.id}-error`);
    if (slot) slot.textContent = message;
    field.setAttribute('aria-invalid', String(Boolean(message)));
    return !message;
  };

  for (const field of fields) {
    field.addEventListener('blur', () => field.value && paint(field), { signal });
    field.addEventListener(
      'input',
      () => field.getAttribute('aria-invalid') === 'true' && paint(field),
      { signal },
    );
  }

  form.addEventListener(
    'submit',
    async (event) => {
      event.preventDefault();
      if (submit.disabled) return;
      const invalid = fields.filter((field) => !paint(field));
      if (invalid.length) {
        invalid[0].focus();
        return;
      }
      const params = Object.fromEntries(new FormData(form)) as Record<string, string>;
      submit.disabled = true;
      status.dataset.state = 'sending';
      status.textContent = 'Enviando…';
      try {
        const { send } = await import('@emailjs/browser');
        await send(SERVICE_ID, TEMPLATE_ID, params, { publicKey: PUBLIC_KEY });
        form.reset();
        status.dataset.state = 'ok';
        status.textContent = 'Mensaje enviado. Te responderé lo antes posible.';
      } catch {
        status.dataset.state = 'error';
        status.textContent = 'No se pudo enviar el mensaje. Intenta de nuevo o escríbeme a omarsolisdev@gmail.com.';
      } finally {
        submit.disabled = false;
      }
      // Fuera del try: un fallo del confeti no debe anunciarse como error de envío.
      if (status.dataset.state === 'ok' && !signal.aborted) confetti(submit);
    },
    { signal },
  );
}
