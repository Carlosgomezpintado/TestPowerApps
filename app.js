const form = document.getElementById("specForm");
const outputCard = document.getElementById("output");
const mdOutput = document.getElementById("mdOutput");
const submitBtn = document.getElementById("submitBtn");
const saveBtn = document.getElementById("saveTokensBtn");
const loadBtn = document.getElementById("loadTokensBtn");
const clearBtn = document.getElementById("clearBtn");
const copyBtn = document.getElementById("copyBtn");
const downloadBtn = document.getElementById("downloadBtn");

const TOKEN_KEYS = ["tenantId", "clientId", "clientSecret", "dataverseUrl", "sharepointUrl"];
const STORAGE_KEY = "testpowerapps_tokens_v1";

/* ---------- Labels para render bonito de checkboxes ---------- */

const LABELS = {
  backends: {
    Dataverse: "Dataverse (premium, security roles, audit)",
    SharePointLists: "SharePoint Lists",
    SharePointLibraries: "SharePoint Document Libraries",
    SQL: "SQL Server (Azure / on-prem)",
    AzureBlob: "Azure Blob Storage",
    ExcelOneDrive: "Excel (OneDrive)",
    Collection: "Colección in-memory",
  },
  integrations: {
    Teams: "Microsoft Teams",
    Outlook: "Outlook",
    AzureOpenAI: "Azure OpenAI",
    AIBuilder: "AI Builder",
    Graph: "Microsoft Graph",
    CustomConnector: "Custom connector (API externa)",
    PowerBI: "Power BI embedded",
    PowerPages: "Power Pages (portal externo)",
    Sentinel: "Microsoft Sentinel (SIEM)",
    CopilotStudio: "Copilot Studio",
  },
  flows: {
    ApprovalWorkflow: "Approval workflow (Adaptive Card Teams)",
    ScheduledIngest: "Ingesta externa programada",
    EmailNotifications: "Notificaciones por email",
    TeamsAdaptiveCards: "Teams Adaptive Cards interactivos",
    DocArchive: "Archivo de documentos a SharePoint",
    DesktopRPA: "Desktop flow / RPA",
    HTTPWebhook: "Webhook HTTP (trigger externo)",
    DataversePlugin: "Lógica tipo Dataverse plugin",
  },
  features: {
    ModularSidebar: "Sidebar modular de navegación",
    DarkTheme: "Dark theme",
    MobileResponsive: "Mobile responsive",
    Offline: "Soporte offline (SaveData/LoadData)",
    I18n: "Multi-idioma (i18n)",
    SearchFilter: "Búsqueda + filtros",
    KpiDashboard: "Dashboard con KPIs",
    RBAC: "Role-based access control",
    AuditTrail: "Audit trail",
    Accessibility: "Accesibilidad WCAG 2.2 AA",
  },
};

/* ---------- Tokens persistence ---------- */

function collectTokens() {
  const out = {};
  for (const k of TOKEN_KEYS) {
    const el = form.elements.namedItem(k);
    if (el && "value" in el) out[k] = el.value.trim();
  }
  return out;
}

function applyTokens(obj) {
  for (const k of TOKEN_KEYS) {
    const el = form.elements.namedItem(k);
    if (el && "value" in el && obj[k]) el.value = obj[k];
  }
}

function flash(btn, text, cls, timeout = 1500) {
  const prev = btn.textContent;
  btn.textContent = text;
  btn.classList.add(cls);
  setTimeout(() => {
    btn.textContent = prev;
    btn.classList.remove(cls);
  }, timeout);
}

saveBtn.addEventListener("click", () => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(collectTokens()));
  flash(saveBtn, "✅ Guardado", "flash-ok");
});

loadBtn.addEventListener("click", () => {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return flash(loadBtn, "⚠️ Sin guardar", "flash-warn", 1800);
  try {
    applyTokens(JSON.parse(raw));
    flash(loadBtn, "✅ Cargados", "flash-ok");
  } catch {
    flash(loadBtn, "❌ Error", "flash-err", 1800);
  }
});

clearBtn.addEventListener("click", () => {
  if (!confirm("¿Limpiar todo el formulario? (los tokens en localStorage se mantienen)")) return;
  form.reset();
  outputCard.classList.add("hidden");
});

window.addEventListener("DOMContentLoaded", () => {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    try { applyTokens(JSON.parse(raw)); } catch { /* noop */ }
  }
});

/* ---------- Spec + markdown generation ---------- */

