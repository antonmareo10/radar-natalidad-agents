/* The page in English. idioma.js decides the language; with <html lang="en"> this file rewrites the
   static text of index.html before app.js fills in the figures. In Spanish it does nothing.

   Three sources of English text:
   - an element with data-en gets that attribute as its content;
   - any other element with text of its own is looked up in RADAR_EN.text by its Spanish text, with
     every figure the page fills in (an element with data-r) written as #;
   - aria-label, placeholder, title and alt are looked up in RADAR_EN.attr.
   In a translation, {0} is the element's first child element, kept as it is (a figure, a link, a
   code sample), {1} the second, and so on; {1|new text} keeps the child and changes its content.
   tests/agentic/i18n.test.mjs checks that every text of index.html has its English here. */
var RADAR_EN = {
  title: "Radar de natalidad municipal · school-entry forecasts for the Madrid region",
  description: "Open forecast of the children who will start first grade and preschool in each municipality of the Madrid region, with its error measured on school years that have closed.",
  ogTitle: "In 2030, in the south of Madrid, 4 of every 20 first-grade chairs will be empty · Radar de natalidad municipal",
  ogDescription: "About 340 fewer first-grade classrooms in the Madrid region in 2030/31, and we already know where. An open forecast by municipality, with its error measured on school years that have closed.",

  // The headline, word by word: the page animates each word. The last two are the ones that turn coral.
  headline: ["In", "2030,", "in", "the", "south", "of", "Madrid,", "of", "every", "20\u00a0chairs", "in", "first", "grade,", "4\u00a0will\u00a0be", "empty."],
  headlineKey: 2,

  text: {
    "Saltar al contenido": "Skip to content",
    "Ir a un capítulo": "Go to a chapter",
    "Las sillas": "The chairs",
    "Tu municipio": "Your municipality",
    "Cómo funciona": "How it works",
    "La prueba": "The proof",
    "El mapa": "The map",
    "Datos y API": "Data and API",
    "Previsión abierta de alumnos de 1.º en los # municipios con colegio hasta #, con su error medido. Solo datos abiertos de la Comunidad de Madrid.": "An open forecast of first-grade pupils in the {0} municipalities with a primary school, up to {1}, with its error measured. Only open data from the Comunidad de Madrid.",
    "Veinte sillas de una clase de 1.º de primaria vistas desde atrás: dieciséis con un niño y cuatro vacías, como el −21 % previsto en el área Sur.": "Twenty chairs in a first-grade classroom seen from behind: sixteen with a child and four empty, like the −21% forecast in the South area.",
    "Ver 2030": "See 2030",
    "un alumno": "a pupil",
    "una silla vacía en #": "a chair forecast empty in {0}",
    "¿Y en tu municipio?": "And in your municipality?",
    "Ver": "See",
    "La media del área Sur: # en 1.º de primaria de # a #. Escribe tu municipio y la clase se redibuja con sus alumnos, su intervalo y su incertidumbre.": "The South area's average: {0} in first grade from {1} to {2}. Type your municipality and the classroom is redrawn with its pupils, its interval and its uncertainty.",
    "Ver su ficha →": "See its card →",
    "Ver Fuenlabrada": "See Fuenlabrada",
    "¿Cómo habría acertado?": "How would it have done?",
    "Baja y mira dónde": "{0}Scroll down and see where",
    "El mapa 2025→2030": "The map, 2025→2030",
    "API, MCP y datos": "API, MCP and data",
    "Quién lo hace": "Who makes it",
    "La previsión": "The forecast",
    "Unas # aulas de primero menos en 2030, y ya sabemos dónde.": "About {0} fewer first-grade classrooms in 2030, and we already know where.",
    "Son # alumnos de 1.º menos que en #, a 20 por aula. Con un margen del 80 %, entre # y # menos.": "That is a forecast of {0} fewer first-grade pupils than in {1}, at 20 per classroom. With an 80% interval, between {2} and {3} fewer.",
    "Área Sur: # en 1.º de primaria, de # a #.": "South area: {0} in first grade, from {1} to {2}.",
    "1.º de primaria, # frente a #: rojo, baja; azul, sube; atenuado, el intervalo incluye que no cambie. Toca un municipio para ver su ficha.": "First grade, {0} against {1}: {2|red, falls}; {3|blue, rises}; faded, the interval includes no change. Tap a municipality to see its card.",
    "Los niños de 2030 ya han nacido": "The children of 2030 have already been born",
    "Unas # aulas menos": "About {0} fewer classrooms",
    "Y ya sabemos dónde": "And we already know where",
    "Mapa del cambio previsto en 1.º de primaria por municipio. Toca un municipio para ver su ficha.": "Map of the forecast change in first grade by municipality. Tap a municipality to see its card.",
    "Los niños de # ya han nacido: se cuentan.": "The children of {0} {1|have already been born:} {2|they can be counted.}",
    "El método": "The method",
    "niños nacidos en Fuenlabrada en #": "children born in Fuenlabrada in {0}",
    "factor del municipio: quién llega y quién se va entre los 0 y los 6 años, medido en su matrícula de infantil": "the municipality's factor: who arrives and who leaves between ages 0 and 6, measured in its preschool enrolment",
    "alumnos de 1.º en #, entre # y #": "first-grade pupils forecast in {0}, between {1} and {2}",
    "Así se calcula, con Fuenlabrada de ejemplo: los nacidos de # por el factor del municipio dan los alumnos de 1.º de #.": "How it is worked out, with Fuenlabrada as the example: the births of {0} times the municipality's factor give the first-grade pupils of {1}.",
    "Y así acierta, comprobado en cursos ya cerrados.": "And this is how close it gets, checked on school years that have closed.",
    "Suponer que nada cambia": "Assuming nothing changes",
    "El radar": "The radar",
    "Error mediano al prever 1.º de primaria con cinco cursos de antelación en los # municipios grandes, comprobado en cursos ya cerrados.": "Median error when forecasting first grade five school years ahead in the {0} large municipalities, checked on school years that have closed.",
    "Para #, sin usar ese dato, se desvió un # de la cifra provisional publicada.": "For {0}, without using that figure, it was {1} off the provisional figure since published.",
    "Cómo se calcula y dónde falla": "How it is worked out and where it fails",
    "¿Cómo habría acertado en Fuenlabrada?": "How would it have done in Fuenlabrada?",
    "El radar convierte los nacimientos y la matrícula que publica la Comunidad de Madrid en una previsión de cuántos alumnos entrarán en 1.º de primaria y en infantil en cada municipio, con un margen de error medido en cursos que ya han terminado.": "The radar turns the births and the enrolment published by the Comunidad de Madrid into a forecast of how many pupils will start first grade and preschool in each municipality, with a margin of error measured on school years that have already ended.",
    "Mapa y fichas": "Map and cards",
    "Toda la región": "The whole region",
    "Método y error": "Method and error",
    "Para quién": "Who it is for",
    "API y MCP": "API and MCP",
    "Datos y licencias": "Data and licences",
    "Municipio a municipio": "Municipality by municipality",
    "¿Cuántos niños empezarán el colegio en cada municipio?": "How many children will start school in each municipality?",
    "El color muestra el cambio previsto frente al curso #, el último con matrícula publicada. Toca un municipio o elígelo en la lista para ver su ficha.": "The colour shows the forecast change against school year {0}, the last one with published enrolment. Tap a municipality or pick it from the list to see its card.",
    "Etapa": "Stage",
    "1.º de primaria": "First grade",
    "Infantil (3 a 5 años)": "Preschool (ages 3 to 5)",
    "Curso": "School year",
    "Qué colorear": "What to colour",
    "Cambio previsto": "Forecast change",
    "Incertidumbre": "Uncertainty",
    "Municipio": "Municipality",
    "Mapa de los municipios de la Comunidad de Madrid": "Map of the municipalities of the Madrid region",
    "Coroplético del cambio previsto por municipio. La misma información está en la tabla de municipios, debajo del mapa.": "Choropleth of the forecast change by municipality. The same information is in the table of municipalities, below the map.",
    "Tabla de todos los municipios (alternativa al mapa)": "Table of all the municipalities (an alternative to the map)",
    "La caída de nacimientos ya está llegando a primaria": "The fall in births is already reaching primary school",
    "En # nacieron en la Comunidad de Madrid # niños, frente a # en 2008. Los nacidos de cada año llegan a 1.º de primaria seis cursos después, así que la curva gris anticipa la azul.": "In {0}, {1} children were born in the Madrid region, against {2} in 2008. Each year's births reach first grade six school years later, so the grey curve runs ahead of the blue one.",
    "Para el curso # el radar prevé # alumnos de 1.º (entre # y #), un # menos que en #. La caída no es igual en todas partes: en la capital, #; en el resto de la región, #; en el área Sur, #.": "For school year {0} the radar forecasts {1} first-grade pupils (80% interval {2} to {3}), {4} fewer than in {5}. The fall is not the same everywhere: in the city of Madrid, {6}; in the rest of the region, {7}; in the South area, {8}.",
    "Comprobación con un dato que el modelo no usa: para # prevé # alumnos y la cifra provisional publicada por el Instituto de Estadística es # (#). Es un solo punto y además provisional, pero no se ajustó nada para acertarlo.": "A check against a figure the model does not use: for {0} it forecasts {1} pupils, and the provisional figure published by the regional statistics institute is {2} ({3}). It is a single point, and provisional, but nothing was tuned to hit it.",
    "1.º de primaria en la Comunidad de Madrid, por curso": "First grade in the Madrid region, by school year",
    "Ver los datos en una tabla": "See the data in a table",
    "Dónde más cambia (municipios con 100 alumnos de 1.º o más)": "Where it changes most (municipalities with 100 or more first-grade pupils)",
    "Más caída hasta #": "Largest falls up to {0}",
    "Suben o casi no cambian": "Rising or hardly changing",
    "De los # municipios con 100 alumnos de 1.º o más, caen #. En # la caída es clara incluso en el extremo alto del intervalo; la subida es clara en #. Las subidas están donde llegan familias, que es justo donde el método tiende a quedarse corto: podrían ser mayores.": "Of the {0} municipalities with 100 or more first-grade pupils, the forecast falls in {1}. In {2} the fall is clear even at the top of the interval; the rise is clear in {3}. The rises are where families are moving in, which is exactly where the method tends to fall short: they could be larger.",
    "Cómo se calcula y cuánto se equivoca": "How it is worked out and how far off it is",
    "La idea": "The idea",
    "Un niño que empieza 1.º de primaria en el curso 2030/31 nació en 2024, y los nacimientos de 2024 ya están publicados. Pero no basta con contar nacidos: los nacimientos se registran donde vive la madre y los alumnos donde está el colegio, hay familias que se mudan con niños pequeños y pueblos que escolarizan a los de su comarca. Contando solo nacidos, el error mediano en los municipios grandes es del # a tres cursos.": "A child who starts first grade in school year 2030/31 was born in 2024, and the births of 2024 are already published. But counting births is not enough: births are registered where the mother lives and pupils where the school is, some families move with small children, and some towns school the children of the villages around them. Counting births alone, the median error in large municipalities is {0} three school years ahead.",
    "Por eso cada municipio lleva su propio factor, medido en su matrícula de infantil (3 a 5 años): cuántos alumnos tiene por cada niño nacido allí. Ese factor recoge la llegada y salida de familias y la escolarización entre municipios vecinos. La previsión es nacidos seis años antes × factor del municipio × una corrección regional que iguala la escala de infantil con la de 1.º.": "That is why each municipality has its own factor, measured in its preschool enrolment (ages 3 to 5): how many pupils it has for each child born there. The factor captures families arriving and leaving, and children going to school in a neighbouring municipality. The forecast is births six years earlier × the municipality's factor × a regional correction that puts preschool and first grade on the same scale.",
    "Las previsiones se ponen a prueba con origen móvil: se calcula como si estuviéramos en un curso pasado, usando solo lo que se sabía entonces, y se compara con lo que pasó después. Ninguna previsión usa datos posteriores a su fecha; hay un test que lo comprueba.": "The forecasts are tested with a rolling origin: the calculation is made as if we were in a past school year, using only what was known then, and compared with what happened afterwards. No forecast uses data later than its own date; a test checks this.",
    "Probé diez variantes y me quedé con la de menor error mediano medio a 2-6 cursos en los municipios con 50 alumnos de 1.º o más. Ese criterio y tres de las variantes los añadí después de ver los primeros resultados, y la elección se hizo sobre la misma muestra que se mide: sus errores son algo optimistas. Las comprobaciones que no intervinieron en la elección son el dato de #, la serie regional desde 1999 y la cobertura de los intervalos calculada sin la base que se evalúa.": "I tried ten variants and kept the one with the lowest average median error 2 to 6 school years ahead in municipalities with 50 or more first-grade pupils. I added that criterion and three of the variants after seeing the first results, and the choice was made on the same sample that is measured: its errors are somewhat optimistic. The checks that played no part in the choice are the {0} figure, the regional series since 1999 and the coverage of the intervals calculated without the base year being evaluated.",
    "El error, medido": "The error, measured",
    "Error mediano en 1.º de primaria, en % de los alumnos reales, según con cuántos cursos de antelación se hace la previsión. «Nada cambia» es suponer que el curso que viene habrá los mismos alumnos que este.": "Median error in first grade, as a % of the actual pupils, by how many school years ahead the forecast is made. “Nothing changes” means assuming next year will have the same pupils as this one.",
    "Grupos fijos según los alumnos de 1.º en #: grande, 250 o más; mediano, de 50 a 249; pequeño, menos de 50. Cursos contrastados: de # a #.": "Fixed groups by first-grade pupils in {0}: large, 250 or more; medium, 50 to 249; small, fewer than 50. School years checked: {1} to {2}.",
    "Dónde falla": "Where it fails",
    "En los municipios pequeños. Con menos de 50 alumnos de 1.º, dos o tres familias mueven mucho el porcentaje: el error mediano es del # al #. Por eso sus intervalos son muy anchos (ancho mediano del # de la previsión en #, frente al # en los grandes) y conviene leerlos junto a su zona. En infantil, en los pequeños, el método no mejora a suponer que nada cambia.": "In small municipalities. With fewer than 50 first-grade pupils, two or three families move the percentage a lot: the median error goes from {0} to {1}. That is why their intervals are very wide (a median width of {2} of the forecast in {3}, against {4} in the large ones), and they are best read together with the area around them. In preschool, in small municipalities, the method does no better than assuming nothing changes.",
    "En los municipios que ganan familias jóvenes. Cuantos más niños de 0 a 4 años tiene censados por cada nacido, más se queda corto (correlación de Spearman de # entre esa razón y el error con signo, en # municipios). En los medianos, a cinco y seis cursos, el sesgo llega al #.": "In municipalities that are gaining young families. The more children aged 0 to 4 a municipality has in the census for each child born there, the more the forecast falls short (a Spearman correlation of {0} between that ratio and the signed error, in {1} municipalities). In medium municipalities, five and six school years ahead, the bias reaches {2}.",
    "En los que escolarizan a niños de toda la comarca, como Buitrago del Lozoya (error medio del # a 2-4 cursos).": "In those that school the children of a whole district, such as Buitrago del Lozoya (a mean error of {0} 2 to 4 school years ahead).",
    "Cuando cambia el ciclo migratorio. Los intervalos municipales salen de #-#, años de migración estable. En la serie regional, con la razón alumnos/nacidos congelada, el error mediano llegó, según la antelación, hasta el # en 2009-2015, tras la crisis, cuando se fueron familias; con el ciclo estable de 2016 en adelante no pasó del #.": "When the migration cycle turns. The municipal intervals come from {0}-{1}, years of stable migration. In the regional series, with the pupils-to-births ratio frozen, the median error reached, depending on how far ahead, {2} in 2009-2015, after the financial crisis, when families left; in the stable cycle from 2016 onwards it stayed at or below {3}.",
    "No prevé el total de primaria ni la red pública y la concertada por separado, y no baja a los distritos de la capital: el catálogo no publica nacimientos por distrito.": "It does not forecast primary school as a whole, or public and publicly funded private schools separately, and it does not go down to the districts of the city of Madrid: the catalogue does not publish births by district.",
    "Sumar por áreas reduce el error: sumando las previsiones de cada área territorial (Capital, Norte, Sur, Este y Oeste), el error total baja al # a cinco cursos, frente al # de suponer que nada cambia. Los intervalos del 80 % se calibraron con los errores del pasado; calculados sin la base que se evalúa, contienen al real en el # de los casos.": "Adding up by area reduces the error: summing the forecasts of each of the five school areas (Capital, Norte, Sur, Este and Oeste), the total error falls to {0} five school years ahead, against {1} when assuming nothing changes. The 80% intervals were calibrated with past errors; calculated without the base year being evaluated, they contain the actual figure in {2} of cases.",
    "Para quién y cómo se usaría": "Who it is for and how it would be used",
    "Una herramienta para planificar plazas, no un estudio": "A tool for planning school places, not a study",
    "Ayuntamientos": "Town councils",
    "Las concejalías de Educación y de Familia necesitan saber con varios cursos de margen si sobrarán o faltarán plazas en sus colegios y escuelas infantiles: para reconvertir aulas, decidir el uso de un edificio o negociar con la Consejería una ampliación o un cierre de unidades. La ficha de cada municipio da la cifra, su rango y cómo habría acertado en el pasado.": "A council's education and family departments need to know several school years ahead whether their schools and nurseries will have too many or too few places: to convert classrooms, decide the use of a building or negotiate with the regional education department over opening or closing groups. Each municipality's card gives the figure, its range and how the method would have done there in the past.",
    "Consejería de Educación": "Regional education department",
    "La planificación de la red (unidades por centro, cupos de profesorado, conciertos, inversiones) se decide por zonas y con años de antelación. El radar ofrece una primera estimación común y abierta para los # municipios con colegio, que se puede contrastar con los datos internos de escolarización de la propia Consejería.": "Planning the school network (groups per school, teacher allocations, funding agreements, investment) is decided by area and years in advance. The radar offers a first shared, open estimate for the {0} municipalities with a primary school, which can be checked against the department's own internal enrolment data.",
    "Reutilizadores": "Re-users",
    "Periodistas, AMPAs, centros privados y concertados o consultoras pueden usar las tablas y el código sin pedir permiso: todo es abierto y se puede rehacer desde cero con una orden. Las cifras también se pueden leer desde otros programas con la API abierta y el servidor MCP.": "Journalists, parents' associations, private schools and consultancies can use the tables and the code without asking permission: everything is open and can be rebuilt from scratch with one command. Other programs can read the figures too, with the {0|open API and the MCP server}.",
    "Cómo se actualiza cada año": "How it is updated each year",
    "Cuando la Consejería publica la matrícula del curso nuevo (la del curso # se actualizó en el catálogo el #) y el Instituto de Estadística los nacimientos del año (los de #, el #), se ejecuta python -m radar todo.": "When the education department publishes the new school year's enrolment (that of {0} was updated in the catalogue on {1}) and the statistics institute publishes the year's births (those of {2}, on {3}), {4} is run.",
    "El programa vuelve a descargar los ficheros oficiales, deja constancia de la URL, la fecha y la huella SHA-256 de cada uno, mueve la base al último curso, añade un curso más al backtest y regenera las previsiones, los intervalos, esta web y su API.": "The program downloads the official files again, records the URL, the date and the SHA-256 fingerprint of each one, moves the base to the latest school year, adds one more year to the backtest and regenerates the forecasts, the intervals, this website and its API.",
    "La web es un único directorio de ficheros estáticos: se publica copiándolo a cualquier servidor, incluido el del propio portal de datos abiertos.": "The website is a single folder of static files: it is published by copying it to any server, including the open data portal's own.",
    "Coste": "Cost",
    "Datos: 0 €. Todo sale del catálogo de datos abiertos de la Comunidad de Madrid, con licencia CC BY.": "Data: €0. Everything comes from the open data catalogue of the Comunidad de Madrid, under a CC BY licence.",
    "Infraestructura: 0 € si se aloja como web estática; no hay servidor, base de datos ni claves.": "Infrastructure: €0 if hosted as a static site; the forecasts need no server, database or keys.",
    "Cálculo: menos de un minuto en un portátil, con Python y dos librerías libres (pandas y numpy).": "Computation: under a minute on a laptop, with Python and two free libraries (pandas and numpy).",
    "Mantenimiento: una actualización al año, revisar que el portal no haya cambiado el formato y leer las alarmas de la ficha. Lo estimo en unas horas al año.": "Maintenance: one update a year, checking that the portal has not changed the format, and reading the warnings on the cards. I estimate a few hours a year.",
    "Viabilidad comercial: el núcleo es abierto y gratuito; lo que tendría valor de servicio es bajarlo a zonas de escolarización o a centros con datos que no son públicos, e integrarlo en las herramientas de planificación de un ayuntamiento o de la Consejería. Nadie lo usa todavía: es un prototipo.": "Commercial viability: the core is open and free; what would have value as a service is taking it down to school catchment areas or single schools with data that is not public, and building it into the planning tools of a council or the education department. Nobody uses it yet: it is a prototype.",
    "Reutiliza los datos": "Reuse the data",
    "API abierta y servidor MCP: las mismas cifras, para tus programas y tu asistente de IA": "Open API and MCP server: the same figures, for your programs and your AI assistant",
    "Todo lo que enseña esta web está también en ficheros JSON: la previsión de cada municipio con su intervalo del 80 %, el error del backtest y los avisos de fiabilidad de su ficha. Sin claves ni registro, con licencia CC BY 4.0 y generados por el mismo programa que la web, así que nunca dan cifras distintas.": "Everything this website shows is also in JSON files: each municipality's forecast with its 80% interval, the backtest error and the reliability warnings on its card. No keys or sign-up, under a CC BY 4.0 licence, and generated by the same program as the website, so they never give different figures.",
    "API abierta": "Open API",
    "Rutas bajo https://radar-natalidad-agents.vercel.app/api/v1/": "Paths under {0}",
    "Metadatos, licencias, fuentes oficiales y lista de municipios.": "Metadata, licences, official sources and the list of municipalities.",
    "Toda la región: serie, previsión con intervalo y ranking de cambios.": "The whole region: series, forecast with interval and ranking of changes.",
    "Un municipio: serie, previsión de 1.º y de infantil con intervalos, error del backtest y avisos.": "One municipality: series, first-grade and preschool forecasts with intervals, backtest error and warnings.",
    "Las previsiones de 1.º también en el estándar Smart Data Models (FIWARE): una observación estadística SDMX por municipio y curso, con su intervalo, lista para plataformas NGSI-LD. Qué modelo y por qué.": "The first-grade forecasts in the Smart Data Models standard (FIWARE) as well: one SDMX statistical observation per municipality and school year, with its interval, ready for NGSI-LD platforms. {0|Which model and why (in Spanish)}.",
    "Terminal": "Terminal",
    "Copiar": "Copy",
    "Respuesta para Madrid, el municipio elegido en el mapa": "Response for {0}, the municipality chosen on the map",
    "Abrir el JSON": "Open the JSON",
    "La respuesta se carga al llegar a esta sección y cambia al elegir otro municipio.": "The response loads when you reach this section and changes when you choose another municipality.",
    "Documentación de la API: esquema completo y ejemplos": "API documentation: full schema and examples (in Spanish)",
    "Si reutilizas las cifras, cita «Radar de natalidad municipal, a partir de datos abiertos de la Comunidad de Madrid (datos.comunidad.madrid)». Datos con licencia CC BY 4.0 y código con licencia MIT.": "If you reuse the figures, cite “Radar de natalidad municipal, a partir de datos abiertos de la Comunidad de Madrid (datos.comunidad.madrid)”. Data under a CC BY 4.0 licence and code under the MIT licence. The API's field names and texts are in Spanish.",
    "Servidor MCP para asistentes de IA": "MCP server for AI assistants",
    "Con el servidor radar-natalidad, cualquier asistente compatible con MCP consulta el radar y contesta con la cifra, su intervalo y los avisos de la ficha. Es de solo lectura y lee esta misma API.": "With the {0} server, any MCP-compatible assistant can query the radar and answer with the figure, its interval and the card's warnings. It is read-only and reads this same API.",
    "buscar_municipio(texto) encuentra un municipio por nombre o código INE.": "{0} finds a municipality by name or official (INE) code.",
    "prevision_municipio(municipio, nivel) da la previsión de 1.º o de infantil, curso a curso, con su intervalo.": "{0} gives the first-grade or preschool forecast, year by year, with its interval.",
    "fiabilidad_municipio(municipio) cuenta cuánto ha acertado el método en ese municipio y en los de su tamaño.": "{0} tells how far off the method has been in that municipality and in those of its size.",
    "mayores_cambios(n, sentido) lista dónde más baja o sube 1.º de primaria.": "{0} lists where first grade falls or rises most.",
    "Para arrancarlo, desde una copia del repositorio con pip install -r requirements-mcp.txt:": "To start it, from a copy of the repository with {0}:",
    "En el fichero de configuración MCP de tu asistente:": "In your assistant's MCP configuration file:",
    "configuración MCP (JSON)": "MCP configuration (JSON)",
    "Ejemplo con datos reales": "An example with real data (the server answers in Spanish)",
    "«¿Cuántos niños empezarán 1.º de primaria en Fuenlabrada?»": "“How many children will start first grade in Fuenlabrada?”",
    "El asistente llama a prevision_municipio(municipio=\"Fuenlabrada\", nivel=\"1o\"), que responde, entre otras líneas:": "The assistant calls {0}, which answers, among other lines:",
    "Instalación del servidor MCP y ejemplo completo": "Installing the MCP server and a full example (in Spanish)",
    "De dónde sale cada cifra": "Where every figure comes from",
    "Todos los ficheros se descargan de su URL oficial en el catálogo de la Comunidad de Madrid. La fecha es la de la descarga que generó esta versión.": "Every file is downloaded from its official URL in the catalogue of the Comunidad de Madrid. The date is that of the download that generated this version.",
    "desliza →": "swipe →",
    "Código con licencia MIT (repositorio en GitHub). Tablas derivadas con licencia CC BY 4.0, citando como fuente original a la Comunidad de Madrid (datos.comunidad.madrid). Los límites municipales son la capa «Municipios y Distritos de Madrid (2020)» del mismo catálogo (CC BY); los 21 distritos de la capital se funden en uno y las líneas se simplifican para el mapa. Datos generados el #.": "Code under the MIT licence ({0|repository on GitHub}). Derived tables under a CC BY 4.0 licence, citing the Comunidad de Madrid (datos.comunidad.madrid) as the original source. The municipal boundaries are the layer “Municipios y Distritos de Madrid (2020)” from the same catalogue (CC BY); the 21 districts of the city of Madrid are merged into one and the lines are simplified for the map. Data generated on {1}."
  },

  attr: {
    "Abrir el menú": "Open the menu",
    "Cerrar este aviso": "Close this notice",
    "Curso que enseña el mapa": "School year shown on the map",
    "Cómo se calcula": "How it is worked out",
    "Menú": "Menu",
    "Pregunta a los agentes": "Ask the agents",
    "Reproducir el mapa de 2025 a 2030": "Play the map from 2025 to 2030",
    "Respuesta JSON de la API": "JSON response from the API",
    "Secciones de la página": "Sections of the page",
    "Escribe su nombre": "Type its name"
  },

  // Text that stays as it is in English: the site's name and the names of the agents' tools.
  same: ["Radar de natalidad municipal", "EN"],
  sameLike: "^[a-z_]+$"
};

