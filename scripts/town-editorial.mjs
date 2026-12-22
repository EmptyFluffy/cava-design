// An editorial layer for a town page, in both languages: written sections on top of the data the build
// draws for every town. Only the towns listed here change; every other town page comes out of townPage()
// exactly as before. The climate, sun, wind and permit figures are still computed by the build
// (towns-text.mjs): this file holds only the words around them.
//
// Uvita, December 2026: the first test of the layer. The page keeps its URL, title, description, H1,
// structured data, questions and links; the opening, the order and the written sections change, two
// projects sit inside the sections they illustrate, and the technical data becomes one compact section
// whose detail opens under <details>.
//
// Rules for the copy (they apply to any town added here):
// - Every project keeps its real place. A project elsewhere is never presented as built or designed in
//   the town, and a project still being designed is presented as a design.
// - Project facts come from data/projects.json; what the studio does comes from the site's own pages
//   (services.json, the town text). Nothing else.
// - No long dashes. Spanish uses usted, as the rest of the site.
//
// Shapes:
// - `fig`: { project: slug, n } (a project image, captioned with its name and place) or { proc: id, cap }
//   (a studio image from data/process.json).
// - `feature`: a project shown inside a section, as an H3 with its photo; `side` puts the photo left or right.
// - `tech.rows`: the six entries of the site data. Each shows its heading and one short conclusion; the
//   rest opens under `more`. A conclusion is a string, or a function of the town's computed figures.
// - The town's own questions (the structured data repeats them) are shown word for word and in order.

