# BugScout AI

**Versión:** 1.1 | **Fecha:** Abril 2026  
**Stack:** Vercel AI SDK · agent-browser (Vercel Labs) · CrewAI · Fireworks.ai

Sistema de búsqueda y análisis de vulnerabilidades web orquestado por inteligencia artificial. El analista interactúa mediante chat conversacional en lenguaje natural; el sistema despliega automáticamente una cadena de agentes especializados que trabajan de forma coordinada para descubrir, explotar y reportar vulnerabilidades de seguridad.

---

## ⚠️ Aviso Legal

**Este sistema está diseñado exclusivamente para uso autorizado.** El uso contra objetivos sin autorización expresa es un delito informático:

- 🇪🇸 **España:** Art. 197 bis/ter del Código Penal — hasta 5 años de prisión
- 🇪🇺 **UE:** Directiva NIS2 — responsabilidad penal
- 🇺🇸 **USA:** CFAA — hasta 10 años por primer delito
- 🇬🇧 **UK:** Computer Misuse Act 1990 — hasta 10 años

Casos de uso legítimos: programas de bug bounty (HackerOne, Bugcrowd, Intigriti), auditorías con contrato firmado, entornos propios, laboratorios de práctica (DVWA, WebGoat, HackTheBox).

---

## Arquitectura del Sistema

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
│  Tool definitions (Zod) · maxSteps:20 · System prompt            │
└─────────────────────────────┬────────────────────────────────────┘
                              │ HTTP REST (tool calls → FastAPI)
                              ▼
┌──────────────────────────────────────────────────────────────────┐
│  CAPA 3 — ORQUESTADOR DE AGENTES                                 │
│  CrewAI Flow (Python) · BugHuntingState · 4 Crews                │
│  Recon · Intelligence · Exploit · Report                         │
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

---

## Estructura del Proyecto

```
bugscout-ai/
├── frontend/                          # Next.js App Router
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx
│   │   │   ├── globals.css
│   │   │   └── api/
│   │   │       └── chat/
│   │   │           └── route.ts       # Vercel AI SDK streamText + tool definitions
│   │   ├── components/
│   │   │   ├── chat/
│   │   │   │   ├── ChatPage.tsx       # Layout principal 3 columnas
│   │   │   │   ├── MessageList.tsx    # Renderizado de mensajes + tool cards
│   │   │   │   ├── ChatInput.tsx      # Textarea con suggestions y botón Stop
│   │   │   │   └── DisclaimerModal.tsx # Modal de autorización obligatorio
│   │   │   ├── tool-cards/
│   │   │   │   ├── ToolInvocationCard.tsx  # Dispatcher
│   │   │   │   ├── ReconCard.tsx           # Card de Reconocimiento
│   │   │   │   ├── IntelligenceCard.tsx    # Card de OSINT
│   │   │   │   ├── ExploitCard.tsx         # Card de Explotación
│   │   │   │   └── ReportCard.tsx          # Card de Reporte (expandible)
│   │   │   ├── browser-preview/
│   │   │   │   └── BrowserPreviewPanel.tsx # WebSocket stream de Chromium
│   │   │   ├── sidebar/
│   │   │   │   └── MissionStatusSidebar.tsx # Timeline de fases + métricas
│   │   │   └── ui/
│   │   │       ├── Logo.tsx
│   │   │       ├── Spinner.tsx
│   │   │       └── Badge.tsx
│   │   └── lib/
│   │       ├── hooks/
│   │       │   ├── useStatusStream.ts  # SSE + polling REST
│   │       │   └── useBrowserStream.ts # WebSocket agent-browser
│   │       └── utils.ts
│   ├── package.json
│   ├── tsconfig.json
│   └── next.config.ts
│
└── backend/                           # FastAPI + CrewAI
    ├── app/
    │   ├── main.py                    # FastAPI app + todos los endpoints
    │   ├── models/
    │   │   └── state.py               # BugHuntingState (Pydantic)
    │   ├── flow/
    │   │   └── bug_hunting_flow.py    # CrewAI Flow con @start/@listen
    │   ├── crews/
    │   │   ├── recon_crew.py          # 3 agentes: Scout, Tech, API Mapper
    │   │   ├── intelligence_crew.py   # 2 agentes: OSINT, CVE Specialist
    │   │   ├── exploit_crew.py        # 4 agentes + Exploit Intelligence subfase
    │   │   └── report_crew.py         # 1 agente: Report Writer
    │   ├── security/
    │   │   ├── scope_enforcer.py      # Validación de URLs contra scope
    │   │   ├── audit_logger.py        # Log JSONL inmutable por sesión
    │   │   └── payload_library.py     # 7 familias de payloads contextuales
    │   ├── browser/
    │   │   ├── session_manager.py     # Ciclo de vida de sesiones agent-browser
    │   │   └── stream_proxy.py        # Pub/sub para eventos WebSocket
    │   └── utils/
    │       ├── result_parser.py       # Parseo robusto de output JSON de Crews
    │       ├── report_formatter.py    # BugHuntingState → Markdown estructurado
    │       └── mission_store.py       # Persistencia de misiones en disco
    ├── logs/
    │   ├── audit/                     # Logs JSONL de auditoría por sesión
    │   └── missions/                  # Misiones persistidas como JSON
    └── requirements.txt
```

