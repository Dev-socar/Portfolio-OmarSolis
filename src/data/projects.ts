export interface ProjectScreenshot {
  src: string; // Ruta local en /public/projects/<slug>/...
  alt: string;
  viewport: 'desktop' | 'mobile';
  caption?: string;
}

export interface ProjectItem {
  slug: string;
  title: string;
  role: 'Frontend' | 'FullStack';
  summary: string;
  year: string;
  location?: string;
  stack: string[];
  liveUrl?: string;
  hasPreview: boolean; // false => solo ficha/información técnica, sin iframe ni huecos
  screenshots?: ProjectScreenshot[]; // Requerido si hasPreview === true
  highlights: string[];
  architectureNotes: string;
  nextSlug: string; // Para el encadenado circular en Barba.js
}

/**
 * Misma forma que ProjectItem, pero hace cumplir en compilación la regla
 * "screenshots es requerido si hasPreview === true" (y prohibido si es false).
 */
type CheckedProject = ProjectItem &
  (
    | { hasPreview: true; screenshots: [ProjectScreenshot, ...ProjectScreenshot[]] }
    | { hasPreview: false; screenshots?: never }
  );

const shots = (
  slug: string,
  home: string,
  inner?: string,
): [ProjectScreenshot, ...ProjectScreenshot[]] => {
  const base = `/projects/${slug}`;
  const list: [ProjectScreenshot, ...ProjectScreenshot[]] = [
    { src: `${base}/desktop.webp`, alt: `${home}, en escritorio`, viewport: 'desktop' },
    { src: `${base}/mobile.webp`, alt: `${home}, en móvil`, viewport: 'mobile' },
  ];
  if (inner) list.push({ src: `${base}/desktop-2.webp`, alt: inner, viewport: 'desktop' });
  return list;
};

