# BugScout AI — Especificación de Sistema, Descripción y Arquitectura

**Versión:** 1.1  
**Fecha:** Abril 2026  
**Stack principal:** Vercel AI SDK · agent-browser (Vercel Labs) · CrewAI · Fireworks.ai

---

## 1. Visión General

BugScout AI es un sistema de búsqueda y análisis de vulnerabilidades web orquestado por inteligencia artificial. El usuario interactúa mediante un **chat conversacional** en lenguaje natural, describiendo el objetivo que desea analizar —una URL, un dominio, un rango de IPs— y el sistema despliega automáticamente una cadena de agentes especializados que trabajan de forma coordinada para descubrir, explotar y reportar vulnerabilidades de seguridad.

El sistema está pensado para equipos de seguridad ofensiva, profesionales de bug bounty y auditores, proporcionando una plataforma que combina la flexibilidad del razonamiento de un LLM con la precisión de herramientas de pentesting automatizadas. No reemplaza al experto humano: lo amplifica, delegando las tareas repetitivas y de exploración masiva a los agentes mientras el analista se concentra en interpretar resultados y tomar decisiones estratégicas.

### 1.1 Propuesta de Valor

- **Adaptación al contexto:** los payloads de ataque se seleccionan y ajustan dinámicamente según las tecnologías detectadas en el objetivo, no son listas estáticas predefinidas.
- **Investigación viva de técnicas:** antes de validar hipótesis, el Exploit Crew ejecuta una fase de investigación online sobre fuentes públicas para identificar técnicas, patrones y familias de payloads recientes relevantes para el objetivo analizado.
- **Inteligencia acumulativa:** cada fase del análisis enriquece la siguiente. El reconocimiento informa la explotación; la inteligencia OSINT informa los CVEs a verificar.
- **Visibilidad total:** el analista ve en tiempo real qué agente está trabajando, qué está ejecutando en el browser y qué ha encontrado, sin esperar a que todo el proceso termine.
- **Resultados accionables:** el reporte final incluye severidades CVSS, evidencias, impacto de negocio y remediaciones concretas, no solo una lista de hallazgos brutos.

---

## 2. Alcance Funcional

### 2.1 Qué puede hacer el sistema

| Capacidad | Descripción |
|---|---|
| Reconocimiento de superficie | Mapeo completo de formularios, endpoints, parámetros URL, links, estructura de navegación |
| Fingerprinting tecnológico | Identificación de frameworks JS, CMS, servidor web, librerías, versiones, WAF presente |
| Descubrimiento de APIs | Captura dinámica de llamadas XHR/fetch para revelar endpoints de backend no documentados |
| Análisis de cabeceras HTTP | Auditoría de headers de seguridad: CSP, HSTS, X-Frame-Options, cookies y sus flags |
| Explotación XSS | Pruebas de Cross-Site Scripting reflejado, almacenado y basado en DOM con payloads adaptados al framework frontend detectado |
| Inyección SQL | Pruebas en formularios y parámetros URL, con payloads específicos por motor de base de datos (MySQL, PostgreSQL, MSSQL, Oracle) |
| LFI / Path Traversal | Detección de inclusión local de archivos en parámetros que cargan recursos |
| SSRF | Detección de Server-Side Request Forgery forzando peticiones hacia servidores controlados |
| Bypass de autenticación | Acceso directo a recursos protegidos, IDOR, manipulación de sesión, análisis de tokens JWT |
| Open Redirect | Detección de redirecciones no controladas en parámetros de retorno |
| OSINT de subdominios | Descubrimiento de subdominios via Certificate Transparency (crt.sh) |
| CVEs por tecnología | Consulta automatizada a NVD para vulnerabilidades conocidas del stack detectado |
| Endpoints históricos | Consulta a Wayback Machine para descubrir rutas que existieron en versiones anteriores |
| Reporte ejecutivo | Documento final con hallazgos priorizados por CVSS, impacto y remediaciones |
| Investigación previa de técnicas | Búsqueda online de técnicas recientes, write-ups públicos, advisories, documentación de frameworks y validaciones contextualizadas antes de la fase activa de explotación |

### 2.2 Qué NO hace el sistema

- No realiza explotación de vulnerabilidades de red (no es un escáner de puertos ni de servicios).
- No modifica ni destruye datos en el objetivo (es un sistema de detección, no de explotación destructiva).
- No opera sobre objetivos sin que el usuario haya aceptado explícitamente el disclaimer de autorización.
- No garantiza cobertura del 100% de vulnerabilidades existentes; es una herramienta de apoyo, no un sustituto de auditoría manual completa.

---

