// @barba/core 2.10.3 apunta "types" a una carpeta que no publica; se declara lo que usamos.
declare module '@barba/core' {
  export interface BarbaPage {
    container: HTMLElement;
    html: string;
    namespace: string;
    url: { href: string; path: string; hash?: string };
  }
  export interface BarbaData {
    current: BarbaPage;
    next: BarbaPage;
    trigger: HTMLElement | 'barba' | 'popstate' | 'back' | 'forward';
  }
  type Hook = (data: BarbaData) => void | Promise<unknown>;
  interface Transition {
    name?: string;
    once?: Hook;
    leave?: Hook;
    enter?: Hook;
  }
  const barba: {
    init(options: {
      transitions?: Transition[];
      preventRunning?: boolean;
      timeout?: number;
      prevent?: (args: { el: HTMLElement; href: string }) => boolean;
    }): void;
    go(href: string, trigger?: 'barba'): Promise<void>;
    prefetch(href: string): void;
    transitions: { isRunning: boolean };
    hooks: Record<'before' | 'beforeEnter' | 'afterLeave' | 'after', (cb: Hook) => void>;
    destroy(): void;
  };
  export default barba;
}
