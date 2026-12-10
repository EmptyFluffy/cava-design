// The Spanish home page (/es/) is site/index.html with these replacements applied, in order.
// scripts/build.mjs fails if a replacement no longer matches, or if any English text from the
// home page is left in the Spanish one (names and a short list of shared words excepted).
// Image alt texts come from alt_es in data/projects.json, so they are not repeated here.

const wa = (text) => `https://wa.me/50671737336?text=${encodeURIComponent(text)}`;
const WA_EN = 'Hi Studio CAVA, I would like to talk about a project.';
const WA_ES = 'Hola Studio CAVA, quisiera conversar sobre un proyecto.';

export const SAME = new Set([
  'Archello ↗', 'Architizer ↗', 'Archinect ↗', 'Houzz ↗', 'Instagram ↗', 'Archinect', 'Architizer', 'Archello', 'Houzz', 'e-architect',
  // shared between the two pages on purpose
  'Studio CAVA', 'CAVA', 'WhatsApp', 'San José, Costa Rica', 'Condominio Tekali, Barrio Escalante, San José', 'Reserva Conchal, Guanacaste', 'Barrio Escalante, San José', 'hola@cava.design', 'cava.design', 'cava.design ·', 'Arquitectura',
  'Google', 'Instagram', '(Info)', '(Interior)', 'Hotel', 'Huacas', 'Tamarindo', 'Playa Grande', 'Santa Teresa', 'Playa Negra', 'Península Papagayo', 'Green City', 'San Rafael', 'Guanacaste', 'website', 'summary_large_image',
  'WhatsApp +506 7173 7336', 'WhatsApp +506 7173 7336 ↗', '(Costa Rica)',
]);