## 3. Arquitectura del Sistema

El sistema se organiza en cuatro capas horizontales, cada una con responsabilidades bien delimitadas y tecnología específica.

```
┌──────────────────────────────────────────────────────────────────┐
│  CAPA 1 — INTERFAZ DE USUARIO                                    │
│  Next.js App Router · Vercel AI SDK UI (useChat)                 │
│  Chat streaming · Tool invocation cards · Live browser preview   │
└─────────────────────────────┬────────────────────────────────────┘
                              │ HTTP SSE streaming
                              ▼
┌──────────────────────────────────────────────────────────────────┐
│  CAPA 2 — ORQUESTADOR LLM                                        │
│  Vercel AI SDK Core (streamText) · Fireworks.ai LLM              │
│  Tool definitions (Zod) · maxSteps loop · System prompt          │
└─────────────────────────────┬────────────────────────────────────┘
                              │ HTTP REST (tool calls → FastAPI)
                              ▼
┌──────────────────────────────────────────────────────────────────┐
│  CAPA 3 — ORQUESTADOR DE AGENTES                                 │
│  CrewAI Flow (Python) · BugHuntingState · Crews especializados   │
│  Recon Crew · Intelligence Crew · Exploit Crew · Report Crew     │
└─────────────────────────────┬────────────────────────────────────┘
                              │ CLI / subprocess
                              ▼
┌──────────────────────────────────────────────────────────────────┐
│  CAPA 4 — EJECUCIÓN EN NAVEGADOR                                 │
│  agent-browser (Vercel Labs) · Chromium headless                 │
│  DOM interaction · Network capture · JS eval · Screenshots       │
│                          │                                        │
│                          ▼                                        │
│               [ OBJETIVO WEB ]                                   │
└──────────────────────────────────────────────────────────────────┘
```

### 3.1 Flujo de Ejecución End-to-End

1. El usuario escribe en el chat: *"Analiza https://target.com, busca XSS y SQLi en los formularios"*.
2. Vercel AI SDK UI envía el mensaje al API Route del backend Next.js.
3. `streamText` procesa el mensaje con el LLM de Fireworks.ai, que interpreta la instrucción y decide invocar la tool `launchRecon`.
4. La tool hace una llamada HTTP al microservicio Python FastAPI.
5. FastAPI instancia el `BugHuntingFlow` de CrewAI y lo lanza de forma asíncrona.
6. El Flow ejecuta el **Recon Crew** y el **Intelligence Crew** en paralelo.
7. Los agentes dentro de cada Crew usan `agent-browser` para navegar el objetivo, extraer datos y capturar tráfico de red.
8. Los resultados se acumulan en el estado global del Flow (`BugHuntingState`).
9. Antes de la validación activa, el Flow lanza una subfase de **Exploit Intelligence** dentro del Exploit Crew para investigar online técnicas, bypasses, variantes de validación y señales recientes vinculadas al stack y a la superficie detectada.
10. Esa investigación produce un paquete de hipótesis priorizadas, familias de payloads, criterios de verificación y niveles de confianza, todo referenciado al estado del objetivo y a la frescura de las fuentes.
11. Con ese paquete, los agentes de explotación ejecutan validaciones activas mínimas, adaptadas al contexto y documentan evidencias.
12. Finalmente, el **Report Crew** consolida todos los hallazgos en un reporte estructurado.
13. El LLM recibe el reporte y lo presenta al usuario en el chat con formato legible, resaltando los hallazgos críticos.
14. Todo el proceso se refleja en tiempo real en la interfaz: el usuario ve cards de progreso para cada tool call activa.

---

## 4. Capa 1 — Interfaz de Usuario (Vercel AI SDK UI)

### 4.1 Tecnología y características utilizadas

La interfaz se construye sobre **Next.js App Router** usando el hook `useChat` de `@ai-sdk/react`. Este hook gestiona de forma transparente el estado del historial de mensajes, el streaming de tokens, las tool invocations y el manejo de errores.

**Características clave de Vercel AI SDK UI aprovechadas:**

**`useChat` con `maxSteps: 20`**
Por defecto, un ciclo de chat es: mensaje del usuario → respuesta del LLM. Con `maxSteps: 20`, el SDK permite que el LLM ejecute hasta 20 rondas de tool calls consecutivas sin intervención del usuario. Esto es esencial para BugScout: el LLM puede lanzar recon, esperar resultados, lanzar exploit, esperar más resultados y generar el reporte, todo en un solo turn de conversación desde la perspectiva del usuario.