---

## Stack Tecnológico

| Capa | Tecnología | Versión | Propósito |
|---|---|---|---|
| Frontend framework | Next.js App Router | 14+ | SSR, API Routes, streaming |
| AI SDK UI | `@ai-sdk/react` `useChat` | 4.x | Streaming, tool invocations, SSE |
| AI SDK Core | `ai` `streamText` | 4.x | Orquestación LLM, tool definitions |
| LLM Provider | Fireworks.ai | — | `llama-v3p1-405b-instruct` |
| Schema validation | Zod | 3.x | Tool definitions tipadas |
| Backend API | FastAPI | 0.111+ | Microservicio Python async |
| Agent framework | CrewAI | 0.80+ | Crews, Flows, estado compartido |
| State model | Pydantic | 2.x | `BugHuntingState` validado |
| Browser automation | agent-browser (Vercel Labs) | latest | Chromium headless via CLI |
| Memory vectorial | CrewAI Memory + OpenAI | — | `memory=True`, embeddings semánticos |
| Python runtime | Python | 3.11+ | Runtime del backend |
| Node runtime | Node.js | 18+ | Runtime del frontend |

---

## Variables de Entorno

### Frontend (`frontend/.env.local`)

```env
FIREWORKS_API_KEY=fw_xxxxxxxxxxxxxxxxxxxxxxxxxxxx
NEXT_PUBLIC_BUGSCOUT_BACKEND_URL=http://localhost:8000
```

### Backend (`backend/.env`)