function buildSpec() {
  const fd = new FormData(form);
  const getAll = (n) => fd.getAll(n).map(String);
  return {
    app: {
      name: String(fd.get("appName") || "").trim(),
      type: String(fd.get("appType") || "Canvas"),
      vertical: String(fd.get("vertical") || "Other"),
    },
    backends: getAll("backends"),
    integrations: getAll("integrations"),
    flows: getAll("flows"),
    features: getAll("features"),
    details: String(fd.get("details") || "").trim(),
  };
}

function checklist(values, labels) {
  const keys = Object.keys(labels);
  return keys
    .map((k) => `- [${values.includes(k) ? "x" : " "}] ${labels[k]}`)
    .join("\n");
}

function buildMarkdown(spec) {
  const now = new Date().toISOString();
  const lines = [];
  lines.push(`# Power App Spec — ${spec.app.name || "(sin nombre)"}`);
  lines.push("");
  lines.push(`> Spec generado por **TestPowerApps Spec Builder** el ${now}`);
  lines.push(`> Pégame este markdown en Claude Code y genero la Power App a partir de aquí.`);
  lines.push("");
  lines.push("## 1. Datos básicos");
  lines.push("");
  lines.push(`| Campo | Valor |`);
  lines.push(`|---|---|`);
  lines.push(`| Nombre | **${spec.app.name || "(sin nombre)"}** |`);
  lines.push(`| Tipo | ${spec.app.type} |`);
  lines.push(`| Vertical | ${spec.app.vertical} |`);
  lines.push("");

  lines.push("## 2. Data backends");
  lines.push("");
  lines.push(checklist(spec.backends, LABELS.backends));
  lines.push("");

  lines.push("## 3. Integraciones con otros productos");
  lines.push("");
  lines.push(checklist(spec.integrations, LABELS.integrations));
  lines.push("");

  lines.push("## 4. Automatizaciones Power Automate");
  lines.push("");
  lines.push(checklist(spec.flows, LABELS.flows));
  lines.push("");

  lines.push("## 5. Features de UX");
  lines.push("");
  lines.push(checklist(spec.features, LABELS.features));
  lines.push("");

  lines.push("## 6. Detalles personalizados / requisitos libres");
  lines.push("");
  if (spec.details) {
    lines.push(spec.details);
  } else {
    lines.push("_(sin detalles adicionales)_");
  }
  lines.push("");

  lines.push("## 7. Output esperado de Claude Code");
  lines.push("");
  lines.push("Sobre este spec, genera:");
  lines.push("");
  lines.push("1. **Architecture summary + reference archetype** (elegido de las 8 reference architectures del vault).");
  lines.push("2. **Data model** — schema de tablas/listas con columnas tipadas.");
  lines.push("3. **Screen list** — pantallas necesarias con propósito, controles clave, y data bindings.");
  lines.push("4. **Power Fx snippets** — fórmulas representativas para las pantallas críticas.");
  lines.push("5. **Power Automate flow specs** — por cada flow marcado: trigger + actions + expressions.");
  lines.push("6. **Deployment steps** — pasos concretos para desplegar en el tenant (considerando licencia actual M365, sin Dataverse premium).");
  lines.push("7. **Licensing + governance warnings** — coste estimado, delegation limits, DLP implications, security model.");
  lines.push("8. **Artefactos reproducibles** — si aplicable: YAML source `*.pa.yaml`, Solution.xml, setup scripts (PnP PowerShell, pac CLI).");
  lines.push("");
  lines.push("---");
  lines.push("");
  lines.push("_Tokens de deploy (Tenant/Client/Secret/Env URLs) están guardados localmente en el navegador del maker y se aportarán cuando llegue la fase de deploy automatizado._");
  lines.push("");

  return lines.join("\n");
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const spec = buildSpec();
  if (!spec.app.name) {
    alert("Nombre de app requerido");
    return;
  }
  const md = buildMarkdown(spec);
  mdOutput.value = md;
  outputCard.classList.remove("hidden");
  outputCard.scrollIntoView({ behavior: "smooth", block: "start" });
});

/* ---------- Copy + download ---------- */

copyBtn.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(mdOutput.value);
    flash(copyBtn, "✅ Copiado", "flash-ok");
  } catch {
    mdOutput.select();
    document.execCommand("copy");
    flash(copyBtn, "✅ Copiado", "flash-ok");
  }
});

downloadBtn.addEventListener("click", () => {
  const spec = buildSpec();
  const name = (spec.app.name || "power-app-spec").toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const blob = new Blob([mdOutput.value], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${name}-spec.md`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  flash(downloadBtn, "⬇️ Descargado", "flash-ok");
});