**`toolInvocations` — Generative UI en tiempo real**
Cada mensaje del asistente puede contener `toolInvocations`, un array de objetos que describe qué tool está siendo llamada, con qué parámetros y cuál fue el resultado. BugScout usa este array para renderizar **cards de progreso dinámicas**: mientras el Recon Crew trabaja, el usuario ve una card con el spinner "🔍 ScoutAgent navegando objetivo...". Cuando termina, la card se transforma mostrando el resumen de hallazgos. Esto convierte el chat en una interfaz de monitoreo de misión en vivo.

**Streaming con `toDataStreamResponse`**
El backend devuelve un `DataStreamResponse` que el hook `useChat` consume mediante Server-Sent Events (SSE). Los tokens del LLM llegan al cliente uno a uno, y las actualizaciones de tool calls llegan como eventos de datos intercalados. El usuario nunca espera una pantalla en blanco: siempre hay información fluyendo.

**`onToolCall` callback**
Permite ejecutar lógica en el cliente cuando el LLM invoca una herramienta. BugScout lo usa para actualizar un panel lateral de estado de la misión y para habilitar el stream de preview del browser cuando `launchRecon` o `launchExploit` se activan.

### 4.2 Experiencia de usuario

La interfaz presenta tres zonas principales:

- **Panel de chat central:** conversación con el LLM orquestador, donde el analista da instrucciones y recibe actualizaciones narrativas.
- **Panel de tool cards:** muestra el estado de cada crew (Reconocimiento, Inteligencia, Explotación) con indicadores visuales de progreso y resúmenes de hallazgos parciales.
- **Panel de browser preview:** streaming en vivo del Chromium headless ejecutando las pruebas, transmitido vía WebSocket desde `agent-browser stream enable`.

---

## 5. Capa 2 — Orquestador LLM (Vercel AI SDK Core + Fireworks.ai)

### 5.1 El LLM como director de operaciones

El núcleo inteligente del sistema es un **LLM de Fireworks.ai** (modelo `llama-v3p1-405b-instruct` o equivalente) que actúa como el "director de operaciones" de la misión. No ejecuta las pruebas directamente — las delega a los crews de CrewAI a través de herramientas (tools). Su rol es:

- **Interpretar** la instrucción del analista en lenguaje natural.
- **Planificar** la secuencia de operaciones (siempre recon antes de exploit).
- **Adaptar** el plan en función de los resultados intermedios (si el recon revela un formulario de login, añadir auth bypass al plan).
- **Comunicar** los resultados al analista de forma clara y priorizada.

**Características de Vercel AI SDK Core utilizadas:**

**`streamText` con provider abstraction**
Fireworks.ai expone una API compatible con el formato OpenAI. Vercel AI SDK usa `createOpenAI` apuntando al endpoint de Fireworks, lo que permite cambiar de modelo (a GPT-4, Claude, Gemini) con una sola línea de código. Toda la lógica de streaming, tool calling y gestión de contexto es transparente al proveedor.

**Tool definitions con Zod schemas**
Las cuatro herramientas del sistema (`launchRecon`, `launchExploit`, `launchIntelligence`, `getReport`) se definen con schemas Zod que tipan exactamente los parámetros que el LLM debe proporcionar. El SDK serializa estos schemas como JSON Schema para el LLM, garantizando que las invocaciones sean válidas y tipadas en tiempo de ejecución.

**System prompt especializado**
El system prompt instruye al LLM en el rol de experto en seguridad ofensiva, establece el protocolo de operación (recon siempre primero), le enseña a adaptar payloads al contexto y le recuerda las restricciones éticas. Este prompt es la "personalidad" del orquestador.

**Language Model Middleware**
El SDK permite interponer middleware en todas las llamadas al LLM. BugScout usa esto para:
- Logging completo de cada invocación (inputs, outputs, tokens usados) para auditoría.
- Rate limiting para evitar costos excesivos en objetivos muy grandes.
- Caché de respuestas de reconocimiento para no re-analizar el mismo objetivo.

### 5.2 Integración con Fireworks.ai

Fireworks.ai ofrece inferencia de alta velocidad sobre modelos open-source de gran tamaño. Las razones de su elección para BugScout son:

- **Velocidad:** latencia reducida en first token, crítica para la experiencia de streaming.
- **Contexto largo:** capacidad de manejar contextos de hasta 128K tokens, necesario para acumular el historial completo de una misión de bug hunting extensa.
- **Tool calling nativo:** soporte de function calling estructurado, compatible con el formato que espera AI SDK.
- **Coste:** significativamente más económico que modelos propietarios equivalentes para uso intensivo.

---

## 6. Capa 3 — Orquestador de Agentes (CrewAI Flow)

