// An editorial layer for a town page, in both languages: written sections on top of the data the build
// draws for every town. Only the towns listed here change; every other town page comes out of townPage()
// exactly as before. The climate, sun, wind and permit figures are still computed by the build
// (towns-text.mjs): this file holds only the words around them.
//
// Uvita, December 2026: the first test of the layer. The page keeps its URL, title, description, H1,
// structured data and links; the opening, the order and the written sections change, and the technical
// data moves into one compact section with the detail behind <details>.
//
// Rules for the copy (they apply to any town added here):
// - Every project keeps its real place. A project elsewhere is never presented as built or designed in
//   the town. A project still being designed is described as being designed.
// - Project facts come from data/projects.json and nothing else.
// - No long dashes. Spanish uses usted, as the rest of the site.
//
// Figures: `fig` is { project: slug, n } (a project image, captioned with its name and place) or
// { proc: id, cap } (a studio drawing from data/process.json).
// FAQ: `faq.add` holds new questions shown on the page only; the questions the build writes for every town
// stay word for word, because the structured data repeats them. `faq.order` places both: a key of `add`,
// or the index of a town question. The build stops if a town question is left out.

export const EDITORIAL = {
  uvita: {
    en: {
      pitch: {
        label: '(Studio CAVA)',
        title: 'Luxury tropical homes, private villas and boutique hospitality in Costa Rica',
        text: 'Studio CAVA is a boutique architecture and interior design studio specializing in luxury residential architecture, bespoke tropical homes and boutique hospitality projects in Uvita and along Costa Rica’s South Pacific coast.',
      },
      intro: [
        'We work directly with local and international homeowners, from evaluating a property before purchase to architectural design, interior design, permitting and construction oversight.',
        'Our approach combines contemporary tropical architecture, bioclimatic design and a close understanding of the landscape.',
      ],
      sections: [
        {
          id: 'luxury', k: '(Residences)', h2: 'Luxury residential architecture in Uvita',
          p: [
            'Studio CAVA designs luxury homes in Uvita around the relationship between architecture, landscape and the everyday rituals of the people who live there.',
            'A morning swim overlooking the Pacific. Breakfast beneath a generous timber roof. An outdoor shower enclosed by tropical vegetation. A bedroom that opens onto a private garden.',
            'These moments inform the architecture from the earliest sketches. The proportions of a room, the texture of natural materials, the quality of daylight and the transition between interior and exterior spaces shape a personal expression of contemporary tropical luxury.',
          ],
          fig: { project: 'kauhane-house', n: 6 },
        },
        {
          id: 'hillside', k: '(Hillside)', h2: 'Designing hillside homes with ocean views',
          p: [
            'Designing a hillside home in Uvita begins with understanding the relationship between the natural topography, the forest canopy and the Pacific Ocean.',
            'At Studio CAVA, we study the contours of the property through architectural sections, three-dimensional terrain models and site visits. These studies help determine where the house should sit, how it should approach the landscape and which spaces benefit most from the ocean views.',
            'On steep properties, stepped floor levels, lightweight structures and elevated living spaces can reduce excavation, preserve existing vegetation and allow the architecture to follow the natural slope. The position of a single floor can change how the entire house experiences the landscape.',
          ],
          fig: { project: 'santa-teresa-villas', n: 4 },
        },
        {
          id: 'bioclimatic', k: '(Climate)', h2: 'Bioclimatic design for the tropical climate of Uvita',
          p: [
            'Studio CAVA integrates passive design strategies into the architecture of tropical homes in Uvita, where high humidity, intense solar exposure and seasonal rainfall influence how a building performs throughout the year.',
            'We study solar orientation, prevailing winds, rainfall and the surrounding vegetation before defining the building’s orientation and floor plan.',
            'Cross ventilation allows air to move through living spaces. Deep roof overhangs protect glazing from direct sunlight and wind-driven rain. Ventilated roof assemblies and shaded façades can help reduce heat gain and dependence on mechanical cooling.',
            'These architectural decisions contribute to thermal comfort while allowing the house to remain open to its surroundings.',
          ],
          fig: { proc: 'G5', cap: 'A study model by Studio CAVA: the cross breeze, the afternoon sun and the view to the sea.' },
        },
        {
          id: 'indoor-outdoor', k: '(Indoor-outdoor)', h2: 'Indoor-outdoor living in Costa Rica',
          p: [
            'Indoor-outdoor living is central to Studio CAVA’s approach to contemporary tropical architecture in Uvita.',
            'Large sliding openings connect kitchens and living rooms to covered terraces, gardens and swimming pools. Continuous flooring, carefully proportioned roof extensions and integrated landscape design help soften the boundaries between interior and exterior spaces.',
            'In Costa Rica’s South Pacific, a covered terrace can become the most frequently used room in the house. Its depth, orientation and relationship with the prevailing winds influence how comfortably a family can dine outdoors during the afternoon sun or a tropical downpour.',
          ],
          fig: { project: 'kauhane-house', n: 13 },
        },
        {
          id: 'materials', k: '(Materials)', h2: 'Materials and architecture in a tropical environment',
          p: [
            'The selection of materials for a coastal home in Uvita requires careful consideration of humidity, salt exposure, ultraviolet radiation and long-term maintenance.',
            'Studio CAVA works with materials such as exposed concrete, natural stone, timber and steel, exploring how their textures and structural properties contribute to the character of each home.',
            'Timber ceilings bring warmth to shaded outdoor spaces. Operable screens filter sunlight while allowing air to circulate through the building. The way these materials weather over time is part of the architectural design.',
          ],
          fig: { project: 'casa-alcaravan', n: 3 },
        },
      ],
      projects: {
        id: 'projects', k: '(Projects)', h2: 'Selected architectural projects in Costa Rica',
        intro: 'These projects by Studio CAVA are in other parts of Costa Rica. Each one shows a design decision that also applies to a home in Uvita.',
        items: [
          {
            slug: 'santa-teresa-villas', n: 1, place: 'Santa Teresa, Puntarenas, Costa Rica',
            p: [
              'Santa Teresa Villas is a contemporary tropical residential project that Studio CAVA is designing on a wooded hillside above the Pacific Ocean in Santa Teresa.',
              'Instead of cutting into the slope, each of the three villas rests on a light steel frame with minimal footings, so the trees and the terrain stay in place. Deep roofs shade the terraces all day, and sliding timber screens filter the afternoon sun.',
              'The project explores how hillside architecture can bring elevated living spaces close to the trees while opening them to distant ocean views.',
            ],
          },
          {
            slug: 'green-city-amacor', n: 1, place: 'San Rafael, Alajuela, Costa Rica',
            p: [
              'Green City, Amacor is a private residence of 656 m² by Studio CAVA in San Rafael de Alajuela, in Costa Rica’s Central Valley.',
              'A planted courtyard brings daylight and vegetation into the centre of the house. Beside it, a double-height living room holds the stair and opens to a timber kitchen with a long island.',
              'The arrangement shows how a courtyard can carry daylight and views of the garden deep into a large home.',
            ],
          },
          {
            slug: 'negra-mixed-use', n: 1, place: 'Playa Negra, Guanacaste, Costa Rica',
            p: [
              'Negra Mixed Use is a two-storey building of about 700 m² by Studio CAVA for Playa Negra, on the Pacific coast of Guanacaste, combining shops with outdoor space.',
              'The glass ground floor opens to the street, with steps, gardens and boulders at the entrance. The upper floor sits behind timber panels, with terraces between them, under a single deep roof lined with timber.',
              'The deep roof and the terraces beneath it give the upper floor shade and covered outdoor space in a coastal climate.',
            ],
          },
        ],
      },
      studio: {
        id: 'studio', k: '(Studio)', h2: 'About Studio CAVA',
        p: [
          'Studio CAVA is a Costa Rican architecture and interior design studio specializing in bespoke residential architecture, luxury villas and boutique hospitality.',
          'Led by architect Carlos Vinocour, the studio combines contemporary design, climate-responsive architecture and a personal approach to working with homeowners.',
          'With offices in San José and Guanacaste, Studio CAVA works throughout Costa Rica, including Uvita, Dominical, Ojochal and the South Pacific region.',
        ],
        links: [['studio', 'The studio and how we work'], ['founder', 'Carlos Vinocour, architect and founder']],
      },
      abroad: {
        id: 'from-abroad', k: '(From abroad)', h2: 'Designing a home in Uvita from abroad',
        p: [
          'Studio CAVA works with international clients who want to design and build a private home in Uvita while living abroad.',
          'Homeowners work directly with their architect through virtual design meetings, three-dimensional presentations and architectural drawings. Each stage of the design ends with drawings they review and approve at a distance.',
          'Studio CAVA walks the lot in Uvita and coordinates the engineering consultants, the permits and the construction oversight in Costa Rica.',
          'Throughout construction, a report with photos after every site visit, the site logbook and payments checked against the work done let homeowners follow their project from wherever they live. Communication is in English or Spanish.',
        ],
        links: [['intl', 'Architects in Costa Rica for international clients']],
      },
      lot: {
        id: 'before-you-buy', k: '(Before you buy)', h2: 'Evaluating a property in Uvita before purchase',
        p: [
          'Studio CAVA provides architectural site evaluations for clients considering the purchase of land in Uvita and the surrounding Costa Ballena region.',
          'A property with panoramic ocean views may also involve steep access roads, complex foundations, drainage requirements or significant retaining structures.',
          'Our initial site assessment considers topography, solar orientation, access, existing vegetation, preliminary development constraints and the relationship between the proposed home and the landscape. This early study helps homeowners understand what the property can accommodate before committing to a design.',
          'The lot study takes 2 to 4 weeks, at a fixed fee.',
        ],
        links: [['service:lot-study', 'The lot study: what it covers and what you receive']],
        fig: { proc: 'G1', cap: 'A lot study by Studio CAVA, drawn over a drone photo of the land.' },
      },
      costs: {
        id: 'costs', k: '(Costs)', h2: 'How much does it cost to build a luxury home in Uvita?',
        lead: (lo, hi) => `As a reference, Studio CAVA’s cost estimator puts a 250 m² house with a pool in Uvita at about ${lo} to ${hi}, with a high finish, design, permits and VAT.`,
        p: [
          'The final cost depends on the characteristics of the property, the complexity of the structure, the architectural finishes and the amount of outdoor living space.',
          'Hillside properties often require additional consideration for access, foundations, retaining structures and stormwater management. Large roof spans, custom millwork, swimming pools and extensive glazing also influence the overall investment.',
          'Studio CAVA develops preliminary construction cost ranges during the early design process to help homeowners align their architectural ambitions with their available budget.',
        ],
      },
      tech: {
        id: 'climate', k: '(Site data)', h2: 'Climate and site conditions in Uvita',
        lead: 'Studio CAVA studies the environmental conditions of each property in Uvita to inform the orientation, structure and material selection of the architecture. Rainfall patterns, solar exposure, prevailing winds and topography influence both the design of the home and the planning of its construction.',
        titles: ['Climate and rainfall', 'Sun and solar orientation', 'Wind and natural ventilation', 'Construction season', 'Land and site conditions', 'Permits and municipal requirements'],
        rainYear: (total, share, from, to) => `A year in Uvita brings ${total} mm of rain, ${share}% of it from ${from} to ${to}.`,
        rainMeans: 'For the architecture, the rain sets the roof: deep overhangs and covered connections keep a house open and usable through the rainy months.',
        more: { sun: 'The sun path in 3D, sunrise, sunset and solar power', wind: 'Wind roses by season, and the wind and sun map' },
      },
      faq: {
        add: {
          luxury: ['Does Studio CAVA design luxury homes in Uvita?', 'Yes. Studio CAVA specializes in custom luxury homes, contemporary tropical villas and boutique hospitality projects throughout Costa Rica, including Uvita and the South Pacific coast.'],
          hillside: ['Can Studio CAVA design a house on a steep hillside in Uvita?', 'Yes. Studio CAVA studies natural topography, access, drainage and ocean views to develop architectural solutions for sloping properties, including stepped layouts and elevated structures where appropriate.'],
          sustainable: ['Does Studio CAVA specialize in sustainable tropical architecture?', 'Studio CAVA incorporates bioclimatic design principles, natural ventilation, passive solar protection and climate-responsive material selection into its architectural projects in Costa Rica.'],
          usa: ['Can I work with Studio CAVA if I live in the United States or Canada?', 'Yes. Studio CAVA works with international homeowners through remote design meetings, digital presentations, local site visits and construction oversight in Costa Rica.'],
          lot: ['Can you help me evaluate a lot before buying it?', 'Yes. Studio CAVA’s lot study is a preliminary architectural feasibility study: it shows what a property in Uvita can hold, its physical constraints and a preliminary construction cost, in 2 to 4 weeks at a fixed fee.'],
        },
        // town questions: 0 based, 1 abroad, 2 cost, 3 before buying, 4 best time, 5 permits, 6 beach, 7 heat, 8 airports
        order: ['luxury', 0, 1, 'usa', 'hillside', 'sustainable', 2, 'lot', 3, 4, 5, 6, 7, 8],
      },
    },
    es: {
      pitch: {
        label: '(Studio CAVA)',
        title: 'Casas tropicales de lujo, villas privadas y hotelería boutique en Costa Rica',
        text: 'Studio CAVA es un estudio boutique de arquitectura e interiores especializado en arquitectura residencial de lujo, casas tropicales a la medida y proyectos de hotelería boutique en Uvita y en el Pacífico Sur de Costa Rica.',
      },
      intro: [
        'Trabajamos directamente con propietarios locales y del extranjero, desde la evaluación de una propiedad antes de comprarla hasta el diseño arquitectónico, el diseño interior, los permisos y la supervisión de obra.',
        'Nuestro enfoque une la arquitectura tropical contemporánea, el diseño bioclimático y una lectura atenta del paisaje.',
      ],
      sections: [
        {
          id: 'luxury', k: '(Residencias)', h2: 'Arquitectura residencial de lujo en Uvita',
          p: [
            'Studio CAVA diseña casas de lujo en Uvita a partir de la relación entre la arquitectura, el paisaje y los rituales cotidianos de quienes las habitan.',
            'Un baño temprano en la piscina, con el Pacífico al frente. El desayuno bajo un techo amplio de madera. Una ducha exterior rodeada de vegetación tropical. Un dormitorio que se abre a un jardín privado.',
            'Esos momentos orientan la arquitectura desde los primeros croquis. Las proporciones de cada espacio, la textura de los materiales naturales, la calidad de la luz y el paso entre interior y exterior dan forma a una expresión personal del lujo tropical contemporáneo.',
          ],
          fig: { project: 'kauhane-house', n: 6 },
        },
        {
          id: 'hillside', k: '(Ladera)', h2: 'Casas en ladera con vista al mar',
          p: [
            'Diseñar una casa en ladera en Uvita empieza por entender la relación entre la topografía natural, el dosel del bosque y el océano Pacífico.',
            'En Studio CAVA estudiamos las curvas de nivel de la propiedad con secciones arquitectónicas, modelos tridimensionales del terreno y visitas al sitio. Esos estudios ayudan a definir dónde se ubica la casa, cómo se acerca al paisaje y qué espacios aprovechan mejor la vista al mar.',
            'En terrenos de mucha pendiente, los niveles escalonados, las estructuras livianas y los espacios elevados pueden reducir la excavación, conservar la vegetación existente y dejar que la arquitectura siga la pendiente natural. La posición de un solo piso puede cambiar la forma en que toda la casa vive el paisaje.',
          ],
          fig: { project: 'santa-teresa-villas', n: 4 },
        },
        {
          id: 'bioclimatic', k: '(Clima)', h2: 'Diseño bioclimático para el clima tropical de Uvita',
          p: [
            'Studio CAVA integra estrategias pasivas de diseño en la arquitectura de casas tropicales en Uvita, donde la humedad alta, la radiación solar intensa y las lluvias de temporada influyen en el desempeño de un edificio a lo largo del año.',
            'Estudiamos la orientación solar, los vientos predominantes, la lluvia y la vegetación del entorno antes de definir la orientación y la planta del edificio.',
            'La ventilación cruzada permite que el aire recorra los espacios de estar. Los aleros profundos protegen el vidrio del sol directo y de la lluvia con viento. Los techos ventilados y las fachadas en sombra pueden ayudar a reducir la ganancia de calor y la dependencia del aire acondicionado.',
            'Estas decisiones arquitectónicas contribuyen al confort térmico y permiten que la casa se mantenga abierta a su entorno.',
          ],
          fig: { proc: 'G5', cap: 'Una maqueta de estudio de Studio CAVA: la brisa cruzada, el sol de la tarde y la vista al mar.' },
        },
        {
          id: 'indoor-outdoor', k: '(Interior y exterior)', h2: 'Integración entre espacios interiores y exteriores en Costa Rica',
          p: [
            'La integración entre espacios interiores y exteriores es central en la arquitectura tropical contemporánea que Studio CAVA diseña en Uvita.',
            'Grandes puertas corredizas conectan la cocina y la sala con terrazas cubiertas, jardines y piscinas. Los pisos continuos, los aleros bien proporcionados y el paisajismo integrado suavizan el límite entre el interior y el exterior.',
            'En el Pacífico Sur de Costa Rica, una terraza cubierta puede llegar a ser el espacio más usado de la casa. Su profundidad, su orientación y su relación con los vientos predominantes definen qué tan cómodo resulta comer afuera con el sol de la tarde o durante un aguacero.',
          ],
          fig: { project: 'kauhane-house', n: 13 },
        },
        {
          id: 'materials', k: '(Materiales)', h2: 'Materiales y arquitectura en un entorno tropical',
          p: [
            'Elegir los materiales de una casa costera en Uvita exige considerar la humedad, la salinidad, la radiación ultravioleta y el mantenimiento a largo plazo.',
            'Studio CAVA trabaja con materiales como el concreto expuesto, la piedra natural, la madera y el acero, y explora cómo su textura y su comportamiento estructural aportan al carácter de cada casa.',
            'Los cielos de madera dan calidez a los espacios exteriores en sombra. Las celosías móviles filtran el sol y dejan circular el aire por el edificio. La forma en que estos materiales envejecen también es parte del diseño arquitectónico.',
          ],
          fig: { project: 'casa-alcaravan', n: 3 },
        },
      ],
      projects: {
        id: 'projects', k: '(Proyectos)', h2: 'Proyectos de arquitectura seleccionados en Costa Rica',
        intro: 'Estos proyectos de Studio CAVA están en otras zonas de Costa Rica. Cada uno muestra una decisión de diseño que también aplica a una casa en Uvita.',
        items: [
          {
            slug: 'santa-teresa-villas', n: 1, place: 'Santa Teresa, Puntarenas, Costa Rica',
            p: [
              'Santa Teresa Villas es un proyecto residencial de arquitectura tropical contemporánea que Studio CAVA está diseñando en una ladera arbolada de Santa Teresa, con vista al océano Pacífico.',
              'En lugar de cortar la pendiente, cada una de las tres villas descansa sobre un marco de acero liviano con cimientos mínimos, de modo que los árboles y el terreno se conservan. Los techos profundos dan sombra a las terrazas todo el día, y las celosías corredizas de madera filtran el sol de la tarde.',
              'El proyecto explora cómo la arquitectura en ladera puede acercar los espacios elevados a los árboles y abrirlos a la vista lejana del mar.',
            ],
          },
          {
            slug: 'green-city-amacor', n: 1, place: 'San Rafael, Alajuela, Costa Rica',
            p: [
              'Green City, Amacor es una residencia privada de 656 m² de Studio CAVA en San Rafael de Alajuela, en el Valle Central de Costa Rica.',
              'Un patio con plantas lleva la luz del día y la vegetación hasta el centro de la casa. A su lado, una sala de doble altura, con la escalera, se abre a una cocina de madera con una isla larga.',
              'La distribución muestra cómo un patio interior puede llevar la luz y la vista del jardín hasta el fondo de una casa grande.',
            ],
          },
          {
            slug: 'negra-mixed-use', n: 1, place: 'Playa Negra, Guanacaste, Costa Rica',
            p: [
              'Negra Mixed Use es un edificio de dos pisos y unos 700 m² de Studio CAVA para Playa Negra, en la costa pacífica de Guanacaste, que combina locales comerciales con espacios exteriores.',
              'La planta baja de vidrio se abre a la calle, con gradas, jardines y piedras en la entrada. El segundo piso queda detrás de paneles de madera, con terrazas entre ellos, bajo un solo techo profundo forrado de madera.',
              'El techo profundo y las terrazas que cubre dan al segundo piso sombra y espacio exterior techado en un clima costero.',
            ],
          },
        ],
      },
      studio: {
        id: 'studio', k: '(Estudio)', h2: 'Sobre Studio CAVA',
        p: [
          'Studio CAVA es un estudio costarricense de arquitectura e interiores especializado en arquitectura residencial a la medida, villas de lujo y hotelería boutique.',
          'Dirigido por el arquitecto Carlos Vinocour, el estudio combina diseño contemporáneo, arquitectura adaptada al clima y una relación cercana con cada propietario.',
          'Con oficinas en San José y Guanacaste, Studio CAVA trabaja en todo Costa Rica, incluidos Uvita, Dominical, Ojochal y el Pacífico Sur.',
        ],
        links: [['studio', 'El estudio y cómo trabajamos'], ['founder', 'Carlos Vinocour, arquitecto y fundador']],
      },
      abroad: {
        id: 'from-abroad', k: '(Desde el extranjero)', h2: 'Diseñar una casa en Uvita desde el extranjero',
        p: [
          'Studio CAVA trabaja con clientes internacionales que quieren diseñar y construir una casa propia en Uvita mientras viven fuera del país.',
          'Cada propietario trabaja directamente con su arquitecto por medio de reuniones virtuales de diseño, presentaciones tridimensionales y planos arquitectónicos. Cada etapa del diseño termina con planos que el propietario revisa y aprueba a distancia.',
          'Studio CAVA recorre el lote en Uvita y coordina las ingenierías, los permisos y la supervisión de obra en Costa Rica.',
          'Durante la construcción, un informe con fotos después de cada visita, la bitácora de obra y los pagos revisados contra el avance permiten seguir el proyecto desde cualquier lugar. La comunicación es en español o en inglés.',
        ],
        links: [['intl', 'Arquitectos en Costa Rica para clientes internacionales']],
      },
      lot: {
        id: 'before-you-buy', k: '(Antes de comprar)', h2: 'Evaluar una propiedad en Uvita antes de comprarla',
        p: [
          'Studio CAVA hace evaluaciones arquitectónicas de terrenos para clientes que consideran comprar en Uvita y en la zona de Costa Ballena.',
          'Una propiedad con vista panorámica al mar también puede implicar caminos de acceso empinados, fundaciones complejas, requisitos de drenaje o muros de contención importantes.',
          'La evaluación inicial considera la topografía, la orientación solar, el acceso, la vegetación existente, las restricciones preliminares de desarrollo y la relación entre la casa propuesta y el paisaje. Este estudio temprano ayuda a entender qué admite la propiedad antes de comprometerse con un diseño.',
          'El estudio de lote toma de 2 a 4 semanas, por un monto fijo.',
        ],
        links: [['service:lot-study', 'El estudio de lote: qué incluye y qué recibe']],
        fig: { proc: 'G1', cap: 'Un estudio de lote de Studio CAVA, dibujado sobre una foto de dron del terreno.' },
      },
      costs: {
        id: 'costs', k: '(Costos)', h2: '¿Cuánto cuesta construir una casa de lujo en Uvita?',
        lead: (lo, hi) => `Como referencia, el estimador de costos de Studio CAVA sitúa una casa de 250 m² con piscina en Uvita en unos ${lo} a ${hi}, con acabado alto, diseño, permisos e IVA.`,
        p: [
          'El costo final depende de las condiciones de la propiedad, la complejidad de la estructura, los acabados arquitectónicos y la cantidad de espacio exterior.',
          'Los terrenos en ladera suelen requerir atención adicional en accesos, fundaciones, muros de contención y manejo de aguas pluviales. Las luces grandes de techo, la ebanistería a la medida, las piscinas y las superficies amplias de vidrio también influyen en la inversión.',
          'Studio CAVA prepara rangos preliminares de costo de construcción desde las primeras etapas del diseño, para alinear la ambición arquitectónica de cada propietario con su presupuesto.',
        ],
      },
      tech: {
        id: 'climate', k: '(Datos del sitio)', h2: 'Clima y condiciones del sitio en Uvita',
        lead: 'Studio CAVA estudia las condiciones ambientales de cada propiedad en Uvita para orientar la implantación, la estructura y los materiales de la arquitectura. La lluvia, la radiación solar, los vientos predominantes y la topografía influyen tanto en el diseño de la casa como en la planificación de la obra.',
        titles: ['Clima y lluvia', 'Sol y orientación solar', 'Viento y ventilación natural', 'Época para construir', 'El terreno y su entorno', 'Permisos y trámites municipales'],
        rainYear: (total, share, from, to) => `Al año caen en Uvita ${total} mm de lluvia, el ${share}% de ${from} a ${to}.`,
        rainMeans: 'Para la arquitectura, la lluvia define el techo: los aleros profundos y los pasos cubiertos mantienen la casa abierta y habitable en los meses de lluvia.',
        more: { sun: 'El recorrido del sol en 3D, la salida, la puesta y la energía solar', wind: 'Rosas de los vientos por época, y el mapa de viento y sol' },
      },
      faq: {
        add: {
          luxury: ['¿Studio CAVA diseña casas de lujo en Uvita?', 'Sí. Studio CAVA se especializa en casas de lujo a la medida, villas tropicales contemporáneas y proyectos de hotelería boutique en todo Costa Rica, incluidos Uvita y la costa del Pacífico Sur.'],
          hillside: ['¿Studio CAVA puede diseñar una casa en una ladera empinada en Uvita?', 'Sí. Studio CAVA estudia la topografía natural, el acceso, el drenaje y la vista al mar para desarrollar soluciones arquitectónicas en terrenos con pendiente, incluidas plantas escalonadas y estructuras elevadas cuando conviene.'],
          sustainable: ['¿Studio CAVA se especializa en arquitectura tropical sostenible?', 'Studio CAVA incorpora principios de diseño bioclimático, ventilación natural, protección solar pasiva y una selección de materiales adaptada al clima en sus proyectos de arquitectura en Costa Rica.'],
          usa: ['¿Puedo trabajar con Studio CAVA si vivo en Estados Unidos o Canadá?', 'Sí. Studio CAVA trabaja con propietarios internacionales por medio de reuniones de diseño a distancia, presentaciones digitales, visitas al sitio y supervisión de obra en Costa Rica.'],
          lot: ['¿Pueden ayudarme a evaluar un lote antes de comprarlo?', 'Sí. El estudio de lote de Studio CAVA es un estudio preliminar de viabilidad arquitectónica: muestra lo que admite una propiedad en Uvita, sus limitaciones físicas y un costo preliminar de construcción, en 2 a 4 semanas y por un monto fijo.'],
        },
        order: ['luxury', 0, 1, 'usa', 'hillside', 'sustainable', 2, 'lot', 3, 4, 5, 6, 7, 8],
      },
    },
  },
};