export const PAIRS = [
  // ---------- head ----------
  ['<html lang="en" data-pre>', '<html lang="es" data-pre>'],
  // the title and description: approved search copy (SEO/GEO brief); the og: tags carry the same
  ['<title>Architects in Costa Rica | Tropical &amp; Luxury Homes | Studio CAVA</title>', '<title>Arquitectos en Costa Rica | Casas Tropicales y de Lujo | Studio CAVA</title>'],
  ['<meta property="og:title" content="Architects in Costa Rica | Tropical &amp; Luxury Homes | Studio CAVA">', '<meta property="og:title" content="Arquitectos en Costa Rica | Casas Tropicales y de Lujo | Studio CAVA">'],
  ['(Architecture and interiors, Costa Rica)', '(Arquitectura e interiores, Costa Rica)'],
  ['content="Boutique architecture studio designing bespoke homes, sustainable tropical architecture, contemporary interiors and private villas across Costa Rica."',
    'content="Estudio boutique de arquitectura especializado en residencias a medida, arquitectura tropical sostenible, interiores contemporáneos y villas privadas en Costa Rica."'],
  ['<link rel="canonical" href="https://cava.design/">', '<link rel="canonical" href="https://cava.design/es/">'],
  ['<meta property="og:locale" content="en_US">', '<meta property="og:locale" content="es_CR">'],
  ['<meta property="og:url" content="https://cava.design/">', '<meta property="og:url" content="https://cava.design/es/">'],
  ['assets/js/renders.js', 'assets/js/renders.es.js'],

  // ---------- language links: back to English ----------
  ['href="es/" hreflang="es" lang="es" aria-label="Español">(ES)</a>', 'href="../" hreflang="en" lang="en" aria-label="English">(EN)</a>'],
  ['href="es/" hreflang="es" lang="es">Español</a>', 'href="../" hreflang="en" lang="en">English</a>'],

  // ---------- nav, hero ----------
  ['<nav class="nav" aria-label="Main">', '<nav class="nav" aria-label="Principal">'],
  ['>Projects</a>', '>Proyectos</a>'],
  ['>Studio</a>', '>Estudio</a>'],
  ['>Press</a>', '>Prensa</a>'],
  ['>Identity</a>', '>Identidad</a>'],
  ['>Library</a>', '>Biblioteca</a>'],
  ['>Contact</a>', '>Contacto</a>'],
  ['aria-label="Client portal"', 'aria-label="Portal de clientes"'],
  ['<span class="portal-btn__t">Clients</span>', '<span class="portal-btn__t">Clientes</span>'],
  ['>Client portal</a>', '>Portal de clientes</a>'],
  ['>Home</a>', '>Inicio</a>'],
  ['Get in touch <span', 'Escríbanos <span'],
  ['>Menu</button>', '>Menú</button>'],
  ['<span>Featured project</span>', '<span>Proyecto destacado</span>'],
  ['View project <span', 'Ver proyecto <span'],
  ['Studio CAVA designs houses, retreats and cafés in Costa Rica, drawn around the sun path, the slope and the dry season.',
    'Studio CAVA diseña casas, hoteles pequeños y cafés en Costa Rica, pensados desde el recorrido del sol, la pendiente del terreno y la época seca.'],
  ['(Scroll down)', '(Bajar)'],

  // ---------- WhatsApp ----------
  [wa(WA_EN), wa(WA_ES)],
  ['aria-label="Chat on WhatsApp, opens in a new tab"', 'aria-label="Escribir por WhatsApp, se abre en otra pestaña"'],

  // ---------- studio ----------
  ['<span>Climate first</span><span>architecture</span>', '<span>El clima</span><span>primero</span>'],
  ['Every project starts with a site visit. We walk the lot in the morning and again in the afternoon, note where the sun lands and where the breeze comes from, and only then start drawing.',
    'Cada proyecto empieza con una visita al lote. Lo recorremos en la mañana y otra vez en la tarde, anotamos dónde pega el sol y de dónde viene la brisa, y solo entonces empezamos a dibujar.'],
  ['Deep roofs keep the afternoon sun off the glass. Rooms open on two sides so the breeze does the cooling. Materials are picked for salt air and humidity: teak, board-formed concrete, local stone.',
    'Los aleros profundos protegen el vidrio del sol de la tarde. Los espacios abren hacia dos lados para que la brisa refresque la casa. Los materiales se escogen por cómo aguantan el salitre y la humedad: teca, concreto con formaleta de tabla y piedra local.'],
  ['What we believe <span', 'Lo que creemos <span'],
  ['(Our studio)', '(El estudio)'],

  // ---------- works ----------
  ['<span>Featured</span><span class="indent-2">works</span>', '<span>Obras</span><span class="indent-2">seleccionadas</span>'],
  [/aria-label="View (.+?) image"/g, 'aria-label="Ver imagen de $1"'],
  [/<span class="card__meta">([^<]+)<\/span>/g, (m, t) => `<span class="card__meta">${({ House: 'Casa', 'House extension': 'Ampliación de casa', Hangars: 'Hangares', 'Mixed use': 'Uso mixto', Hotel: 'Hotel' })[t] ?? t}</span>`],
  [/<span class="work__meta">([^<]+)<\/span>/g, (m, t) => `<span class="work__meta">${({ House: 'Casa', Hangars: 'Hangares', 'Mixed use': 'Uso mixto', Hotel: 'Hotel', 'View image →': 'Ver imagen →' })[t] ?? t}</span>`],
  [/All projects \((\d+)\) <span/g, 'Todos los proyectos ($1) <span'],
  [/View all images \((\d+)\) <span/g, 'Ver todas las imágenes ($1) <span'],

  // ---------- process ----------
  ['(Our process)', '(El proceso)'],
  ['Building in Costa Rica has its own order: land use first, then design, then permits through CFIA and the municipality.',
    'Construir en Costa Rica tiene su propio orden: primero el uso de suelo, después el diseño y luego los permisos en el CFIA y la municipalidad.'],
  ['Our six stages follow that order, and each one ends with drawings you approve before the next begins.',
    'Nuestras seis etapas siguen ese orden, y cada una termina con planos que usted aprueba antes de pasar a la siguiente.'],
  ['Start a project <span', 'Empezar un proyecto <span'],

  // ---------- interiors ----------
  ['(Interiors and hospitality)', '(Interiores, hoteles y cafés)'],
  ['We draw the inside too. Kitchens, built-in joinery, lighting and café counters come from the same set of drawings as the roof, so the same timber and stone run from the facade to the shelves.',
    'También diseñamos el interior. Cocinas, muebles a la medida, iluminación y barras de café salen del mismo juego de planos que el techo, así la misma madera y la misma piedra van de la fachada a las repisas.'],

  // ---------- call to action, map ----------
  ['<span>From the lot</span><span class="right">to the keys</span>', '<span>Del lote</span><span class="right">a las llaves</span>'],
  ['Tell us about your project <span', 'Cuéntenos su proyecto <span'],
  ['(Find us)', '(Dónde estamos)'],
  ['aria-label="Map of Costa Rica with the studio in San José and Guanacaste"', 'aria-label="Mapa de Costa Rica con el estudio en San José y Guanacaste"'],
  ['<span>San José and Guanacaste</span>', '<span>San José y Guanacaste</span>'],
  ['>San José on Google Maps ↗<', '>San José en Google Maps ↗<'],
  ['>Guanacaste on Google Maps ↗<', '>Guanacaste en Google Maps ↗<'],
  ['Projects across Guanacaste, the Nicoya Peninsula and the Central Valley.',
    'Proyectos en Guanacaste, la península de Nicoya y el Valle Central.'],
  ['>Where we work →</a>', '>Dónde trabajamos →</a>'],
  ['>Where we work</a>', '>Dónde trabajamos</a>'],
  ['>Guides</a>', '>Guías</a>'],
  ['>Services</a>', '>Servicios</a>'],
  ['>Cost estimator</a>', '>Estimador de costos</a>'],
  ['>Land prices</a>', '>Precio del terreno</a>'],

  // ---------- footer ----------
  ['aria-label="Footer"', 'aria-label="Pie de página"'],
  ['(Navigation)', '(Navegación)'],
  ['>Contact</button>', '>Contacto</button>'],
  ['>(Tools)<', '>(Herramientas)<'],
  ['>(More)<', '>(Más)<'],
  ['>Permit route</a>', '>Ruta de permisos</a>'],
  ['(Studio)', '(Estudio)'],
  ['Studio CAVA is a boutique architecture and interiors practice based in San José and Guanacaste, Costa Rica, specializing in bespoke homes, contemporary tropical architecture and climate-responsive design. Formerly AVARQ.',
    'Studio CAVA es un estudio boutique de arquitectura e interiores con base en San José y Guanacaste, Costa Rica, especializado en residencias a medida, arquitectura tropical contemporánea y diseño adaptado al clima. Antes AVARQ.'],
  ['<dt>A:</dt>', '<dt>D:</dt>'],
  ['Monday to Friday, 8:00 to 17:00', 'Lunes a viernes, 8:00 a 17:00'],
  ['Back to top ↑', 'Volver arriba ↑'],
  ['>Privacy</a> · ', '>Privacidad</a> · '],
  ['>Client reviews</a></p>', '>Reseñas de clientes</a></p>'],
  ['>Work with us: careers@cava.design →</a>', '>Trabaje con nosotros: careers@cava.design →</a>'],

  // ---------- enquiry ----------
  ['(Project enquiry)', '(Consulta de proyecto)'],
  ['>Close</button>', '>Cerrar</button>'],
  ['Three short steps about your project. It takes about a minute, and it tells us whether we are the right studio for it.',
    'Tres pasos cortos sobre su proyecto. Toma un minuto y nos dice si somos el estudio indicado.'],
  ['The project, step 1 of 3', 'El proyecto, paso 1 de 3'],
  ['Budget and timing, step 2 of 3', 'Presupuesto y plazos, paso 2 de 3'],
  ['Your details, step 3 of 3', 'Sus datos, paso 3 de 3'],
  ['<span>Your details</span>', '<span>Sus datos</span>'],
  ['<span>The project</span>', '<span>El proyecto</span>'],
  ['<span>Budget and timing</span>', '<span>Presupuesto y plazos</span>'],
  ['<span class="hint">(optional)</span>', '<span class="hint">(opcional)</span>'],
  ['>Name <span', '>Nombre <span'],
  ['placeholder="Your name"', 'placeholder="Su nombre"'],
  ['Add your name.', 'Escriba su nombre.'],
  ['>Email address <span', '>Correo electrónico <span'],
  ['placeholder="you@example.com"', 'placeholder="nombre@ejemplo.com"'],
  ['Check the email address.', 'Revise el correo.'],
  ['>Phone or WhatsApp <span', '>Teléfono o WhatsApp <span'],
  ['Do you own the land? <span', '¿Ya tiene el lote? <span'],
  ['value="Yes" required><span>Yes</span>', 'value="Sí" required><span>Sí</span>'],
  ['value="In negotiation"><span>In negotiation</span>', 'value="En negociación"><span>En negociación</span>'],
  ['value="Still looking"><span>Still looking</span>', 'value="Sigo buscando"><span>Sigo buscando</span>'],
  ['Pick one to continue.', 'Elija una opción para continuar.'],
  ['What are you planning? <span class="req">*</span> <span class="hint">(select all that apply)</span>',
    '¿Qué tiene en mente? <span class="req">*</span> <span class="hint">(puede elegir varias)</span>'],
  ['value="New house"><span>New house</span>', 'value="Casa nueva"><span>Casa nueva</span>'],
  ['value="Renovation or extension"><span>Renovation or extension</span>', 'value="Remodelación o ampliación"><span>Remodelación o ampliación</span>'],
  ['value="Rental villa or retreat"><span>Rental villa or retreat</span>', 'value="Villa u hospedaje para alquilar"><span>Villa u hospedaje para alquilar</span>'],
  ['value="Café, restaurant or shop"><span>Café, restaurant or shop</span>', 'value="Café, restaurante o tienda"><span>Café, restaurante o tienda</span>'],
  ['value="Interiors only"><span>Interiors only</span>', 'value="Solo interiores"><span>Solo interiores</span>'],
  ['value="Not sure yet"><span>Not sure yet</span>', 'value="Todavía no sé"><span>Todavía no sé</span>'],
  ['Pick at least one.', 'Elija al menos una.'],
  ['Where would you like to build? <span', '¿Dónde quiere construir? <span'],
  ['placeholder="Nosara, Guanacaste"', 'placeholder="Santa Ana, San José"'],
  ['Add a town or area, even a rough one.', 'Un pueblo o una zona, aunque sea aproximada.'],
  ['When would you like to start building?', '¿Cuándo le gustaría empezar a construir?'],
  ['value="Within 6 months"><span>Within 6 months</span>', 'value="En menos de 6 meses"><span>En menos de 6 meses</span>'],
  ['value="In 6 to 12 months"><span>In 6 to 12 months</span>', 'value="De 6 a 12 meses"><span>De 6 a 12 meses</span>'],
  ['value="In a year or more"><span>In a year or more</span>', 'value="En un año o más"><span>En un año o más</span>'],
  ['Design fees are quoted per project after a first meeting. Permits through CFIA and the municipality usually add several months after the design.',
    'Los honorarios de diseño se cotizan por proyecto después de una primera reunión. Los permisos del CFIA y la municipalidad suelen sumar varios meses después del diseño.'],
  ['Construction budget (if known)', 'Presupuesto de construcción (si ya lo tiene)'],
  ['value="Under $300K"><span>Under $300K</span>', 'value="Menos de $300 mil"><span>Menos de $300 mil</span>'],
  ['value="$300K to $600K"><span>$300K to $600K</span>', 'value="$300 mil a $600 mil"><span>$300 mil a $600 mil</span>'],
  ['value="$600K to $1M"><span>$600K to $1M</span>', 'value="$600 mil a $1 millón"><span>$600 mil a $1 millón</span>'],
  ['value="$1M to $2M"><span>$1M to $2M</span>', 'value="$1 a $2 millones"><span>$1 a $2 millones</span>'],
  ['value="$2M+"><span>$2M+</span>', 'value="Más de $2 millones"><span>Más de $2 millones</span>'],
  ['>Anything else? <span', '>¿Algo más? <span'],
  ['placeholder="Bedrooms, the views you want to keep, how many months a year you will be there."',
    'placeholder="Habitaciones, las vistas que quiere conservar, cuántos meses al año va a estar ahí."'],
  ['One more, if you like: how did you find us?', 'Una más, si quiere: ¿cómo nos encontró?'],
  ['data-src="Friend or family">Friend or family<', 'data-src="Un amigo o familiar">Un amigo o familiar<'],
  ['data-src="A builder or agent">A builder or agent<', 'data-src="Un constructor o agente">Un constructor o agente<'],
  ['data-src="A magazine or website">A magazine or website<', 'data-src="Una revista o un sitio web">Una revista o un sitio web<'],
  ['data-src="Other">Other<', 'data-src="Otro">Otro<'],
  ['Noted, thank you.', 'Anotado, gracias.'],
  ['data-back hidden>Back</button>', 'data-back hidden>Atrás</button>'],
  ['data-next>Next →</button>', 'data-next>Siguiente →</button>'],
  ['(Sent)', '(Enviado)'],
  ['<label for="f-company">Company</label>', '<label for="f-company">Empresa</label>'],
  ['tabindex="-1">Thank you.</p>', 'tabindex="-1">Gracias.</p>'],
  ['Your answers are with the studio. We will write back soon, by email or WhatsApp.', 'Sus respuestas ya están con el estudio. Le escribimos pronto, por correo o WhatsApp.'],
  ['It did not go through. Send the same answers by email and they reach the studio all the same.', 'No se pudo enviar. Mande las mismas respuestas por correo y le llegan igual al estudio.'],
  ['Send by email →', 'Enviar por correo →'],

  // ---------- menu, viewer ----------
  ['(Menu)', '(Menú)'],
  ['aria-label="Menu"', 'aria-label="Menú"'],
  ['aria-label="Image viewer"', 'aria-label="Visor de imágenes"'],
  ['← Previous', '← Anterior'],
  ['data-lb-next>Next →', 'data-lb-next>Siguiente →'],
];