### 6.1 Arquitectura de Flow y Estado

CrewAI Flow es el componente que coordina la ejecución de los cuatro crews especializados. No es un simple pipeline secuencial — es un **grafo de ejecución con estado compartido** que puede ejecutar ramas en paralelo y tomar decisiones dinámicas.

**`BugHuntingState` — Estado global de la misión**
Es un modelo Pydantic que persiste a lo largo de toda la misión. Actúa como la "memoria de trabajo" compartida entre todos los crews:

| Campo del estado | Tipo | Propósito |
|---|---|---|
| `session_id` | string | Identificador único de la misión |
| `target_url` | string | Objetivo principal de la misión |
| `technologies` | lista | Stack tecnológico detectado (alimenta la selección de payloads) |
| `forms` | lista de objetos | Formularios descubiertos con sus campos (superficie de ataque para XSS/SQLi) |
| `endpoints` | lista | Todos los endpoints y rutas descubiertas |
| `headers` | dict | Headers HTTP del servidor (para análisis de seguridad) |
| `cookies` | lista | Cookies y sus atributos de seguridad |
| `subdomains` | lista | Subdominios descubiertos via OSINT |
| `cves` | lista | CVEs relevantes para el stack detectado |
| `exploit_research_queries` | lista | Consultas generadas para investigar técnicas recientes y específicas del objetivo |
| `exploit_research_sources` | lista | Fuentes públicas seleccionadas y normalizadas para la fase de Exploit Intelligence |
| `exploit_hypotheses` | lista | Hipótesis de ataque priorizadas, familias de payloads y criterios de verificación derivados de la investigación |
| `vulnerabilities` | lista | Hallazgos acumulados de todos los crews de explotación |
| `exploit_rounds` | int | Contador para limitar iteraciones de explotación |
| `recon_complete` | bool | Flag de sincronización para el reporte final |

**Decoradores `@start` y `@listen`**
El Flow usa decoradores declarativos para definir el grafo de ejecución. `@start()` marca el punto de entrada. `@listen("evento")` suscribe una función a un evento, ejecutándola cuando ese evento se emite. Dos funciones pueden escuchar el mismo evento, lo que CrewAI interpreta como ejecución paralela automática.

En BugScout, `run_reconnaissance` y `run_intelligence` ambas escuchan el evento `"mission_initialized"`, por lo que se ejecutan en paralelo desde el inicio: mientras los agentes navegan el sitio, los agentes de OSINT consultan fuentes externas simultáneamente.

### 6.2 Los Cuatro Crews Especializados

#### Crew de Reconocimiento

**Misión:** Mapear completamente la superficie de ataque del objetivo mediante interacción directa con la aplicación web.

Está compuesto por tres agentes con roles complementarios:

**Web Scout Specialist**
Es el explorador principal. Su trabajo es navegar la aplicación como un usuario real pero con ojo de pentester. Visita todas las páginas accesibles, extrae formularios con todos sus campos (nombres, tipos, métodos HTTP), sigue todos los links hasta la profundidad configurada, identifica áreas de autenticación (login, registro, recuperación de contraseña) y busca comentarios HTML que puedan revelar información sensible como rutas internas, nombres de desarrolladores o credenciales hardcodeadas.

**Technology Fingerprinting Expert**
Se especializa en identificar con precisión el stack tecnológico. Analiza los headers HTTP de respuesta buscando `Server`, `X-Powered-By` y otros indicadores de versión. Examina los meta tags del HTML (especialmente `generator`). Detecta la presencia de frameworks JavaScript analizando variables globales del `window` object. Identifica CMS como WordPress por la estructura de URLs y rutas de recursos. Analiza las cookies para verificar si tienen los flags de seguridad correctos (`HttpOnly`, `Secure`, `SameSite`). Detecta la presencia de WAF analizando respuestas a caracteres especiales.

**API & Endpoint Discovery Specialist**
Su función es revelar la arquitectura de backend oculta. Navega la aplicación mientras captura todo el tráfico de red, filtrando las peticiones XHR y fetch que revelan APIs REST o GraphQL no documentadas. Analiza el código JavaScript cargado en busca de rutas hardcodeadas, variables de configuración y claves de API expuestas. Documenta todos los parámetros encontrados en URLs y cuerpos de petición, especialmente los que parecen sensibles: `id`, `user_id`, `token`, `admin`, etc.

#### Crew de Inteligencia

**Misión:** Recopilar inteligencia de fuentes externas sin interactuar directamente con el objetivo (reconocimiento pasivo).

Se ejecuta en paralelo con el Crew de Reconocimiento para maximizar la eficiencia temporal.

