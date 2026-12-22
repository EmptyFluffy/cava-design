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
        title: 'Luxury tropical homes, private villas and boutique hospitality in Costa Rica',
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
        title: 'Casas tropicales de lujo, villas privadas y hotelería boutique en Costa Rica',
        text: 'Studio CAVA es un estudio boutique de arquitectura e interiores especializado en arquitectura residencial de lujo y casas tropicales a la medida en Uvita, en el Pacífico Sur de Costa Rica.',
      },
      intro: 'Trabajamos directamente con propietarios locales y del extranjero, desde la evaluación de una propiedad antes de comprarla hasta el diseño arquitectónico, los permisos y la supervisión de obra.',
      sections: [
        {
          id: 'luxury', k: '(Residencias)', h2: 'Arquitectura residencial de lujo en Uvita',
          p: [
            'Studio CAVA diseña casas de lujo en Uvita alrededor de los rituales cotidianos de quienes las habitan.',
            'Un baño temprano frente al Pacífico. El desayuno bajo un techo amplio de madera. Una ducha exterior rodeada de vegetación tropical. Un dormitorio que se abre a un jardín privado.',
            'Aquí el lujo es discreto. Está en las proporciones de cada espacio, la textura de la piedra y la madera, la calidad de la luz y un paso natural entre adentro y afuera.',
          ],
          fig: { project: 'casa-alcaravan', n: 3 },
        },
        {
          id: 'hillside', k: '(Ladera)', h2: 'Casas en ladera con vista al mar',
          p: [
            'Una casa en ladera en Uvita empieza por el terreno: su topografía natural, el dosel del bosque y la línea del Pacífico.',
            'Studio CAVA modela el lote a partir de su levantamiento topográfico y lo estudia en cortes y en visitas al sitio, para definir dónde se ubica la casa, cómo se apoya en la pendiente y qué espacios reciben la vista al mar.',
            'En terrenos de mucha pendiente, los niveles escalonados y las estructuras livianas sobre pocos apoyos reducen la excavación y conservan los árboles existentes. La posición de un solo piso puede cambiar la forma en que toda la casa se relaciona con el paisaje.',
          ],
          feature: {
            slug: 'santa-teresa-villas', n: 3, side: 'left', place: 'Santa Teresa, Puntarenas, Costa Rica',
            p: 'Santa Teresa Villas es el diseño de Studio CAVA para tres villas de arquitectura tropical contemporánea en una ladera arbolada sobre el Pacífico, en Santa Teresa. Cada villa descansa sobre un marco de acero liviano con cimientos mínimos, de modo que los árboles y el terreno se conservan. Los techos profundos dan sombra a las terrazas, y las celosías corredizas de madera filtran el sol de la tarde.',
          },
        },
        {
          id: 'bioclimatic', k: '(Clima)', h2: 'Diseño bioclimático para el clima tropical de Uvita',
          p: [
            'Studio CAVA integra estrategias pasivas de diseño en las casas tropicales de Uvita, donde la humedad, el sol intenso y las lluvias de temporada definen cómo se comporta una casa a lo largo del año.',
            'Cada proyecto empieza con una visita al lote: lo recorremos en la mañana y otra vez en la tarde, anotamos dónde pega el sol y de dónde viene la brisa, y solo entonces dibujamos la planta.',
            'El enfriamiento pasivo empieza con la ventilación cruzada, que lleva la brisa a través de los espacios. Los aleros profundos protegen el vidrio del sol directo y de la lluvia con viento, y las celosías móviles de madera dan sombra, privacidad y ventilación.',
            'La piedra natural, el concreto expuesto y la madera se eligen por su carácter y por cómo envejecen en el aire húmedo y salino de la costa.',
          ],
          fig: { proc: 'G5', cap: 'Una maqueta de estudio de Studio CAVA: la brisa cruzada, el sol de la tarde y la vista al mar.' },
        },
        {
          id: 'indoor-outdoor', k: '(Interior y exterior)', h2: 'Integración entre espacios interiores y exteriores en Costa Rica',
          p: [
            'En una casa tropical en Uvita, la terraza cubierta suele ser el espacio que más usa la familia.',
            'Studio CAVA la diseña como parte de la casa: grandes puertas corredizas abren la cocina y la sala hacia ella, y el mismo piso sigue desde adentro hasta el jardín y la piscina.',
            'El techo tiene la profundidad necesaria para seguir en la mesa durante un aguacero de la tarde. En los meses secos la vida sale al jardín, y cuando llegan las lluvias se pasa bajo los aleros.',
          ],
          feature: {
            slug: 'kauhane-house', n: 6, side: 'right', place: 'Playa Grande, Guanacaste, Costa Rica',
            p: 'Kauhane House es una casa construida de Studio CAVA en Playa Grande, en la costa de Guanacaste. La cocina, el comedor, la sala y el dormitorio de visitas se abren con puertas corredizas de vidrio a una terraza techada, el lanai de la casa. La terraza queda bajo la planta alta, junto a la piscina, y siempre hay sombra cerca del agua.',
          },
        },
      ],
      projects: {
        id: 'projects', k: '(Proyectos)', h2: 'Proyectos de arquitectura seleccionados en Costa Rica',
        intro: 'Estos proyectos de Studio CAVA están en otras zonas de Costa Rica, no en Uvita.',
        all: 'Todos los proyectos de Studio CAVA',
        items: [
          {
            slug: 'green-city-amacor', n: 1, place: 'San Rafael, Alajuela, Costa Rica',
            p: 'Green City, Amacor es una residencia privada de 656 m² diseñada por Studio CAVA en San Rafael de Alajuela, en el Valle Central de Costa Rica. Un patio con plantas lleva la luz del día y la vegetación hasta el centro de la casa. A su lado, una sala de doble altura, con la escalera, se abre a una cocina de madera con una isla larga.',
          },
          {
            slug: 'negra-mixed-use', n: 1, place: 'Playa Negra, Guanacaste, Costa Rica',
            p: 'Negra Mixed Use es un edificio de dos pisos y unos 700 m² diseñado por Studio CAVA para Playa Negra, en la costa de Guanacaste, con locales comerciales en una planta baja de vidrio. El segundo piso queda detrás de paneles de madera, con terrazas entre ellos, bajo un solo techo profundo forrado de madera que da sombra y espacio exterior techado.',
          },
        ],
      },
      studio: {
        id: 'studio', k: '(Estudio)', h2: 'Sobre Studio CAVA',
        p: ['Studio CAVA es un estudio costarricense de arquitectura e interiores dirigido por el arquitecto Carlos Vinocour. Con sede en San José y Guanacaste, se especializa en casas tropicales a la medida, residencias de lujo y proyectos de hotelería boutique en todo Costa Rica, incluidos Uvita y el Pacífico Sur.'],
        links: [['studio', 'El estudio y cómo trabajamos'], ['founder', 'Carlos Vinocour, arquitecto y fundador']],
      },
      abroad: {
        id: 'from-abroad', k: '(Desde el extranjero)', h2: 'Diseñar una casa en Uvita desde el extranjero',
        p: [
          'Studio CAVA diseña casas en Uvita para propietarios que viven fuera del país.',
          'Usted trabaja directamente con su arquitecto en videollamadas, revisa plantas, cortes e imágenes de la casa en su lote, y aprueba cada etapa a distancia.',
          'Studio CAVA recorre el lote, coordina las ingenierías, los permisos y la supervisión de obra, y le envía un informe con fotos después de cada visita. La comunicación es en español o en inglés.',
        ],
        links: [['intl', 'Arquitectos en Costa Rica para clientes internacionales']],
        fig: { proc: 'G7', cap: 'Una planta en revisión en Studio CAVA: una isla más larga, un alero más profundo y el sol del mediodía en diciembre.' },
      },
      lot: {
        id: 'before-you-buy', k: '(Antes de comprar)', h2: 'Evaluar una propiedad en Uvita antes de comprarla',
        p: [
          'Studio CAVA evalúa propiedades en Uvita antes de la compra: estudia la topografía, el acceso, el drenaje, las restricciones de desarrollo y un costo preliminar de construcción.',
          'En terrenos en ladera, estas condiciones pueden cambiar dónde se ubica la casa, cómo se construye y cuánto cuesta. El estudio de lote toma de 2 a 4 semanas, por un monto fijo.',
        ],
        links: [['service:lot-study', 'El estudio de lote: qué incluye y qué recibe']],
      },
      costs: {
        id: 'costs', k: '(Costos)', h2: '¿Cuánto cuesta construir una casa de lujo en Uvita?',
        lead: (lo, hi) => `Una casa de 250 m² con piscina en un lote plano en Uvita cuesta unos ${lo} a ${hi}, con acabado alto, diseño, permisos e IVA, según el estimador de costos de Studio CAVA.`,
        p: [
          'Un lote en ladera suma a la estructura el acceso, las fundaciones, los muros de contención y el manejo pluvial. Las luces grandes de techo, la ebanistería a la medida y las superficies amplias de vidrio suman a los acabados. Studio CAVA prepara un rango preliminar de costo desde el inicio del diseño.',
        ],
      },
      tech: {
        id: 'climate', k: '(Datos del sitio)', h2: 'Clima y condiciones del sitio en Uvita',
        lead: 'Studio CAVA lee el clima y el terreno de cada propiedad en Uvita antes de ubicar la casa. La lluvia define el techo, el sol y el viento definen la orientación, y la pendiente define la estructura y el calendario de obra.',
        rainYear: (total, share, from, to) => `Al año caen en Uvita ${total} mm de lluvia, el ${share}% de ${from} a ${to}.`,
        rows: [
          { id: 'rain', title: 'Clima y lluvia', sum: 'Los aleros profundos y los pasos cubiertos mantienen la casa abierta y habitable en los meses de lluvia.', more: 'La lluvia de cada mes, la época seca y las temperaturas' },
          { id: 'sun', title: 'Orientación solar', sum: 'El sol del mediodía pasa casi encima, así que el techo hace la mayor parte de la sombra. El sol bajo de la tarde, desde el oeste, pide los aleros más profundos.', more: 'El recorrido del sol en 3D, la salida, la puesta y la energía solar' },
          { id: 'wind', title: 'Viento y ventilación natural', more: 'Rosas de los vientos por época, y el mapa de viento y sol' },
          { id: 'build', title: 'Mejor época para construir', more: 'Cómo cambia la obra según el mes de inicio' },
          { id: 'site', title: 'El terreno y su entorno', more: 'La zona marítimo terrestre, el mapa y los aeropuertos' },
          { id: 'permits', title: 'Permisos y trámites municipales', sum: (muni) => `${muni} da el permiso de construcción en Uvita, el último de varios trámites.`, more: 'Qué permisos necesita y en qué orden' },
        ],
        facts: { sun: ['sun', 'pv'], site: ['lir', 'sjo'], permits: ['canton', 'permits'] },
      },
    },
  },
};
