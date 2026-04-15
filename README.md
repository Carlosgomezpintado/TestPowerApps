# TestPowerApps — Power Apps Generator (mockup v0)

Aplicación web que captura spec de una Power App (checkboxes + detalles en texto libre + tokens del tenant) y la envía a Claude API. Claude devuelve un **plan técnico personalizado JSON** con arquitectura, data model, screens, flows, integraciones, Power Fx snippets, pasos de deploy y licensing notes.

Primera pieza del pipeline hacia un generador completo de Power Apps.

## Stack

- **Backend**: Node.js 20+ + Express + TypeScript
- **Frontend**: HTML + CSS + JS vanilla (sin frameworks, sin build frontend)
- **LLM**: Claude via `@anthropic-ai/sdk` (modelo default `claude-sonnet-4-6`, configurable)
- **Prompt caching**: system prompt cacheado con `cache_control: ephemeral` → segundo request del día reduce coste ~90%

## Setup

### 1. Instalar dependencias

```bash
cd C:\Users\carlo\Desktop\TestPowerApps
npm install
```

### 2. Configurar API key de Anthropic

```bash
copy .env.example .env
```

Edita `.env` y pega tu API key:

```
ANTHROPIC_API_KEY=sk-ant-api03-...
```

Obtén la key en <https://console.anthropic.com/settings/keys>.

### 3. Build + arrancar

```bash
npm run build
npm start
```

O modo dev con hot reload:

```bash
npm run dev
```

Abre <http://localhost:3000>.

## Uso

1. Rellena el formulario en el navegador:
   - Nombre + tipo + vertical de la app
   - Tokens del tenant (Tenant ID, Client ID, Secret, Dataverse URL, SharePoint URL) — cada campo trae `¿Cómo obtenerlo?` con los pasos exactos
   - Marca los backends de data (Dataverse / SharePoint Lists / SQL / etc.)
   - Marca las integraciones (Teams / Outlook / AI Builder / Power BI / etc.)
   - Marca los flows de Power Automate que quieres
   - Marca las features de UX (sidebar modular, dark theme, offline, i18n, KPI dashboard, RBAC, audit)
   - Escribe detalles libres en el textarea (caso de uso, constraints, integraciones particulares)

2. Botón **💾 Guardar tokens local** — persiste los tokens en `localStorage` del navegador para próximas sesiones. No se envían al servidor ni a Claude.

3. Botón **🚀 Generar plan con Claude** — envía el spec (sin tokens) a `/api/generate`, que llama a Claude y devuelve el plan JSON parseado.

4. El plan aparece abajo con metadata (tokens usados, cache hits, tiempo).

## Arquitectura

```
cliente (navegador)
  ↓ POST /api/generate  (spec JSON, sin tokens)
Express server
  ↓ anthropic.messages.create(system=SYSTEM_PROMPT [cached], messages=[user])
Claude API
  ↓ plan JSON
Express server
  ↓ JSON response (plan + usage + raw)
cliente → render
```

**Tokens del tenant** (Tenant ID, Client Secret, etc.) NUNCA se envían a Claude. Se almacenan solo en `localStorage` del cliente, para uso futuro cuando construyamos el deploy automatizado (ver roadmap).

## Seguridad

- `ANTHROPIC_API_KEY` vive en server `.env` (nunca en cliente).
- Tokens Power Platform viven en `localStorage` cliente (nunca en server).
- CSP / rate limiting no añadidos todavía (local dev). Para exponer a internet añadir reverse proxy + auth.

## Estructura

```
TestPowerApps/
├── package.json
├── tsconfig.json
├── .env.example        copiar a .env y añadir API key
├── .gitignore
├── README.md           (este)
├── src/
│   └── server.ts       Express + Claude proxy
└── public/
    ├── index.html      formulario completo
    ├── style.css       dark theme Fluent
    └── app.js          submit → fetch → render
```

## Output schema (Claude devuelve este JSON)

```json
{
  "appName": "SecOps Hub",
  "appType": "Canvas",
  "architectureSummary": "...",
  "referenceArchetype": "Custom",
  "dataModel": [
    { "storage": "SharePoint", "entityName": "CVEs", "displayName": "CVEs", "columns": [...] }
  ],
  "screens": [...],
  "flows": [...],
  "integrations": [...],
  "powerFxSnippets": [...],
  "deploymentSteps": [...],
  "licensingNotes": "...",
  "governanceWarnings": [...],
  "rationale": "..."
}
```

## Roadmap

- [x] **v0.1**: form + checkboxes + Claude API proxy + plan JSON output.
- [ ] **v0.2**: render del plan en secciones UI (tablas, cards) en vez de JSON raw.
- [ ] **v0.3**: botón "Export spec as markdown" (copiar al portapapeles o descargar).
- [ ] **v0.4**: RAG contra el vault Obsidian (55 notas) — llamar al MCP `powerapps-mcp` desde el server para enriquecer el prompt con contexto específico.
- [ ] **v0.5**: generar artefactos reales (not just plan):
  - `.msapp` mínimo vía `pac canvas` + Power-Fx OSS validation
  - `Solution.zip` con Customizations.xml generado
  - Flow `definition.json` siguiendo schema WDL
- [ ] **v0.6**: deploy zero-touch con los tokens capturados:
  - Client credentials flow en server
  - `pac solution import` programático
  - Feedback de progreso al cliente
- [ ] **v1.0**: UI completa con preview de screens, editor inline, versionado en Git, multi-spec.

## Obtener los tokens (referencia rápida)

| Token | Dónde |
|---|---|
| **Tenant ID** | portal.azure.com → Entra ID → Overview |
| **Client ID** | Entra ID → App registrations → New → Application (client) ID |
| **Client Secret** | App registration → Certificates & secrets → New client secret → copiar Value inmediato |
| **Dataverse URL** | make.powerapps.com → ⚙️ → Session details → Instance url |
| **SharePoint Site URL** | Abrir site → copiar URL hasta `/sites/<name>` |
| **Anthropic API key** | console.anthropic.com → Settings → API keys → Create |

## Dev tips

- `npm run dev` = tsx watch hot reload
- El modelo es configurable via `CLAUDE_MODEL` env var (default `claude-sonnet-4-6`). Para más calidad: `claude-opus-4-6`.
- Ver consumo de tokens en `GET /api/health` o en el meta panel tras cada generación.
- Prompt caching: el system prompt (>1024 tokens) se cachea 5 min → requests subsiguientes pagan ~10% del coste de input.

## Troubleshooting

| Error | Causa | Fix |
|---|---|---|
| `Falta ANTHROPIC_API_KEY` | `.env` no existe o key vacía | Copiar `.env.example` → `.env` y pegar key real |
| `500 /api/generate` en UI | Key inválida, rate limit, o model 404 | Mirar consola server; verificar key en console.anthropic.com |
| `Plan` viene `null` | Claude devolvió markdown en vez de JSON puro | Revisar `raw` en la response; puede ser prompt tuning |
| Puerto 3000 ocupado | otro server | `PORT=3001 npm start` |