**OSINT Intelligence Analyst**
Trabaja exclusivamente con fuentes públicas. Consulta **crt.sh** para descubrir todos los subdominios del objetivo mediante el análisis de registros de Certificate Transparency: cada certificado TLS emitido para el dominio queda registrado públicamente, revelando subdominios que podrían no estar linkados desde ningún lugar. Consulta **Wayback Machine** para obtener un historial de URLs del sitio, buscando endpoints que existían en versiones anteriores y que podrían seguir activos pero no aparecer en la interfaz actual. Analiza los headers de seguridad HTTP del objetivo para identificar misconfiguraciones.

**CVE & Vulnerability Intelligence Specialist**
Una vez que el Recon Crew identifica el stack tecnológico, este agente consulta la **National Vulnerability Database (NVD)** para cada tecnología detectada, buscando CVEs con CVSS score igual o superior a 7.0. Para cada CVE relevante, documenta la versión afectada, la compara con la versión detectada en el objetivo, evalúa la disponibilidad de exploits públicos y sugiere cómo verificar la explotabilidad.

#### Crew de Explotación

**Misión:** verificar activamente las vulnerabilidades en las superficies de ataque identificadas, pero solo después de una fase de investigación online contextualizada que refine y actualice las técnicas de validación para ese objetivo concreto.

Es el crew más complejo del sistema porque combina razonamiento ofensivo, investigación externa, validación controlada y documentación de evidencia. Su principio operativo deja de ser “seleccionar payloads desde una biblioteca fija” y pasa a ser “investigar primero, priorizar después y validar al final”.

**Subfase de Exploit Intelligence**
Antes de cualquier prueba activa, el Exploit Crew ejecuta una subfase de investigación avanzada online. Esta subfase usa como entrada el estado acumulado en `BugHuntingState`: tecnologías detectadas, versiones inferidas, formularios, endpoints, parámetros, headers, cookies, señales de WAF, CVEs relevantes, subdominios y endpoints históricos. Con ese contexto, genera consultas de investigación específicas del objetivo y busca información reciente y pública sobre técnicas de validación, bypasses observados, errores de configuración típicos, cambios recientes en frameworks y familias de payloads asociadas a ese stack.

La investigación no se limita a una búsqueda genérica. Se orienta al objetivo concreto. Por ejemplo, si el estado indica un frontend React con formularios multipart, un backend PHP o Laravel, presencia de WAF y determinados headers, el crew formula consultas específicas para ese conjunto de señales y prioriza fuentes que ayuden a entender cómo validar hipótesis en ese contexto técnico exacto. El resultado no es una colección indiscriminada de payloads, sino un **paquete de inteligencia de explotación** con hipótesis priorizadas, familias de pruebas, criterios de éxito, riesgos de ruido y nivel de frescura de cada fuente.

**Fuentes de investigación utilizadas**
La subfase de Exploit Intelligence trabaja con una política de fuentes permitidas y priorizadas. Entre ellas se incluyen: documentación oficial de frameworks y librerías, advisories de seguridad de fabricantes, bases de datos de CVEs, write-ups públicos de investigación, changelogs, notas de versiones, discusiones técnicas indexadas por motores de búsqueda y documentación pública de mitigaciones o bypasses conocidos. El objetivo de esta combinación es equilibrar actualidad, confiabilidad y aplicabilidad al objetivo.

**Pipeline de selección de técnicas**
La selección ya no ocurre en un único paso. Se organiza como un pipeline de seis etapas:

1. **Derivación de consultas:** a partir del estado, el crew construye consultas precisas combinando tecnología, versión estimada, patrón funcional, tipo de input y señales defensivas.
2. **Recuperación de fuentes:** lanza búsqueda online sobre fuentes públicas y recoge resultados recientes y relevantes.
3. **Normalización y deduplicación:** convierte la información obtenida en un formato interno común, elimina duplicados y descarta material irrelevante o de baja confianza.
4. **Scoring contextual:** puntúa cada técnica según afinidad con el objetivo, frescura temporal, compatibilidad con el stack, coste de validación y probabilidad de generar ruido.
5. **Construcción de hipótesis:** sintetiza un conjunto limitado de familias de payloads y secuencias de prueba ordenadas por valor esperado.
6. **Validación controlada:** solo entonces los agentes de explotación ejecutan comprobaciones mínimas y progresivas, empezando por señales de baja intrusividad antes de escalar.