(function () {
  "use strict";
  if (typeof document === "undefined" || document.documentElement.lang !== "en") return;
  var E = RADAR_EN;
  var LETTER = /[A-Za-z\u00c0-\u00d6\u00d8-\u00f6\u00f8-\u00ff]/;
  var SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, CODE: 1, PRE: 1 };
  var tidy = function (s) { return s.replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim(); };

  // the Spanish text of an element, with every figure the page fills in written as #
  function key(el) {
    var out = "";
    for (var n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3) out += n.nodeValue;
      else if (n.nodeType === 1) out += n.hasAttribute("data-r") ? "#" : key(n);
    }
    return out;
  }
  function ownText(el) {
    for (var n = el.firstChild; n; n = n.nextSibling) if (n.nodeType === 3 && LETTER.test(n.nodeValue)) return true;
    return false;
  }
  function put(el) {
    var en = E.text[tidy(key(el))];
    if (!en) return;
    var kids = Array.prototype.slice.call(el.children);
    if (!kids.length) { el.textContent = en; return; }
    el.innerHTML = en.replace(/\{(\d+)(?:\|([^}]*))?\}/g, function (todo, i, nuevo) {
      var k = kids[+i];
      if (!k) return "";
      if (nuevo != null) k.innerHTML = nuevo;
      return k.outerHTML;
    });
  }
  function walk(root) {
    for (var el = root.firstElementChild; el; el = el.nextElementSibling) {
      var tag = el.tagName.toUpperCase();
      if (SKIP[tag]) continue;
      if (tag === "SVG") {
        for (var t = el.firstElementChild; t; t = t.nextElementSibling) {
          var tt = t.tagName.toLowerCase();
          if ((tt === "title" || tt === "desc") && E.text[tidy(t.textContent)]) t.textContent = E.text[tidy(t.textContent)];
        }
        continue;
      }
      if (el.hasAttribute("data-en")) { el.innerHTML = el.getAttribute("data-en"); continue; }
      if (el.hasAttribute("data-r")) continue;
      if (el.classList.contains("titular")) { headline(el); continue; }
      if (ownText(el)) put(el); else walk(el);
    }
  }
  // the headline keeps one span per word, which is what the page animates
  function headline(h1) {
    var n = E.headline.length;
    h1.innerHTML = E.headline.map(function (w, i) {
      return '<span class="pal' + (i >= n - E.headlineKey ? " clave" : "") + '" style="--w:' + i + '"><span>' + w + "</span></span>";
    }).join(" ");
  }
  function attrs() {
    ["aria-label", "placeholder", "title", "alt"].forEach(function (a) {
      Array.prototype.forEach.call(document.querySelectorAll("[" + a + "]"), function (el) {
        var en = E.attr[el.getAttribute(a)];
        if (en) el.setAttribute(a, en);
      });
    });
  }
  function head() {
    document.title = E.title;
    var meta = function (sel, v) { var m = document.querySelector(sel); if (m) m.setAttribute("content", v); };
    meta('meta[name="description"]', E.description);
    meta('meta[property="og:locale"]', "en_GB");
    meta('meta[property="og:title"]', E.ogTitle);
    meta('meta[name="twitter:title"]', E.ogTitle);
    meta('meta[property="og:description"]', E.ogDescription);
    meta('meta[name="twitter:description"]', E.ogDescription);
  }
  function toggle() {
    var a = document.getElementById("idioma");
    if (!a) return;
    a.textContent = "ES";
    a.setAttribute("href", "?lang=es");
    a.setAttribute("hreflang", "es");
    a.setAttribute("lang", "es");
    a.setAttribute("aria-label", "Leer esta página en español");
  }

  head();
  toggle();
  walk(document.body);
  attrs();
})();