```env
FIREWORKS_API_KEY=fw_xxxxxxxxxxxxxxxxxxxxxxxxxxxx
OPENAI_API_KEY=sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

| Variable | Servicio | Propósito |
|---|---|---|
| `FIREWORKS_API_KEY` | Fireworks.ai | LLM orquestador (`streamText`) |
| `OPENAI_API_KEY` | OpenAI | Embeddings para memoria vectorial de CrewAI |
| `NEXT_PUBLIC_BUGSCOUT_BACKEND_URL` | FastAPI local | URL del microservicio Python desde el frontend |

---

## Instalación y Arranque

### Requisitos previos

```bash
node --version    # 18+
python --version  # 3.11+
npm install -g agent-browser   # Vercel Labs CLI
```

### Backend (FastAPI + CrewAI)

```bash
cd bugscout-ai/backend
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env              # Rellenar con tus API keys
uvicorn app.main:app --reload --port 8000
```

### Frontend (Next.js)

```bash
cd bugscout-ai/frontend
npm install
cp .env.local.example .env.local  # Rellenar con tus API keys
npm run dev                        # http://localhost:3000
```

---

## API Reference — Endpoints FastAPI

### Misiones

| Método | Ruta | Descripción |
|---|---|---|
| `POST` | `/start` | Inicia una nueva misión de bug hunting |
| `GET` | `/status/{session_id}` | Estado actual de la misión (polling) |
| `GET` | `/report/{session_id}` | Reporte JSON completo |
| `GET` | `/report/{session_id}/markdown` | Reporte en Markdown estructurado |
| `GET` | `/missions` | Lista todas las misiones persistidas |

### Streaming en tiempo real

| Método | Ruta | Protocolo | Descripción |
|---|---|---|---|
| `GET` | `/status/{session_id}/stream` | SSE | Eventos de progreso de la misión |
| `WS` | `/browser-stream/{session_id}` | WebSocket | Stream live del Chromium headless |
| `POST` | `/browser-stream/{session_id}/start` | REST | Arranca el stream de agent-browser |

### Sesiones

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/sessions/active` | Sesiones activas de browser y misiones en memoria |

### Payload `POST /start`

```json
{
  "target_url": "https://example.com",
  "scope": ["https://example.com", "https://api.example.com"],
  "focus_areas": ["xss", "sqli", "auth_bypass"],
  "max_depth": 3,
  "max_exploit_rounds": 3
}
```

---

## Tool Definitions (Vercel AI SDK)

El LLM orquestador dispone de 4 herramientas definidas con Zod en `src/app/api/chat/route.ts`:

| Tool | Parámetros principales | Acción |
|---|---|---|
| `launchRecon` | `target_url`, `scope`, `max_depth` | Lanza Recon Crew + Intelligence Crew en paralelo |
| `launchIntelligence` | `session_id`, `target_domain` | Lanza solo Intelligence Crew (OSINT + CVEs) |
| `launchExploit` | `session_id`, `focus_areas`, `max_rounds` | Lanza Exploit Crew con subfase de investigación online |
| `getReport` | `session_id`, `format` | Recupera el reporte consolidado del Report Crew |

---

## Flujo de Ejecución End-to-End

```
Usuario: "Analiza https://target.com, busca XSS y SQLi"
         │
         ▼
[useChat] → POST /api/chat
         │
         ▼
[streamText + Fireworks LLM]
  → interpreta intención
  → invoca tool: launchRecon({ target_url, scope })
         │
         ▼
[FastAPI POST /start]
  → instancia BugHuntingFlow
  → lanza async
         │
         ▼
[BugHuntingFlow @start → "mission_initialized"]
         │
    ┌────┴────┐
    │         │  (paralelo)
    ▼         ▼
[Recon    [Intelligence
 Crew]     Crew]
 Scout     OSINT Analyst
 Tech      CVE Specialist
 API Mapper
    │         │
    └────┬────┘
         │ → BugHuntingState actualizado
         ▼
[Exploit Crew]
  Subfase: Exploit Intelligence (investigación online)
  → Exploit Research Analyst → hipótesis priorizadas
  → Injection Attack Specialist
  → Auth & Authorization Tester
  → File Inclusion & SSRF Specialist
  (hasta max_exploit_rounds=3)
         │
         ▼
[Report Crew]
  Security Report Writer
  → Executive Summary
  → Findings con CVSS + PoC + remediaciones
  → Top 5 Recommendations
         │
         ▼
[LLM presenta resultados al usuario en el chat]
```

---

## Los Cuatro Crews

### Crew de Reconocimiento

Tres agentes con roles complementarios que se ejecutan en paralelo:

