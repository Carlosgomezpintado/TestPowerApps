# TestPowerApps — Spec Builder

Static web app que captura los requisitos de una Power App (checkboxes + detalles libres + tokens del tenant) y **genera un markdown estructurado** que el maker copia y pega en Claude Code para que Claude genere la Power App completa (arquitectura, data model, screens, Power Fx, flows Power Automate, deployment steps).

**Sin backend. Sin API key. Sin coste.** Todo corre en el navegador.

## Flujo

```
maker
  → rellena form (nombre, tipo, backends, integraciones, flows, features, detalles libres)
  → guarda tokens en localStorage (opcional, para deploy futuro)
  → click "Generar spec markdown"
  → copia el MD generado
  → pega en Claude Code
  → Claude devuelve Power App (YAML source + solution + deploy steps)
```

## Setup

No hay setup. Es HTML+CSS+JS puro:

### Opción 1 — Abrir directo

Doble click en `index.html`. Se abre en el navegador. Funciona desde `file://`.

### Opción 2 — Local dev server (recomendado)

Si quieres evitar quirks de `file://` (ej. localStorage más estricto en algunos navegadores):

```bash
# Con Node
rtk npx serve .

# Con Python
rtk python -m http.server 8000

# Con cualquier static server
```

Abre <http://localhost:3000> o el puerto que indique.

### Opción 3 — GitHub Pages

El repo está listo para GitHub Pages:

1. Settings del repo → Pages → Source: `Deploy from a branch`
2. Branch: `main` / folder: `/ (root)`
3. Save → URL pública en ~1 min

## Estructura

```
TestPowerApps/
├── index.html      Form completo (7 secciones)
├── style.css       Dark theme Fluent (consistente con SecOps Hub)
├── app.js          Vanilla JS: submit → build markdown → copy/download
├── README.md       (este)
└── .gitignore
```

## Secciones del formulario

1. **Datos básicos** — nombre, tipo (Canvas/MDA/Pages/Code), vertical
2. **Tokens Power Platform** — Tenant ID, Client ID, Secret, Dataverse URL, SharePoint URL (guardados en `localStorage`, **no** se incluyen en el markdown por seguridad)
3. **Data backends** — checkboxes: Dataverse, SharePoint Lists/Libraries, SQL, Blob, Excel, Collection
4. **Integraciones** — Teams, Outlook, Azure OpenAI, AI Builder, Graph, Custom Connectors, Power BI, Power Pages, Sentinel, Copilot Studio
5. **Flows Power Automate** — Approval, Scheduled ingest, Email, Teams cards, Doc archive, RPA, HTTP webhook, Dataverse plugin
6. **Features UX** — Sidebar, dark theme, mobile, offline, i18n, search, KPIs, RBAC, audit, a11y
7. **Detalles personalizados** — textarea libre para casos de uso, constraints, integraciones no listadas

## Markdown generado (ejemplo)

````markdown
# Power App Spec — SecOps Hub

> Spec generado por TestPowerApps Spec Builder el 2026-04-15T...
> Pégame este markdown en Claude Code y genero la Power App a partir de aquí.

## 1. Datos básicos
| Campo | Valor |
|---|---|
| Nombre | **SecOps Hub** |
| Tipo | Canvas |
| Vertical | Security |

## 2. Data backends
- [x] SharePoint Lists
- [ ] Dataverse
- ...

## 3. Integraciones con otros productos
- [x] Microsoft Teams
- ...

## 4. Automatizaciones Power Automate
- [x] Ingesta externa programada
- ...

## 5. Features de UX
- [x] Sidebar modular
- ...

## 6. Detalles personalizados
App para el SOC que centralice CVE tracking...

## 7. Output esperado de Claude Code
1. Architecture summary + reference archetype
2. Data model
3. Screen list
...
````

## Seguridad de tokens

Los tokens del tenant (Tenant ID, Client Secret, URLs) viven en `localStorage` del navegador — **nunca** se suben al repo, nunca se incluyen en el markdown generado, nunca salen del dispositivo.

Cuando vayamos a la fase de deploy zero-touch (roadmap v0.3+), los reutilizaremos local al pasar a la fase de `pac solution import` / PnP PowerShell.

## Obtener los tokens (resumen)

| Token | Dónde |
|---|---|
| **Tenant ID** | portal.azure.com → Entra ID → Overview |
| **Client ID** | Entra ID → App registrations → New → Application (client) ID |
| **Client Secret** | App reg → Certificates & secrets → New client secret → copiar Value |
| **Dataverse URL** | make.powerapps.com → ⚙️ → Session details → Instance url |
| **SharePoint Site URL** | Abrir site → copiar URL hasta `/sites/<name>` |

## Roadmap

- [x] **v0.1**: form + generador de markdown + copy/download.
- [ ] **v0.2**: preview del markdown renderizado (no solo raw).
- [ ] **v0.3**: botón "Ejecutar deploy" que usa los tokens guardados + `pac auth` / PnP PowerShell.
- [ ] **v0.4**: guardar múltiples specs en localStorage con nombre (historial).
- [ ] **v0.5**: importar spec desde `.md` existente (editar spec previo).
- [ ] **v0.6**: validación de campos (ej. `Dataverse` marcado requiere licencia premium → warning).
- [ ] **v0.7**: integración con el MCP `powerapps-mcp` para sugerir reference architecture del vault.

## Contribuciones

Este repo es el **punto de entrada** del pipeline Power Apps AI del proyecto. Otros componentes:

- **Vault Obsidian** (`~/Desktop/PowerApps/`) — 60+ notas técnicas sobre ecosistema Power Platform
- **MCP server** (`~/Desktop/powerapps-mcp/`) — expone el vault como contexto para Claude Code
- **SecOps Hub** (`~/Desktop/secops-hub/`) — primera Power App piloto (canvas + SharePoint lists) construida para validar la metodología