**Exploit Research Analyst**
Este agente nuevo es el responsable de la subfase de Exploit Intelligence. Su misión es investigar online qué técnicas son más relevantes y recientes para el objetivo concreto, traducir ese conocimiento a hipótesis accionables y alimentar al resto del crew con un paquete de contexto actualizado. No prueba directamente vulnerabilidades; prepara el terreno para que las pruebas posteriores sean más precisas y menos ruidosas.

**Injection Attack Specialist**
Deja de depender de listas estáticas y consume el paquete de inteligencia generado por el Exploit Research Analyst. Su trabajo consiste en ejecutar validaciones progresivas sobre formularios, parámetros y flujos de entrada según la priorización contextual, observando siempre señales verificables de comportamiento y documentando el resultado con evidencia reproducible.

**Authentication & Authorization Tester**
Utiliza la investigación previa para centrar el esfuerzo en flujos de login, recuperación, invitaciones, cambios de rol y recursos identificados en el estado como especialmente sensibles. En lugar de recorrer de forma uniforme todas las hipótesis, prioriza aquellas combinaciones donde la investigación externa y el contexto del objetivo sugieren una mayor probabilidad de fallo de control de acceso.

**File Inclusion & SSRF Specialist**
Toma las hipótesis de inclusión y acceso indirecto a recursos del paquete de inteligencia de explotación y las valida de forma contenida. También cruza la información con rutas históricas, patrones de carga de ficheros, renderizado de plantillas y señales de infraestructura que hayan aparecido durante el reconocimiento y la fase OSINT.

**Gobernanza y límites de seguridad**
La fase de investigación previa tiene reglas explícitas. Solo utiliza fuentes públicas y permitidas; registra de qué fuente sale cada hipótesis; puntúa la frescura de la información para no sobreponderar técnicas obsoletas; y separa claramente "señales de investigación" de "pruebas confirmadas". Además, el sistema puede exigir confirmación humana antes de ejecutar validaciones de mayor impacto y puede limitar automáticamente la intrusividad cuando el objetivo tiene protecciones sensibles o un scope estrecho.

**Resultado de la subfase**
La salida formal de esta fase es un objeto de inteligencia de explotación incorporado al estado global. Este objeto contiene: consultas ejecutadas, fuentes utilizadas, técnicas priorizadas, familias de payloads, supuestos sobre el objetivo, criterios de validación, evidencia documental de la investigación y nivel de confianza. Ese artefacto se convierte en el punto de partida de toda la fase activa de explotación y mejora sustancialmente la calidad del reporte final.

#### Crew de Reporting

**Misión:** Consolidar todos los hallazgos en un reporte de seguridad profesional, estructurado y accionable.

El **Security Report Writer** recibe el estado completo de la misión y genera un documento con:

- **Executive Summary:** explicación del riesgo global en lenguaje no técnico, adecuado para dirección y C-Suite.
- **Risk Rating global:** calificación consolidada (Critical / High / Medium / Low / Informational).
- **Hallazgos individuales:** cada vulnerabilidad documentada con título descriptivo, severidad y vector CVSS 3.1, URL y parámetro afectado, payload de prueba de concepto, evidencia (screenshot o respuesta HTTP), impacto en el negocio y pasos de remediación específicos para el stack tecnológico del objetivo.
- **Superficie de ataque:** resumen de la tecnología, endpoints y formularios descubiertos.
- **Top 5 recomendaciones:** las acciones más urgentes priorizadas por impacto y facilidad de remediación.

---

## 7. Capa 4 — Ejecución en Navegador (agent-browser)

### 7.1 Qué es agent-browser

`agent-browser` es una herramienta CLI de Vercel Labs para automatización de navegador diseñada específicamente para ser usada por agentes de IA. A diferencia de Playwright o Puppeteer, que están orientados a tests de software, agent-browser está optimizado para ser invocado desde la línea de comandos por un proceso externo (en este caso, los agentes CrewAI) y devuelve sus resultados en JSON estructurado que el LLM puede interpretar.

### 7.2 Capacidades utilizadas en BugScout

**Snapshot de accesibilidad (`snapshot -i`)**
Genera una representación textual del DOM de la página en formato de árbol de accesibilidad. Es la forma más eficiente de que un LLM "vea" una página web: en lugar de parsear miles de líneas de HTML, recibe una representación semántica compacta que identifica todos los elementos interactivos (botones, formularios, links, inputs) con sus roles y nombres. Esto permite que el Scout Agent razone sobre qué elementos son relevantes para el análisis de seguridad.

**Evaluación de JavaScript (`eval <código>`)**
Permite ejecutar JavaScript arbitrario en el contexto de la página y recibir el resultado en JSON. Es la herramienta más poderosa de BugScout para extracción de datos: los agentes usan `eval` para extraer todos los formularios con sus campos, detectar variables globales de frameworks, buscar comentarios HTML con información sensible, verificar si un payload XSS fue ejecutado (comprobando si se creó un elemento marcador en el DOM) y extraer todos los links de la página para el crawling.

