/**
 * Audio que suena al tocar la zona sensible del personaje. Basta con dejar el archivo en
 * src/assets/audio/ con el nombre "toque"; si no existe, el gesto funciona en silencio.
 */
const files = import.meta.glob<string>('../assets/audio/toque.{mp4,m4a,mp3,wav,ogg,webm}', {
  eager: true,
  query: '?url',
  import: 'default',
});
const src = Object.values(files)[0];
const audio = src ? new Audio() : undefined;
if (audio) {
  audio.preload = 'metadata'; // basta para conocer la duración
  audio.src = src;
}

/** Reproduce el audio y devuelve cuánto le queda, para que la cara de sorpresa dure lo mismo. */
export function playTouch(): number {
  if (!audio) return 2.6;
  if (audio.paused) {
    audio.currentTime = 0;
    // El navegador bloquea el sonido hasta el primer clic o tecla en la página.
    audio.play().catch(() => {});
  } // si ya suena, no se encima consigo mismo
  return Number.isFinite(audio.duration) ? Math.max(audio.duration - audio.currentTime, 0.4) : 2.6;
}