export const EDITORIAL = {
  uvita: {
    en: {
      pitch: {
        label: '(Studio CAVA)',
        title: 'Luxury tropical homes, private villas and boutique hotels in Uvita, Costa Rica',
        text: 'Studio CAVA is a boutique architecture and interior design studio specializing in luxury residential architecture and bespoke tropical homes in Uvita, on Costa Rica’s South Pacific coast.',
      },
      intro: 'We work directly with local and international homeowners, from evaluating a property before purchase to architectural design, permitting and construction oversight.',
      sections: [
        {
          id: 'luxury', k: '(Residences)', h2: 'Luxury residential architecture in Uvita',
          p: [
            'Studio CAVA designs luxury homes in Uvita around the everyday rituals of the people who live in them.',
            'A morning swim facing the Pacific. Breakfast under a generous timber roof. An outdoor shower enclosed by tropical planting. A bedroom that opens onto a private garden.',
            'Here luxury is understated. It comes from the proportions of a room, the texture of stone and timber, the quality of daylight and an easy passage between inside and out.',
          ],
          fig: { project: 'casa-alcaravan', n: 3 },
        },
        {
          id: 'hillside', k: '(Hillside)', h2: 'Designing hillside homes with ocean views',
          p: [
            'A hillside home in Uvita starts with the land: its natural topography, the forest canopy and the line of the Pacific.',
            'Studio CAVA models the lot from its topographic survey and studies it in section and on site visits, to decide where the house sits, how it meets the slope and which rooms take the ocean view.',
            'On steep lots, stepped floors and light structures on few footings reduce excavation and keep the existing trees. The position of a single floor can change how the whole house meets the landscape.',
          ],
          feature: {
            slug: 'santa-teresa-villas', n: 3, side: 'left', place: 'Santa Teresa, Puntarenas, Costa Rica',
            p: 'Santa Teresa Villas is Studio CAVA’s design for three contemporary tropical villas on a wooded hillside above the Pacific, in Santa Teresa. Each villa rests on a light steel frame with minimal footings, so the trees and the terrain stay in place. Deep roofs shade the terraces, and sliding timber screens filter the afternoon sun.',
          },
        },
        {
          id: 'bioclimatic', k: '(Climate)', h2: 'Bioclimatic design for Uvita’s tropical climate',
          p: [
            'Studio CAVA builds passive design strategies into tropical homes in Uvita, where humidity, strong sun and seasonal rain shape how a house performs through the year.',
            'Every project starts with a site visit: we walk the lot in the morning and again in the afternoon, note where the sun lands and where the breeze comes from, and only then draw the plan.',
            'Passive cooling starts with cross ventilation, which carries the breeze through the rooms. Deep roof overhangs keep direct sun and driven rain off the glass, and operable timber screens give shade, privacy and air.',
            'Natural stone, exposed concrete and timber are chosen for their character and for how they age in humid, salty coastal air.',
          ],
          fig: { proc: 'G5', cap: 'A study model by Studio CAVA: the cross breeze, the afternoon sun and the view to the sea.' },
        },
        {
          id: 'indoor-outdoor', k: '(Indoor-outdoor)', h2: 'Indoor-outdoor living in Costa Rica',
          p: [
            'In a tropical home in Uvita, the covered terrace is often the room a family uses most.',
            'Studio CAVA designs it as part of the house: large sliding doors open the kitchen and living room onto it, and the same floor runs from inside to the garden and the pool.',
            'The roof is deep enough to stay at the table through an afternoon downpour. In the dry months life moves out to the garden, and when the rains come it moves under the eaves.',
          ],
          feature: {
            slug: 'kauhane-house', n: 6, side: 'right', place: 'Playa Grande, Guanacaste, Costa Rica',
            p: 'Kauhane House is a built home by Studio CAVA in Playa Grande, on the Guanacaste coast. The kitchen, dining room, living room and guest bedroom open through sliding glass doors onto a covered terrace, the lanai of the house. The terrace sits under the upper floor, beside the pool, so there is always shade by the water.',
          },
        },
      ],
      projects: {
        id: 'projects', k: '(Projects)', h2: 'Selected architectural projects in Costa Rica',
        intro: 'These projects by Studio CAVA are in other parts of Costa Rica, not in Uvita.',
        all: 'All projects by Studio CAVA',
        items: [
          {
            slug: 'green-city-amacor', n: 1, place: 'San Rafael, Alajuela, Costa Rica',
            p: 'Green City, Amacor is a private residence of 656 m² designed by Studio CAVA in San Rafael de Alajuela, in Costa Rica’s Central Valley. A planted courtyard brings daylight and vegetation into the centre of the house. Beside it, a double-height living room holds the stair and opens to a timber kitchen with a long island.',
          },
          {
            slug: 'negra-mixed-use', n: 1, place: 'Playa Negra, Guanacaste, Costa Rica',
            p: 'Negra Mixed Use is a two-storey building of about 700 m² designed by Studio CAVA for Playa Negra, on the Guanacaste coast, with shops on a glass ground floor. The upper floor sits behind timber panels, with terraces between them, under one deep roof lined with timber that gives shade and covered outdoor space.',
          },
        ],
      },
      studio: {
        id: 'studio', k: '(Studio)', h2: 'About Studio CAVA',
        p: ['Studio CAVA is a Costa Rican architecture and interior design studio led by architect Carlos Vinocour. Based in San José and Guanacaste, the practice specializes in bespoke tropical homes, luxury residences and boutique hospitality projects throughout Costa Rica, including Uvita and the South Pacific.'],
        links: [['studio', 'The studio and how we work'], ['founder', 'Carlos Vinocour, architect and founder']],
      },
      abroad: {
        id: 'from-abroad', k: '(From abroad)', h2: 'Designing a home in Uvita from abroad',
        p: [
          'Studio CAVA designs private homes in Uvita for homeowners who live abroad.',
          'You work directly with your architect in video meetings, review plans, sections and images of the house on its lot, and approve each stage at a distance.',
          'Studio CAVA walks the lot, coordinates the engineers, the permits and the construction oversight, and sends a report with photos after every site visit. Communication is in English or Spanish.',
        ],
        links: [['intl', 'Architects in Costa Rica for international clients']],
        fig: { proc: 'G7', cap: 'A plan under review at Studio CAVA: a longer island, a deeper roof and the December noon sun.' },
      },
      lot: {
        id: 'before-you-buy', k: '(Before you buy)', h2: 'Evaluating a property in Uvita before purchase',
        p: [
          'Studio CAVA evaluates properties in Uvita before purchase, studying topography, access, drainage, development constraints and a preliminary construction cost.',
          'On hillside lots these conditions can change where the house sits, how it is built and what it costs. The lot study takes 2 to 4 weeks, at a fixed fee.',
        ],
        links: [['service:lot-study', 'The lot study: what it covers and what you receive']],
      },
      costs: {
        id: 'costs', k: '(Costs)', h2: 'How much does it cost to build a luxury home in Uvita?',
        lead: (lo, hi) => `A 250 m² house with a pool on a flat lot in Uvita costs about ${lo} to ${hi}, with a high finish, design, permits and VAT, according to Studio CAVA’s cost estimator.`,
        p: [
          'A hillside lot adds access, foundations, retaining walls and stormwater work to the structure. Long roof spans, custom millwork and large glazing add to the finish. Studio CAVA prepares a preliminary cost range early in the design.',
        ],
      },
      tech: {
        id: 'climate', k: '(Site data)', h2: 'Climate and site conditions in Uvita',
        lead: 'Studio CAVA reads the climate and the land of each property in Uvita before placing the house. The rain sets the roof, the sun and the wind set the orientation, and the slope sets the structure and the building schedule.',
        rainYear: (total, share, from, to) => `A year in Uvita brings ${total} mm of rain, ${share}% of it from ${from} to ${to}.`,
        rows: [
          { id: 'rain', title: 'Climate and rainfall', sum: 'Deep overhangs and covered connections keep a house open and usable through the rainy months.', more: 'Rain by month, the dry season and temperatures' },
          { id: 'sun', title: 'Solar orientation', sum: 'The noon sun is never far from overhead, so the roof does most of the shading. The low afternoon sun from the west needs the deepest eaves.', more: 'The sun path in 3D, sunrise, sunset and solar power' },
          { id: 'wind', title: 'Wind and natural ventilation', more: 'Wind roses by season, and the wind and sun map' },
          { id: 'build', title: 'Best time to build', more: 'How the start date changes the works' },
          { id: 'site', title: 'Land and site conditions', more: 'The maritime zone, the map and the airports' },
          { id: 'permits', title: 'Permits and municipal requirements', sum: (muni) => `${muni} issues the building permit in Uvita, the last of several approvals.`, more: 'Which permits you need, and in what order' },
        ],
        // the facts that leave the overview, and the entry they move to
        facts: { sun: ['sun', 'pv'], site: ['lir', 'sjo'], permits: ['canton', 'permits'] },
      },
    },
    es: {
      pitch: {
        label: '(Studio CAVA)',
        title: 'Casas tropicales de lujo, villas privadas y hoteles boutique en Uvita, Costa Rica',
        text: 'Studio CAVA es un estudio de arquitectura e interiores especializado en arquitectura residencial de lujo y en casas tropicales a la medida, en Uvita y el Pacífico Sur de Costa Rica.',
      },
      intro: 'Trabajamos directamente con clientes nacionales y extranjeros, desde el análisis del lote antes de la compra hasta el diseño arquitectónico, los permisos y la supervisión de obra.',
      sections: [
        {
          id: 'luxury', k: '(Residencias)', h2: 'Arquitectura residencial de lujo en Uvita',
          p: [
            'Studio CAVA diseña casas de lujo en Uvita a partir de la vida diaria de quienes las habitan.',
            'Un chapuzón temprano con el Pacífico al frente. El desayuno bajo un alero amplio de madera. Una ducha exterior entre vegetación tropical. Un dormitorio que se abre a un jardín privado.',
            'Es un lujo sobrio. Está en la proporción de cada espacio, en la textura de la piedra y la madera, en la luz natural y en el paso tranquilo entre adentro y afuera.',
          ],
          fig: { project: 'casa-alcaravan', n: 3 },
        },
        {
          id: 'hillside', k: '(Terrenos con pendiente)', h2: 'Diseño de casas en terrenos con pendiente y vista al mar',
          p: [
            'En Uvita, diseñar una casa en un lote con pendiente empieza por entender el terreno: su topografía, las copas de los árboles y la vista hacia el Pacífico.',
            'Studio CAVA modela el lote a partir del levantamiento topográfico y lo estudia en secciones y en el sitio, para definir dónde va la casa, por dónde entra el acceso vehicular, hacia dónde corre la escorrentía y qué espacios ven al mar.',
            'En lotes muy inclinados, los niveles escalonados y las estructuras elevadas y livianas reducen el movimiento de tierra, los cortes y los rellenos, y conservan los árboles. Subir o bajar un solo piso puede cambiar la relación de toda la casa con el paisaje.',
          ],
          feature: {
            slug: 'santa-teresa-villas', n: 3, side: 'left', place: 'Santa Teresa, Puntarenas, Costa Rica',
            p: 'Santa Teresa Villas es el diseño de Studio CAVA para tres villas de arquitectura tropical contemporánea en un lote arbolado y con pendiente frente al Pacífico, en Santa Teresa. Cada villa se apoya en una estructura liviana de acero con cimentación mínima, y así conserva los árboles y el terreno natural. Los aleros amplios dan sombra a las terrazas, y las celosías corredizas de madera filtran el sol de la tarde.',
          },
        },
        {
          id: 'bioclimatic', k: '(Clima)', h2: 'Diseño bioclimático para el clima tropical de Uvita',
          p: [
            'Studio CAVA incorpora estrategias de diseño pasivo en sus casas tropicales en Uvita, donde la humedad, el sol fuerte y la época lluviosa determinan cómo funciona una casa durante el año.',
            'Cada proyecto empieza con una visita al lote: lo recorremos en la mañana y otra vez en la tarde, anotamos dónde pega el sol y de dónde viene la brisa, y solo entonces dibujamos la planta.',
            'La ventilación cruzada es la base del enfriamiento pasivo: deja que la brisa atraviese los espacios. Los aleros profundos protegen los ventanales del sol directo y de la lluvia con viento, y las celosías móviles de madera dan sombra, privacidad y ventilación.',
            'La piedra, el concreto expuesto y la madera se escogen por su carácter y por cómo envejecen con la humedad y la brisa salina de la costa.',
          ],
          fig: { proc: 'G5', cap: 'Maqueta de estudio de Studio CAVA: la ventilación cruzada, el sol de la tarde y la vista al mar.' },
        },
        {
          id: 'indoor-outdoor', k: '(Interior y exterior)', h2: 'Integración entre espacios interiores y exteriores en Costa Rica',
          p: [
            'En una casa tropical en Uvita, la terraza cubierta suele ser el espacio que más usa la familia.',
            'Studio CAVA la diseña como una parte más de la casa: puertas corredizas grandes abren la cocina y la sala hacia ella, y el mismo piso continúa desde adentro hasta el jardín y la piscina.',
            'El alero tiene la profundidad justa para quedarse en la mesa durante un aguacero de la tarde. En la época seca la vida sale al jardín, y cuando entran las lluvias se pasa debajo de los aleros.',
          ],
          feature: {
            slug: 'kauhane-house', n: 6, side: 'right', place: 'Playa Grande, Guanacaste, Costa Rica',
            p: 'Kauhane House es una casa diseñada por Studio CAVA y ya construida en Playa Grande, Guanacaste. La cocina, el comedor, la sala y el dormitorio de visitas se abren con puertas corredizas de vidrio a una terraza techada, el lanai de la casa. La terraza queda bajo la planta alta, junto a la piscina, así que siempre hay sombra cerca del agua.',
          },
        },
      ],
      projects: {
        id: 'projects', k: '(Proyectos)', h2: 'Selección de proyectos de arquitectura en Costa Rica',
        intro: 'Estos proyectos de Studio CAVA están en otras regiones de Costa Rica, no en Uvita.',
        all: 'Todos los proyectos de Studio CAVA',
        items: [
          {
            slug: 'green-city-amacor', n: 1, place: 'San Rafael, Alajuela, Costa Rica',
            p: 'Green City, Amacor es una residencia de 656 m² diseñada por Studio CAVA en San Rafael de Alajuela, en el Valle Central de Costa Rica. Un patio interno con vegetación lleva la luz natural hasta el centro de la casa. Junto a él, una sala de doble altura con la escalera se abre a una cocina de madera con una isla larga.',
          },
          {
            slug: 'negra-mixed-use', n: 1, place: 'Playa Negra, Guanacaste, Costa Rica',
            p: 'Negra Mixed Use es un edificio de dos pisos y unos 700 m², diseñado por Studio CAVA para Playa Negra, en la costa de Guanacaste, con locales comerciales en una planta baja de vidrio. La planta alta queda detrás de paneles de madera, con terrazas entre ellos, bajo un solo techo de aleros amplios con cielo de madera, que da sombra y espacio exterior techado.',
          },
        ],
      },
      studio: {
        id: 'studio', k: '(Estudio)', h2: 'Sobre Studio CAVA',
        p: ['Studio CAVA es un estudio costarricense de arquitectura e interiores dirigido por el arquitecto Carlos Vinocour. Con sede en San José y Guanacaste, se especializa en casas tropicales a la medida, residencias de lujo y hoteles boutique en todo Costa Rica, incluidos Uvita y el Pacífico Sur.'],
        links: [['studio', 'El estudio y cómo trabajamos'], ['founder', 'Carlos Vinocour, arquitecto y fundador']],
      },
      abroad: {
        id: 'from-abroad', k: '(Desde el extranjero)', h2: 'Diseñar su casa en Uvita desde el extranjero',
        p: [
          'Studio CAVA diseña casas en Uvita para clientes que viven fuera de Costa Rica.',
          'Usted trabaja directamente con su arquitecto por videollamada, revisa plantas, cortes e imágenes de la casa en el lote, y aprueba cada etapa a distancia.',
          'Studio CAVA visita el lote, coordina a los ingenieros, los permisos y la supervisión de obra, y le envía un informe con fotos después de cada visita. Trabajamos en español o en inglés.',
        ],
        links: [['intl', 'Arquitectos en Costa Rica para clientes internacionales']],
        fig: { proc: 'G7', cap: 'Una planta en revisión en Studio CAVA: una isla más larga, un alero más profundo y el sol del mediodía en diciembre.' },
      },
      lot: {
        id: 'before-you-buy', k: '(Antes de comprar)', h2: 'Evaluar un lote en Uvita antes de comprarlo',
        p: [
          'Studio CAVA revisa lotes en Uvita antes de la compra: la topografía, el acceso, el drenaje, lo que permite el uso de suelo y un costo preliminar de construcción.',
          'En un lote con pendiente, estas condiciones pueden cambiar dónde se ubica la casa, cómo se construye y cuánto cuesta. El estudio de lote toma de 2 a 4 semanas, por un monto fijo.',
        ],
        links: [['service:lot-study', 'El estudio de lote: qué incluye y qué recibe']],
      },
      costs: {
        id: 'costs', k: '(Costos)', h2: '¿Cuánto cuesta construir una casa de lujo en Uvita?',
        lead: (lo, hi) => `Según el estimador de costos de Studio CAVA, una casa de 250 m² con piscina, en un lote plano en Uvita y con acabados de gama alta, cuesta entre ${lo} y ${hi}, incluidos diseño, permisos e IVA.`,
        p: [
          'En un lote con pendiente, el camino de acceso, las fundaciones, los muros de contención y el manejo pluvial encarecen la estructura; los techos de grandes luces, el mobiliario a la medida y los ventanales amplios, los acabados. Studio CAVA prepara un estimado preliminar de costos desde el inicio del diseño.',
        ],
      },
      tech: {
        id: 'climate', k: '(Datos del sitio)', h2: 'Clima y condiciones del sitio en Uvita',
        lead: 'Studio CAVA analiza el clima y el terreno de cada lote en Uvita antes de ubicar la casa. La lluvia define el techo; el sol y el viento, la orientación; y la pendiente, la estructura y el cronograma de obra.',
        rainYear: (total, share, from, to) => `En Uvita llueven ${total} mm al año, el ${share}% entre ${from} y ${to}.`,
        rows: [
          { id: 'rain', title: 'Clima y lluvia', sum: 'Los aleros profundos y los pasillos techados permiten que la casa siga abierta y habitable en la época lluviosa.', more: 'La lluvia mes a mes, la época seca y las temperaturas' },
          { id: 'sun', title: 'Orientación solar', sum: 'Al mediodía el sol está casi vertical, así que el techo da la mayor parte de la sombra. El sol bajo de la tarde, por el oeste, exige los aleros más profundos.', more: 'La trayectoria solar en 3D, la salida y la puesta del sol y la energía solar' },
          { id: 'wind', title: 'Viento y ventilación natural', more: 'Rosas de los vientos por época y mapa de viento y sol' },
          { id: 'build', title: 'Mejor época para construir', more: 'Cómo cambia la obra según el mes de inicio' },
          { id: 'site', title: 'El terreno y su entorno', more: 'La zona marítimo terrestre, el mapa y los aeropuertos' },
          { id: 'permits', title: 'Permisos y trámites municipales', sum: (muni) => `${muni} otorga el permiso de construcción en Uvita, que es el último de varios trámites.`, more: 'Qué permisos necesita y en qué orden' },
        ],
        facts: { sun: ['sun', 'pv'], site: ['lir', 'sjo'], permits: ['canton', 'permits'] },
      },
    },
  },
};