**Interacción con formularios (`fill`, `click`, `select`)**
Permite rellenar campos de formularios con valores arbitrarios (incluyendo payloads de ataque) y enviarlos. El agente de inyección usa `fill` para insertar payloads XSS y SQLi en cada campo identificado, simula el envío del formulario y luego evalúa el resultado para verificar si la vulnerabilidad se materializó.

**Captura de tráfico de red (`network requests`, `network har`)**
Captura todas las peticiones HTTP realizadas por la página durante la navegación. Esto es fundamental para el Endpoint Mapper Agent: al navegar la aplicación normalmente, captura todas las llamadas a APIs de backend que el frontend hace de forma dinámica — endpoints que nunca aparecen en el HTML estático. El formato HAR permite exportar todo el tráfico capturado para análisis posterior.

**Intercepción y modificación de peticiones (`network route`)**
Permite registrar interceptors sobre patrones de URL para modificar peticiones antes de que lleguen al servidor o falsificar respuestas. BugScout lo usa para parameter tampering: el agente de autenticación puede interceptar la petición de login, modificar el cuerpo (cambiar `role: "user"` por `role: "admin"`) y observar si el servidor acepta el valor manipulado.

**Screenshots (`screenshot --full`)**
Genera capturas de pantalla de la página completa. Son la evidencia visual de las vulnerabilidades encontradas: cuando un XSS se ejecuta y aparece un alert, el agente toma screenshot inmediatamente para documentar el hallazgo con prueba visual irrefutable.

**Cookies (`cookies --json`)**
Extrae todas las cookies de la sesión activa con todos sus atributos. Permite verificar si las cookies de sesión tienen el flag `HttpOnly` (protección contra robo por XSS), `Secure` (solo transmitidas por HTTPS), `SameSite` (protección CSRF) y analizar si los nombres de las cookies revelan información sobre el framework o la versión del servidor.

**Preview streaming (`stream enable --port`)**
Abre un WebSocket que transmite en tiempo real lo que está viendo el Chromium headless. BugScout lo expone en la interfaz del analista como un panel de browser en vivo, permitiendo supervisión humana de las acciones que están ejecutando los agentes sin interrumpir su trabajo automatizado.

**Gestión de sesiones (`--session <nombre>`)**
Permite crear múltiples instancias de browser aisladas con nombres. BugScout crea una sesión separada por crew, permitiendo que el Recon Crew y el Exploit Crew trabajen en paralelo sobre el mismo objetivo sin que sus cookies y estados de sesión interfieran entre sí.

---

## 8. Memoria y Contexto entre Agentes

### 8.1 Memoria a corto plazo (dentro de un Crew)

Dentro de cada Crew, las tareas están encadenadas mediante el parámetro `context`. Una tarea posterior puede recibir automáticamente el output de tareas anteriores. El Tech Agent conoce los formularios que el Scout Agent descubrió; el Mapper Agent conoce tanto los formularios como el stack tecnológico. Esta cadena de contexto evita que los agentes repitan trabajo ya hecho.

### 8.2 Memoria a largo plazo (entre Crews)

El `BugHuntingState` del Flow actúa como la memoria persistente entre crews. Cuando el Recon Crew termina, sus hallazgos se escriben en el estado. Cuando el Exploit Crew comienza, lee ese estado para adaptar sus payloads. El Report Crew lee el estado completo al final para consolidar todos los hallazgos de todos los crews anteriores.

### 8.3 Memoria semántica (CrewAI Memory)

Con `memory=True` activado en los Crews, CrewAI mantiene una memoria vectorial embedizada de las observaciones de los agentes. Esto permite que, si el mismo endpoint aparece en múltiples contextos (descubierto en el recon, intentado en el exploit), los agentes puedan recuperar esa información relevante de forma semántica, no solo por referencia directa.

---

## 9. Iteración Adaptativa

Una característica avanzada del sistema es su capacidad de **iterar la explotación** en función de nuevos descubrimientos. El Flow no es puramente lineal:

Si el Exploit Crew descubre nuevos endpoints durante las pruebas (por ejemplo, un panel de administración que solo aparece tras un intento de login fallido), escribe esos nuevos endpoints en el estado y re-emite el evento que lanza otra ronda de explotación. Este ciclo se repite hasta un máximo configurable (`max_exploit_rounds`, por defecto 3), evitando bucles infinitos mientras permite una exploración genuinamente dinámica.