| Agente | Misión |
|---|---|
| **Web Scout Specialist** | Navega la aplicación como usuario real: formularios, links, áreas de autenticación, comentarios HTML con datos sensibles |
| **Technology Fingerprinting Expert** | Identifica el stack via headers HTTP, meta tags, variables globales JS, cookies y WAF |
| **API & Endpoint Discovery Specialist** | Captura tráfico XHR/fetch para revelar APIs REST/GraphQL ocultas y busca rutas hardcodeadas en JS |

**Tools de `agent-browser` utilizadas:** `snapshot -i`, `eval <código>`, `network requests`, `network har`, `cookies --json`

### Crew de Inteligencia (paralelo con Recon)

| Agente | Fuentes externas |
|---|---|
| **OSINT Intelligence Analyst** | crt.sh (Certificate Transparency), Wayback Machine CDX API, análisis de headers de seguridad |
| **CVE & Vulnerability Intelligence Specialist** | NVD/NIST API (CVEs con CVSS ≥ 7.0 para cada tecnología detectada) |

### Crew de Explotación

**Subfase de Exploit Intelligence (obligatoria antes de cualquier prueba activa):**

El Exploit Research Analyst construye un paquete de inteligencia contextualizado al stack detectado. Pipeline de 6 etapas: derivación de consultas → recuperación de fuentes → normalización → scoring contextual → construcción de hipótesis → validación controlada.

