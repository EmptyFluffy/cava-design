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
        text: 'Studio CAVA es un estudio costarricense de arquitectura y diseño de interiores especializado en residencias de lujo y arquitectura tropical contemporánea en Uvita y el Pacífico Sur de Costa Rica.',
      },
      intro: 'Trabajamos directamente con clientes nacionales e internacionales, desde la evaluación del terreno antes de su compra hasta el diseño arquitectónico, los permisos y la supervisión de obra.',
      sections: [
        {
          id: 'luxury', k: '(Residencias)', h2: 'Arquitectura residencial de lujo en Uvita',
          p: [
            'En Studio CAVA diseñamos casas a la medida de quienes las habitan. La privacidad, las vistas al mar, la relación con la vegetación y la manera en que se conectan los espacios interiores y exteriores son parte fundamental de cada proyecto.',
            'Entendemos el lujo a través de la calidad de los espacios, la selección de materiales y el cuidado de los detalles. Desarrollamos la arquitectura y el diseño de interiores en conjunto, desde la distribución general de la casa hasta el mobiliario a la medida, la iluminación y los acabados.',
          ],
          fig: { project: 'casa-alcaravan', n: 3 },
        },
        {
          id: 'hillside', k: '(Terrenos con pendiente)', h2: 'Diseño de casas en terrenos con pendiente y vista al mar',
          p: [
            'Muchos de los terrenos con vista al mar en Uvita se encuentran en las montañas que rodean la costa. La pendiente, la vegetación existente y las condiciones de acceso influyen directamente en el diseño y el costo de construcción.',
            'A partir del levantamiento topográfico, estudiamos diferentes alternativas para ubicar la casa, aprovechar las vistas hacia el Pacífico y conservar la mayor cantidad posible de vegetación.',
            'En terrenos con pendientes pronunciadas, trabajamos con volúmenes escalonados y estructuras livianas elevadas que permiten adaptar la arquitectura a la topografía natural y reducir los movimientos de tierra, los cortes y los rellenos.',
          ],
          feature: {
            slug: 'santa-teresa-villas', n: 3, side: 'left', place: 'Santa Teresa, Puntarenas, Costa Rica',
            p: 'Tres villas de arquitectura tropical contemporánea distribuidas a lo largo de un terreno arbolado con vista al Pacífico. Las estructuras livianas de acero permiten elevar las villas sobre la pendiente y reducir la intervención en el terreno. Los aleros amplios y las celosías corredizas de madera protegen los espacios interiores del sol de la tarde.',
          },
        },
        {
          id: 'bioclimatic', k: '(Clima)', h2: 'Diseño bioclimático y arquitectura tropical en Uvita',
          p: [
            'Las condiciones climáticas del Pacífico Sur requieren especial atención a la orientación de la casa, la ventilación natural, la humedad y la protección contra el sol y la lluvia.',
            'En Studio CAVA incorporamos estrategias de diseño pasivo desde las primeras etapas del proyecto. Estudiamos el recorrido del sol y la dirección de los vientos predominantes para definir la orientación de los espacios, la posición de las ventanas y la profundidad de los aleros.',
            'La ventilación cruzada, los cielos altos y las áreas de sombra contribuyen al confort térmico y pueden reducir la dependencia del aire acondicionado.',
            'La selección de materiales y acabados considera también su durabilidad, mantenimiento y comportamiento ante la humedad y la exposición al ambiente marino.',
          ],
          fig: { proc: 'G5', cap: 'Estudio de orientación solar, ventilación natural e implantación de la vivienda en el terreno.' },
        },
        {
          id: 'indoor-outdoor', k: '(Interior y exterior)', h2: 'La relación entre los espacios interiores y exteriores',
          p: [
            'En el clima tropical de Uvita, las terrazas, los jardines y las áreas de piscina son una extensión de los espacios sociales de la casa.',
            'Diseñamos la sala, el comedor y la cocina en relación directa con las áreas exteriores, utilizando grandes ventanales corredizos, terrazas cubiertas y transiciones que permiten mantener una conexión visual y física con el paisaje.',
            'La orientación y la profundidad de las cubiertas permiten aprovechar estos espacios durante gran parte del año, incluso en la época lluviosa.',
          ],
          feature: {
            slug: 'kauhane-house', n: 6, side: 'right', place: 'Playa Grande, Guanacaste, Costa Rica',
            p: 'En esta residencia, la cocina, el comedor y la sala se abren hacia una terraza cubierta mediante grandes puertas corredizas de vidrio. La planta alta se extiende sobre la terraza y genera un área de sombra junto a la piscina, integrando los espacios sociales de la casa con el jardín.',
          },
        },
      ],
      projects: {
        id: 'projects', k: '(Proyectos)', h2: 'Proyectos de arquitectura en Costa Rica',
        intro: 'Una selección de proyectos de Studio CAVA en distintas regiones del país, donde exploramos diferentes maneras de responder al clima, la topografía y las necesidades de cada cliente.',
        all: 'Todos los proyectos de Studio CAVA',
        items: [
          {
            slug: 'green-city-amacor', n: 1, place: 'San Rafael, Alajuela, Costa Rica',
            p: 'Residencia de 656 m² organizada alrededor de un patio interno que introduce vegetación y luz natural en el centro de la casa. La sala de doble altura, la escalera y la cocina se articulan alrededor de este espacio.',
          },
          {
            slug: 'negra-mixed-use', n: 1, place: 'Playa Negra, Guanacaste, Costa Rica',
            p: 'Proyecto de uso mixto de aproximadamente 700 m² que combina locales comerciales en planta baja con una segunda planta protegida por paneles de madera y terrazas cubiertas. Una cubierta continua de amplios aleros unifica el conjunto y protege las fachadas de la exposición solar.',
          },
        ],
      },
      studio: {
        id: 'studio', k: '(Estudio)', h2: 'Sobre Studio CAVA',
        p: [
          'Studio CAVA es un estudio de arquitectura y diseño de interiores en Costa Rica dirigido por el arquitecto Carlos Vinocour.',
          'Nos especializamos en el diseño de casas de lujo, villas privadas y hoteles boutique, con un enfoque en la arquitectura tropical contemporánea, el diseño bioclimático y la integración de cada proyecto con su entorno natural.',
        ],
        links: [['studio', 'El estudio y cómo trabajamos'], ['founder', 'Carlos Vinocour, arquitecto y fundador']],
      },
      abroad: {
        id: 'from-abroad', k: '(Desde el extranjero)', h2: 'Diseñar una casa en Uvita desde el extranjero',
        p: [
          'Trabajamos con clientes internacionales que desean construir una casa en Costa Rica y necesitan desarrollar el proyecto a distancia.',
          'Durante el proceso de diseño, usted trabaja directamente con su arquitecto mediante videollamadas, en las que revisamos planos, cortes e imágenes del proyecto en su terreno.',
          'Nuestro equipo realiza las visitas al lote, coordina las ingenierías y los permisos, y supervisa la construcción mediante visitas de obra e informes fotográficos. Todo el proceso puede realizarse en español o inglés.',
        ],
        links: [['intl', 'Arquitectos en Costa Rica para clientes internacionales']],
        fig: { proc: 'G7', cap: 'Desarrollo de la distribución arquitectónica y revisión de planos de una residencia privada.' },
      },
      lot: {
        id: 'before-you-buy', k: '(Antes de comprar)', h2: 'Evaluación de terrenos en Uvita antes de la compra',
        p: [
          'Antes de comprar un terreno en Uvita, es importante conocer sus posibilidades de construcción y las condiciones que pueden afectar el presupuesto del proyecto.',
          'En Studio CAVA evaluamos la topografía, los accesos, el drenaje, el uso de suelo y las posibles ubicaciones de la vivienda. El estudio incluye una estimación preliminar de los costos de construcción y se desarrolla en un plazo de dos a cuatro semanas, con honorarios fijos.',
        ],
        links: [['service:lot-study', 'El estudio de lote: qué incluye y qué recibe']],
      },
      costs: {
        id: 'costs', k: '(Costos)', h2: '¿Cuánto cuesta construir una casa de lujo en Uvita?',
        lead: (lo, hi) => `Una casa de 250 m² con piscina y acabados de alta gama en un terreno plano en Uvita tiene un costo estimado de entre ${lo} y ${hi}, según el estimador de Studio CAVA. Este monto incluye diseño, permisos e IVA.`,
        p: [
          'En terrenos con pendiente, el costo puede aumentar según las condiciones de acceso, las obras de contención, el tipo de cimentación y el manejo de las aguas pluviales.',
          'Desde las primeras etapas del diseño, preparamos un presupuesto preliminar para evaluar las decisiones arquitectónicas en función de la inversión prevista.',
        ],
      },
      tech: {
        id: 'climate', k: '(Datos del sitio)', h2: 'Clima y condiciones del terreno en Uvita',
        lead: 'El clima y la topografía de Uvita influyen en la orientación de la casa, el diseño de las cubiertas, la ventilación natural y el sistema estructural. Estos factores también permiten anticipar algunas de las condiciones que afectarán la construcción.',
        // the approved Spanish copy writes the thousands with a point and the per cent with a space
        rainYear: (total, share, from, to) => `Uvita recibe aproximadamente ${String(total).replace(/\D/g, '').replace(/\B(?=(\d{3})+(?!\d))/g, '.')} mm de lluvia al año, de los cuales el ${share} % se concentra entre ${from} y ${to}.`,
        rows: [
          { id: 'rain', title: 'Clima y precipitaciones', sum: 'Los aleros amplios, las terrazas cubiertas y un adecuado sistema de evacuación de aguas pluviales son especialmente importantes en esta región.', more: 'La lluvia mes a mes, la época seca y las temperaturas' },
          { id: 'sun', title: 'Orientación solar', sum: 'La protección solar de las fachadas y las cubiertas contribuye a reducir la ganancia de calor en los espacios interiores. Las fachadas orientadas hacia el oeste requieren especial atención por su exposición al sol de la tarde.', more: 'La trayectoria solar en 3D, la salida y la puesta del sol y la energía solar' },
          { id: 'wind', title: 'Viento y ventilación natural', more: 'Rosas de los vientos por época y mapa de viento y sol' },
          { id: 'build', title: 'Mejor época para construir', more: 'Cómo cambia la obra según el mes de inicio' },
          { id: 'site', title: 'El terreno y su entorno', more: 'La zona marítimo terrestre, el mapa y los aeropuertos' },
          { id: 'permits', title: 'Permisos de construcción en Uvita', sum: (muni) => `${muni} es la entidad encargada de otorgar los permisos de construcción en Uvita. Los trámites y requisitos previos dependen de las características del terreno y del tipo de proyecto.`, more: 'Qué permisos necesita y en qué orden' },
        ],
        facts: { sun: ['sun', 'pv'], site: ['lir', 'sjo'], permits: ['canton', 'permits'] },
      },
    },
  },
};