De forma similar, si el Intelligence Crew descubre subdominios del objetivo, el analista puede decidir (vía chat) expandir el scope y lanzar el análisis completo sobre los subdominios más prometedores.

---

## 10. Seguridad del Propio Sistema

El sistema de bug hunting debe ser él mismo un sistema seguro. Se implementan las siguientes salvaguardas:

**Disclaimer de autorización obligatorio**
Antes de iniciar cualquier análisis, el LLM orquestador presenta un disclaimer explícito al usuario que debe confirmar por escrito que posee autorización legal sobre el objetivo. El sistema no permite invocar ninguna tool hasta recibir esta confirmación.

**Aislamiento de sesiones de browser**
Cada misión crea una sesión de browser aislada con cookies, almacenamiento local y historial independientes. Esto evita que información sensible de un objetivo "contamine" el análisis de otro.

**Rate limiting en tool calls**
El middleware de AI SDK implementa límites de velocidad en la invocación de tools para evitar que una misión consuma recursos excesivos o genere tráfico que parezca un ataque volumétrico.

**Scope enforcement**
El sistema verifica que cada URL que el browser va a visitar pertenezca al scope declarado por el usuario. Cualquier intento de navegar fuera del scope (por ejemplo, siguiendo un redirect externo) es bloqueado y reportado al analista.

**Logging de auditoría**
Todas las acciones de todos los agentes — qué URL visitaron, qué payload inyectaron, qué resultado obtuvieron — se registran en un log inmutable de auditoría con timestamp. Este log es la evidencia de que el sistema operó dentro de los límites autorizados.

---

## 11. Integraciones Externas

| Servicio | Propósito | Tipo de integración |
|---|---|---|
| **Fireworks.ai** | LLM orquestador para razonamiento y tool calling | API REST (compatible OpenAI via AI SDK) |
| **crt.sh** | Descubrimiento de subdominios via Certificate Transparency | API REST pública |
| **NVD (NIST)** | CVEs de tecnologías identificadas | API REST pública |
| **Wayback Machine** | Endpoints históricos del objetivo | CDX API REST pública |
| **Chromium** | Ejecución real en browser para interacción con el objetivo | Controlado localmente por agent-browser |

---

## 12. Requisitos de Despliegue

### Infraestructura mínima

| Componente | Tecnología | Requisitos |
|---|---|---|
| Frontend | Next.js en Vercel o Node.js | 512 MB RAM, Node 18+ |
| Backend Python | FastAPI + CrewAI | 2 GB RAM, Python 3.11+, GPU opcional |
| Browser headless | agent-browser + Chromium | 1 GB RAM adicional por sesión paralela |

### Variables de entorno requeridas

| Variable | Propósito |
|---|---|
| `FIREWORKS_API_KEY` | Autenticación con la API de Fireworks.ai |
| `OPENAI_API_KEY` | Embeddings para la memoria vectorial de CrewAI |
| `BUGSCOUT_BACKEND_URL` | URL del microservicio FastAPI desde el frontend |

---

## 13. Consideraciones Éticas y Marco Legal

**Este sistema está diseñado exclusivamente para uso autorizado.**

Los casos de uso legítimos son:

- Participación en **programas de bug bounty oficiales** (HackerOne, Bugcrowd, Intigriti) dentro del scope explícitamente definido por el programa.
- **Auditorías de seguridad con contrato** firmado que autoriza expresamente las pruebas de penetración.
- **Entornos propios** del usuario o su organización (desarrollo, staging, producción propia).
- **Laboratorios de práctica** diseñados para tal fin (HackTheBox, TryHackMe, DVWA, WebGoat).

El uso de este sistema contra objetivos sin autorización expresa constituye un delito informático en la mayoría de jurisdicciones:

- **España:** Art. 197 bis y ter del Código Penal — hasta 5 años de prisión por acceso no autorizado a sistemas informáticos.
- **Unión Europea:** Directiva NIS2, transposición a legislación nacional de cada estado miembro.
- **Estados Unidos:** Computer Fraud and Abuse Act (CFAA) — penas de hasta 10 años por primer delito.
- **Reino Unido:** Computer Misuse Act 1990 — hasta 10 años por acceso no autorizado con intent.

**El sistema incluye controles técnicos que no pueden desactivarse** para reforzar el uso ético: el disclaimer de autorización obligatorio, el scope enforcement y el logging de auditoría son componentes no opcionales de la arquitectura.

---

*BugScout AI — Especificación v1.1*  
*Arquitectura: Vercel AI SDK 5.x · agent-browser (Vercel Labs) · CrewAI · Fireworks.ai*
