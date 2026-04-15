const form = document.getElementById("specForm");
const outputCard = document.getElementById("output");
const resultPre = document.getElementById("result");
const metaDiv = document.getElementById("meta");
const submitBtn = document.getElementById("submitBtn");
const saveBtn = document.getElementById("saveTokensBtn");
const loadBtn = document.getElementById("loadTokensBtn");

const TOKEN_KEYS = ["tenantId", "clientId", "clientSecret", "dataverseUrl", "sharepointUrl"];
const STORAGE_KEY = "testpowerapps_tokens_v1";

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

saveBtn.addEventListener("click", () => {
  const tokens = collectTokens();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tokens));
  saveBtn.textContent = "✅ Guardado";
  setTimeout(() => (saveBtn.textContent = "💾 Guardar tokens local"), 1500);
});

loadBtn.addEventListener("click", () => {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    loadBtn.textContent = "⚠️ Sin tokens guardados";
    setTimeout(() => (loadBtn.textContent = "📂 Recuperar tokens"), 1800);
    return;
  }
  try {
    applyTokens(JSON.parse(raw));
    loadBtn.textContent = "✅ Cargados";
    setTimeout(() => (loadBtn.textContent = "📂 Recuperar tokens"), 1500);
  } catch {
    loadBtn.textContent = "❌ Error leyendo";
    setTimeout(() => (loadBtn.textContent = "📂 Recuperar tokens"), 1800);
  }
});

// Auto-load tokens on page load
window.addEventListener("DOMContentLoaded", () => {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    try { applyTokens(JSON.parse(raw)); } catch { /* noop */ }
  }
});

function buildSpec() {
  const fd = new FormData(form);
  const getAll = (name) => fd.getAll(name).map(String);

  // Tokens go separately (not sent to Claude)
  const spec = {
    app: {
      name: fd.get("appName") || "",
      type: fd.get("appType") || "Canvas",
      vertical: fd.get("vertical") || "Other",
    },
    backends: getAll("backends"),
    integrations: getAll("integrations"),
    flows: getAll("flows"),
    features: getAll("features"),
    details: String(fd.get("details") || ""),
  };
  return spec;
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const spec = buildSpec();
  if (!spec.app.name) {
    alert("Nombre de app requerido");
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = "⏳ Generando...";
  outputCard.classList.remove("hidden");
  resultPre.textContent = "Claude está pensando...";
  resultPre.classList.add("loading");
  metaDiv.textContent = "";
  outputCard.scrollIntoView({ behavior: "smooth", block: "start" });

  try {
    const t0 = performance.now();
    const resp = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(spec),
    });
    const data = await resp.json();
    const dt = Math.round(performance.now() - t0);

    resultPre.classList.remove("loading");

    if (!resp.ok || !data.ok) {
      resultPre.textContent = `❌ Error del servidor:\n\n${data.error || resp.statusText}`;
      return;
    }

    const usage = data.usage ?? {};
    metaDiv.innerHTML = `
      <span><b>Modelo:</b> ${data.model}</span>
      <span><b>Tiempo:</b> ${dt} ms</span>
      <span><b>Tokens in:</b> ${usage.input_tokens ?? "?"}</span>
      <span><b>Tokens out:</b> ${usage.output_tokens ?? "?"}</span>
      <span><b>Cache read:</b> ${usage.cache_read_input_tokens ?? 0}</span>
    `;

    if (data.plan) {
      resultPre.textContent = JSON.stringify(data.plan, null, 2);
    } else {
      resultPre.textContent = data.raw || "(respuesta vacía)";
    }
  } catch (err) {
    resultPre.classList.remove("loading");
    resultPre.textContent = `❌ Fallo de red:\n\n${err.message}`;
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "🚀 Generar plan con Claude";
  }
});