const items = [
  {
    slug: 'rh-experience-app',
    title: 'RH Experience App',
    role: 'FullStack',
    summary: 'Aplicación web para reservar los tours de Grupo RH, del tipo de pasajero a la confirmación.',
    year: '2026',
    location: 'Mérida, Yucatán',
    stack: ['Vue', 'Pinia', 'Vite', 'Tailwind CSS', 'PHP', 'MySQL'],
    liveUrl: 'https://app-rhexperience.gruporh.mx',
    hasPreview: true,
    screenshots: shots('rh-experience-app', 'Primer paso de la reservación en RH Experience App'),
    highlights: [
      'Reservación guiada en siete pasos: tipo de pasajero, inscripción, fecha, asientos, pasajeros, documentación y confirmación.',
      'Seis tipos de inscripción, cada uno con sus propias condiciones y costo.',
      'Acceso con cuenta de usuario.',
    ],
    architectureNotes:
      'Aplicación de una sola página en Vue, compilada con Vite. Pinia guarda el estado compartido entre los pasos de la reservación; PHP y MySQL se encargan del servidor y los datos.',
    nextSlug: 'gran-verona',
  },
  {
    slug: 'gran-verona',
    title: 'Gran Verona',
    role: 'Frontend',
    summary: 'Sitio de un desarrollo residencial en Tixpéhual, Yucatán, inspirado en la ciudad italiana de Verona.',
    year: '2026',
    location: 'Tixpéhual, Yucatán',
    stack: ['Astro', 'Vue', 'Tailwind CSS', 'GSAP'],
    liveUrl: 'https://granverona.mx/',
    hasPreview: true,
    screenshots: shots('gran-verona', 'Portada de Gran Verona', 'Sección interior de Gran Verona'),
    highlights: [
      'Dirección visual propia, con arcos y tipografía a gran escala.',
      'Recorrido por infraestructura, amenidades, casas y ubicación.',
      'Contenido en español e inglés.',
    ],
    architectureNotes:
      'Astro entrega las páginas como HTML y Vue se reserva para los componentes con interacción. Las animaciones están hechas con GSAP.',
    nextSlug: 'erre-recubrimientos',
  },
  {
    slug: 'erre-recubrimientos',
    title: 'ERRE Recubrimientos',
    role: 'Frontend',
    summary: 'Sitio para una empresa de pintura, impermeabilización y recubrimientos industriales.',
    year: '2026',
    location: 'Mérida, Yucatán',
    stack: ['Astro', 'TypeScript', 'Resend', 'Tailwind CSS', 'GSAP'],
    liveUrl: 'https://errerecubrimientos.com',
    hasPreview: true,
    screenshots: shots('erre-recubrimientos', 'Portada de ERRE Recubrimientos', 'Sección interior de ERRE Recubrimientos'),
    highlights: [
      'Servicios, trabajos realizados y testimonios en un solo recorrido.',
      'Contacto por formulario y por WhatsApp.',
    ],
    architectureNotes:
      'Sitio en Astro con TypeScript. El correo se envía con Resend y las animaciones usan GSAP.',
    nextSlug: 'grupo-rh',
  },
  {
    slug: 'grupo-rh',
    title: 'Grupo RH',
    role: 'Frontend',
    summary: 'Sitio corporativo de una empresa de desarrollo inmobiliario en Mérida.',
    year: '2026',
    location: 'Mérida, Yucatán',
    stack: ['Astro', 'Vue', 'Tailwind CSS', 'GSAP'],
    liveUrl: 'https://gruporh.mx/',
    hasPreview: true,
    screenshots: shots('grupo-rh', 'Portada de Grupo RH', 'Sección interior de Grupo RH'),
    highlights: [
      'Reúne en un solo lugar todos los desarrollos de la empresa.',
      'Blog con noticias de los proyectos.',
      'Contenido en español e inglés.',
    ],
    architectureNotes:
      'Astro entrega el contenido como HTML, Vue cubre las partes interactivas y GSAP las animaciones.',
    nextSlug: 'rhevo-fractionals',
  },
  {
    slug: 'rhevo-fractionals',
    title: 'RHEVO Fractionals',
    role: 'Frontend',
    summary: 'Sitio de venta de departamentos fraccionales frente al mar en Santa Clara.',
    year: '2026',
    location: 'Santa Clara, Yucatán',
    stack: ['Astro', 'Vue', 'Tailwind CSS', 'GSAP'],
    liveUrl: 'https://www.rhevofractionals.com/',
    hasPreview: true,
    screenshots: shots('rhevo-fractionals', 'Portada de RHEVO Fractionals', 'Sección interior de RHEVO Fractionals'),
    highlights: [
      'Explica paso a paso cómo funciona la compra fraccional.',
      'Departamentos, amenidades y ubicación en un mismo recorrido.',
      'Contenido en español e inglés.',
    ],
    architectureNotes:
      'Mismo enfoque que los demás sitios de Grupo RH: Astro para el contenido, Vue para lo interactivo y GSAP para el movimiento.',
    nextSlug: 'rh-experience',
  },
  {
    slug: 'rh-experience',
    title: 'RH Experience',
    role: 'Frontend',
    summary: 'Sitio del tour de Grupo RH por los cenotes, la cultura y la naturaleza de Yucatán.',
    year: '2026',
    location: 'Mérida, Yucatán',
    stack: ['Astro', 'Vue', 'Tailwind CSS', 'GSAP'],
    liveUrl: 'https://rhexperience.mx',
    hasPreview: true,
    screenshots: shots('rh-experience', 'Portada de RH Experience', 'Sección interior de RH Experience'),
    highlights: [
      'Portada en video con control para pausarlo.',
      'Recorrido, galería, blog y preguntas frecuentes.',
      'Contenido en español e inglés.',
    ],
    architectureNotes:
      'Sitio en Astro con componentes de Vue y animaciones en GSAP. Presenta el tour; la reservación ocurre aparte, en RH Experience App.',
    nextSlug: 'playa-clara',
  },
  {
    slug: 'playa-clara',
    title: 'Playa Clara',
    role: 'Frontend',
    summary: 'Sitio de terrenos en venta cerca del mar, en la Costa Esmeralda de Yucatán.',
    year: '2026',
    location: 'Santa Clara, Yucatán',
    stack: ['Astro', 'Vue', 'Tailwind CSS'],
    liveUrl: 'https://playaclara.mx/',
    hasPreview: true,
    screenshots: shots('playa-clara', 'Portada de Playa Clara', 'Sección interior de Playa Clara'),
    highlights: [
      'Cotización y descarga del brochure desde la portada.',
      'Ubicación, amenidades, renders y preguntas frecuentes.',
      'Selector de idioma.',
    ],
    architectureNotes: 'Astro para las páginas y Vue para los componentes con interacción, con estilos en Tailwind CSS.',
    nextSlug: 'fake-store-vue',
  },
  {
    slug: 'fake-store-vue',
    title: 'Fake Store Vue',
    role: 'Frontend',
    summary: 'Tienda en línea de práctica, con carrito y pago por PayPal.',
    year: '2025',
    stack: ['Vue', 'Pinia', 'Vite', 'Tailwind CSS', 'PayPal', 'Vercel'],
    liveUrl: 'https://fake-store-vue.vercel.app/',
    hasPreview: true,
    screenshots: shots('fake-store-vue', 'Portada de Fake Store Vue', 'Productos de Fake Store Vue'),
    highlights: [
      'El carrito se conserva al cerrar el navegador.',
      'Catálogo por categorías con página de detalle.',
      'Pago con el botón de PayPal.',
    ],
    architectureNotes:
      'Tres stores de Pinia (carrito, menú y productos). El carrito se sincroniza con localStorage, y las peticiones a fakestoreapi.com pasan por un servicio con Axios separado de los componentes.',
    nextSlug: 'centro-integral-veterinario',
  },
  {
    slug: 'centro-integral-veterinario',
    title: 'Centro Integral Veterinario',
    role: 'Frontend',
    summary: 'Sitio para un centro veterinario, con servicios, equipo y horarios.',
    year: '2024',
    stack: ['Astro', 'TypeScript', 'Tailwind CSS'],
    liveUrl: 'https://centro-integral-veterinario.vercel.app/',
    hasPreview: true,
    screenshots: shots('centro-integral-veterinario', 'Portada de Centro Integral Veterinario', 'Sección interior de Centro Integral Veterinario'),
    highlights: [
      'Páginas de servicios, galería, equipo y testimonios.',
      'Horarios y mapa de ubicación.',
    ],
    architectureNotes:
      'Sitio en Astro con cinco páginas. Los servicios, horarios, integrantes y testimonios viven en archivos tipados con interfaces de TypeScript, separados de los componentes.',
    nextSlug: 'devstagram',
  },
  {
    slug: 'devstagram',
    title: 'Devstagram',
    role: 'FullStack',
    summary: 'Clon de Instagram con publicaciones, comentarios, likes y seguidores.',
    year: '2025',
    stack: ['Laravel', 'Livewire', 'PHP', 'Vite', 'Tailwind CSS'],
    hasPreview: false,
    highlights: [
      'Registro, inicio de sesión y edición de perfil.',
      'Likes que se actualizan sin recargar la página.',
      'Solo el autor puede borrar su publicación.',
    ],
    architectureNotes:
      'Aplicación en Laravel 9. Los likes son un componente de Livewire, el permiso para borrar vive en una Policy y las imágenes se procesan con Intervention Image.',
    nextSlug: 'dev-coctail',
  },
  {
    slug: 'dev-coctail',
    title: 'Dev-Coctail',
    role: 'Frontend',
    summary: 'Buscador de recetas de cocteles por nombre.',
    year: '2024',
    stack: ['Vue', 'Vite', 'Tailwind CSS', 'Vercel'],
    liveUrl: 'https://dev-coctail.vercel.app/',
    hasPreview: true,
    screenshots: shots('dev-coctail', 'Portada de Dev-Coctail', 'Listado de cocteles en Dev-Coctail'),
    highlights: [
      'Búsqueda por nombre con ingredientes, medidas e instrucciones.',
      'Muestra diez cocteles antes de la primera búsqueda.',
    ],
    architectureNotes:
      'Un composable de Vue concentra las peticiones a TheCocktailDB, el estado de carga y los resultados; los componentes solo muestran la información.',
    nextSlug: 'crm-dev',
  },
  {
    slug: 'crm-dev',
    title: 'CRM-Dev',
    role: 'FullStack',
    summary: 'CRM para administrar empleados, clientes, citas y roles.',
    year: '2024',
    stack: ['PHP', 'MySQL', 'JavaScript', 'Tailwind CSS', 'HTML'],
    hasPreview: false,
    highlights: [
      'Agenda en calendario para crear, mover y eliminar citas.',
      'Un rol de administrador con control sobre empleados, clientes y eventos.',
      'Recuperación de contraseña por correo.',
    ],
    architectureNotes:
      'MVC en PHP 8 sin framework: router propio, modelos con Active Record y autoload PSR-4. El calendario consulta y actualiza las citas por medio de una API interna.',
    nextSlug: 'corpesa-inmobiliaria',
  },
  {
    slug: 'corpesa-inmobiliaria',
    title: 'Corpesa Inmobiliaria',
    role: 'FullStack',
    summary: 'Sitio para una empresa yucateca dedicada a la venta de terrenos y propiedades.',
    year: '2024',
    location: 'Yucatán',
    stack: ['HTML', 'CSS', 'JavaScript', 'PHP', 'MySQL'],
    hasPreview: false,
    highlights: [
      'Sitio de terrenos y propiedades para un cliente real.',
      'Desarrollo completo de frontend y backend.',
    ],
    architectureNotes: 'HTML, CSS y JavaScript sin framework en el navegador, con PHP y MySQL en el servidor.',
    nextSlug: 'rh-experience-app',
  },
] satisfies CheckedProject[];