| Agente | Vulnerabilidades |
|---|---|
| **Exploit Research Analyst** | Investigación online de técnicas recientes, bypasses, advisories, write-ups públicos |
| **Injection Attack Specialist** | XSS (reflejado, almacenado, DOM, variantes React/Angular/Vue/WAF-bypass), SQLi (MySQL, PostgreSQL, MSSQL, Oracle) |
| **Authentication & Authorization Tester** | Auth bypass SQLi, credenciales por defecto, IDOR, JWT manipulation, Open Redirect |
| **File Inclusion & SSRF Specialist** | LFI Linux/Windows, SSRF (AWS metadata, GCP metadata, localhost, file://) |

**Tools de `agent-browser` utilizadas:** `fill`, `click`, `select`, `network route` (parameter tampering), `screenshot --full`, `eval`

### Crew de Reporting

El **Security Report Writer** consolida `BugHuntingState` en un documento estructurado:

- Executive Summary (lenguaje no técnico para C-Suite)
- Risk Rating global (Critical / High / Medium / Low)
- Hallazgos con título, CVSS 3.1, URL+parámetro, payload PoC, evidencia, impacto de negocio, remediación específica al stack
- Superficie de ataque (tecnologías, endpoints, formularios)
- Top 5 recomendaciones priorizadas por impacto y facilidad

---

## `BugHuntingState` — Estado Global

Modelo Pydantic compartido entre todos los Crews. Persiste en `backend/logs/missions/`.

| Campo | Tipo | Propósito |
|---|---|---|
| `session_id` | `str` | Identificador único de la misión |
| `target_url` | `str` | URL objetivo |
| `scope` | `List[str]` | URLs permitidas (scope enforcement) |
| `technologies` | `List[str]` | Stack detectado (alimenta selección de payloads) |
| `forms` | `List[dict]` | Formularios con campos, métodos y acciones |
| `endpoints` | `List[str]` | Todos los endpoints descubiertos |
| `headers` | `dict` | Headers HTTP del servidor |
| `cookies` | `List[dict]` | Cookies con sus atributos de seguridad |
| `subdomains` | `List[str]` | Subdominios vía OSINT (crt.sh) |
| `cves` | `List[dict]` | CVEs relevantes del NVD |
| `exploit_research_queries` | `List[str]` | Consultas de investigación generadas |
| `exploit_research_sources` | `List[dict]` | Fuentes normalizadas de la investigación |
| `exploit_hypotheses` | `List[dict]` | Hipótesis priorizadas + familias de payloads |
| `vulnerabilities` | `List[dict]` | Hallazgos acumulados (todas las familias) |
| `exploit_rounds` | `int` | Contador de rondas (máx. configurable, default 3) |
| `recon_complete` / `intelligence_complete` / `exploit_complete` | `bool` | Flags de sincronización |

---

## Capa de Seguridad del Sistema

### `scope_enforcer.py`

Valida cada URL antes de que cualquier agente la visite. Bloquea redirects externos. Registra cada violación con agente, URL y timestamp. Expone `filter_urls(urls)` y `enforce(url)`.

### `audit_logger.py`

Log JSONL inmutable por sesión en `backend/logs/audit/`. Registra: `mission_start`, `crew_start/end`, `browser_action` (URL + payload + resultado), `vulnerability_found`, `scope_violation`, `osint_query`, `exploit_research`, `mission_end`.

### `payload_library.py`

7 familias de payloads contextuales. La función `get_payload_bundle(technologies, waf_detected)` devuelve el set adaptado al stack detectado:

| Familia | Variantes |
|---|---|
| XSS | Genérico, React, Angular, Vue, WAF-bypass |
| SQLi | Genérico, MySQL, PostgreSQL, MSSQL, Oracle |
| LFI | Linux, Windows |
| SSRF | AWS metadata, GCP metadata, localhost, `file://` |
| Open Redirect | — |
| Auth Bypass | SQLi en login, credenciales por defecto |
| SSTI | — |

### `DisclaimerModal` (frontend)

Modal con overlay blur que se activa automáticamente cuando el mensaje del usuario contiene una URL y una intención de escaneo. Requiere tipear exactamente `AUTHORIZED` para habilitar el botón de confirmar. No puede saltarse.

---

## Interfaz de Usuario

### Layout de 3 columnas (desktop)

```
┌─────────────────────────────────────────────────────────────────┐
│  Header: Logo · Tabs (Chat/Mission/Browser) · Toggle dark mode  │
├──────────────┬───────────────────────────┬──────────────────────┤
│  Mission     │    Chat central           │  Browser Preview     │
│  Sidebar     │                           │  (WebSocket live)    │
│  220px       │  Mensajes + Tool Cards    │  320px               │
│              │  streaming                │                      │
│  Timeline    │                           │  Eventos tipados:    │
│  de fases    │  ReconCard                │  crew_status         │
│              │  IntelligenceCard         │  browser_action      │
│  Métricas    │  ExploitCard              │  vulnerability_found │
│  en tiempo   │  ReportCard               │                      │
│  real        │  (expandible)             │                      │
│              ├───────────────────────────┤                      │
│              │  ChatInput                │                      │
│              │  Suggestions · Send/Stop  │                      │
└──────────────┴───────────────────────────┴──────────────────────┘
```

### `useChat` con `maxSteps: 20`

Permite al LLM ejecutar hasta 20 rondas de tool calls consecutivas sin intervención del usuario. El analista lanza la misión con un solo mensaje y el sistema completa todo el ciclo (recon → intelligence → exploit → report) de forma autónoma.

### Tool Invocation Cards

Cada tool call del LLM se renderiza como una card dinámica en el chat. Estado `call` (running): spinner + subtareas animadas. Estado `result` (completado): resumen de hallazgos, badges de severidad, findings expandibles con PoC y remediaciones.

### Panel de Browser Preview

WebSocket hacia `/browser-stream/{session_id}`. Muestra en tiempo real los eventos del Chromium headless:
- **`crew_status`** → azul: qué agente está activo
- **`browser_action`** → naranja: qué URL está visitando y qué acción ejecuta
- **`vulnerability_found`** → rojo con badge de severidad: hallazgo confirmado

---

## Implementación por Fases

El sistema fue implementado en 4 scripts bash ejecutados en orden desde la raíz del proyecto:

| Fase | Script | Contenido |
|---|---|---|
| **Fase 1** | `bugscout_phase1.sh` | Estructura de directorios, `BugHuntingState`, 4 Crews con agentes y tareas, `BugHuntingFlow` con `@start`/`@listen`, FastAPI base, `requirements.txt`, `package.json` |
| **Fase 2** | `bugscout_phase2.sh` | API Route Next.js con `streamText`, 4 tool definitions con Zod, system prompt de seguridad ofensiva, middleware de logging/rate limiting, integración HTTP con FastAPI, `globals.css` con design tokens |
| **Fase 3** | `bugscout_phase3.sh` | `ScopeEnforcer`, `AuditLogger`, `PayloadLibrary`, `SessionManager`, `StreamProxy`, `ResultParser`, `ReportFormatter`, `MissionStore`, `BugHuntingFlow` refactorizado, 6 nuevos endpoints (SSE, WebSocket, Markdown report, missions list) |
| **Fase 4** | `bugscout_phase4.sh` | UI completa: `ChatPage`, `MessageList`, `ChatInput`, `DisclaimerModal`, `MissionStatusSidebar`, `BrowserPreviewPanel`, 5 Tool Cards, `useStatusStream`, `useBrowserStream`, utilidades |

---

## Integraciones Externas

| Servicio | Propósito | Tipo |
|---|---|---|
| **Fireworks.ai** | LLM `llama-v3p1-405b-instruct` | API REST (compatible OpenAI via AI SDK) |
| **crt.sh** | Subdominios via Certificate Transparency | REST pública |
| **NVD / NIST** | CVEs con CVSS ≥ 7.0 por tecnología | REST pública |
| **Wayback Machine CDX** | Endpoints históricos del objetivo | CDX API REST pública |
| **Chromium headless** | Ejecución real en browser | Controlado localmente por agent-browser |
| **OpenAI** | Embeddings para memoria vectorial CrewAI | API REST |

---

## Requisitos de Infraestructura

| Componente | Requisitos mínimos |
|---|---|
| Frontend (Next.js) | Node 18+, 512 MB RAM |
| Backend (FastAPI + CrewAI) | Python 3.11+, 2 GB RAM |
| Browser headless (agent-browser) | Chromium, 1 GB RAM adicional por sesión paralela |

---

## Capacidades de Seguridad Implementadas

| Capacidad | Descripción |
|---|---|
| Reconocimiento de superficie | Formularios, endpoints, parámetros URL, links, navegación completa |
| Fingerprinting tecnológico | Frameworks JS, CMS, servidor web, librerías, versiones, WAF |
| Descubrimiento de APIs | Captura dinámica XHR/fetch — endpoints de backend no documentados |
| Análisis de cabeceras HTTP | CSP, HSTS, X-Frame-Options, cookies y sus flags |
| Explotación XSS | Reflejado, almacenado, DOM — payloads adaptados al framework frontend |
| Inyección SQL | MySQL, PostgreSQL, MSSQL, Oracle — formularios y parámetros URL |
| LFI / Path Traversal | Rutas Linux y Windows en parámetros de carga de recursos |
| SSRF | AWS metadata, GCP metadata, localhost, `file://` |
| Bypass de autenticación | IDOR, manipulación JWT, credenciales por defecto, SQLi en login |
| Open Redirect | Parámetros de retorno no controlados |
| OSINT de subdominios | Certificate Transparency (crt.sh) |
| CVEs por tecnología | NVD — CVSS ≥ 7.0, comparación de versión detectada vs. afectada |
| Endpoints históricos | Wayback Machine — rutas de versiones anteriores potencialmente activas |
| Investigación previa de técnicas | Online, contextualizada al stack exacto del objetivo — Exploit Intelligence subfase |
| Iteración adaptativa | Hasta 3 rondas de explotación, con descubrimiento de nuevas superficies entre rondas |
| Reporte ejecutivo | CVSS 3.1, PoC, evidencia, impacto de negocio, remediaciones específicas al stack |

---

*BugScout AI — Especificación v1.1 | Arquitectura: Vercel AI SDK 4.x · agent-browser (Vercel Labs) · CrewAI 0.80+ · Fireworks.ai*