export const projects: ProjectItem[] = items;

/** Curaduría de la portada: solo tres. */
export const featuredSlugs = [
  "rh-experience-app",
  "gran-verona",
  "rhevo-fractionals",
] as const;

/** El código abierto va aparte para no alterar el esquema de ProjectItem. */
export const repoUrls: Record<string, string> = {
  'fake-store-vue': 'https://github.com/Dev-socar/fake-store-vue',
  'centro-integral-veterinario': 'https://github.com/Dev-socar/Centro-Integral-Veterinario',
  devstagram: 'https://github.com/Dev-socar/devstagram',
  'dev-coctail': 'https://github.com/Dev-socar/dev-Coctail',
  'crm-dev': 'https://github.com/Dev-socar/CRM-Dev',
};

export function getProject(slug: string): ProjectItem {
  const project = projects.find((p) => p.slug === slug);
  if (!project) throw new Error(`Proyecto desconocido: "${slug}"`);
  return project;
}

/** Falla el build si nextSlug no forma un único ciclo que pase por todos los proyectos. */
(function assertCircularChain() {
  const seen = new Set<string>();
  let current = projects[0];
  while (!seen.has(current.slug)) {
    seen.add(current.slug);
    current = getProject(current.nextSlug);
  }
  if (current !== projects[0] || seen.size !== projects.length) {
    throw new Error('projects.ts: nextSlug no recorre todos los proyectos en un solo ciclo.');
  }
})();
