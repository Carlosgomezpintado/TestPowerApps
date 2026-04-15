import "dotenv/config";
import express, { type Request, type Response } from "express";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import Anthropic from "@anthropic-ai/sdk";

const __dirname = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT ?? 3000);
const MODEL = process.env.CLAUDE_MODEL ?? "claude-sonnet-4-6";

if (!process.env.ANTHROPIC_API_KEY) {
  console.error("[server] Falta ANTHROPIC_API_KEY en .env — crea uno en console.anthropic.com");
  process.exit(1);
}

const anthropic = new Anthropic();

const app = express();
app.use(express.json({ limit: "1mb" }));
app.use(express.static(join(__dirname, "..", "public")));

const SYSTEM_PROMPT = `Eres un arquitecto experto en Microsoft Power Platform (Power Apps canvas/MDA, Power Automate, Dataverse, SharePoint, Power Pages, Copilot Studio).

Misión: dado un spec de app que te manda un maker, devuelves un plan técnico COMPLETO y PERSONALIZADO.

Responde ÚNICAMENTE con JSON válido con esta estructura exacta (sin markdown fences, sin explicación extra):

{
  "appName": "string",
  "appType": "Canvas | ModelDriven | PowerPages | CodeApp",
  "architectureSummary": "Resumen ejecutivo en 3-5 frases de la arquitectura recomendada",
  "referenceArchetype": "CRUD enterprise | Citizen dev | Field offline | Docs management | Approval workflow | Analytics | External portal | Custom",
  "dataModel": [
    {
      "storage": "Dataverse | SharePoint | SQL | Excel | Azure Blob",
      "entityName": "string",
      "displayName": "string",
      "columns": [
        { "name": "string", "type": "Text|Number|Choice|DateTime|Boolean|Lookup|URL|Memo|File", "required": true, "notes": "string opcional" }
      ]
    }
  ],
  "screens": [
    {
      "name": "string",
      "purpose": "string",
      "keyControls": ["Gallery", "Form", "Chart"],
      "dataBindings": ["lista de entities usadas"]
    }
  ],
  "flows": [
    {
      "name": "string",
      "trigger": "Manual | Recurrence | WhenRowAdded | WhenFileCreated | WhenEmailArrives | HTTP",
      "purpose": "string",
      "steps": ["descripción de cada step en orden"],
      "required": true
    }
  ],
  "integrations": [
    { "product": "Teams | Outlook | Graph | Azure OpenAI | AI Builder | Power BI | Custom Connector", "purpose": "string" }
  ],
  "powerFxSnippets": [
    { "context": "cuándo usarlo", "code": "fórmula Power Fx real" }
  ],
  "deploymentSteps": ["paso 1", "paso 2", "..."],
  "licensingNotes": "Implicaciones de licenciamiento (M365 seeded / Premium $5-20 / Dev Plan) con cálculo estimado",
  "governanceWarnings": ["avisos críticos (DLP, delegación, storage, security model)"],
  "rationale": "Justificación de las decisiones de arquitectura en ~200 palabras"
}

Reglas:
- Si el maker pide Dataverse pero no tiene licencia premium, recomienda fallback SharePoint + migration path
- Si marca ingestas externas (KEV, feeds), incluye automáticamente un flow Recurrence
- Si marca offline, incluye patrones SaveData/LoadData en powerFxSnippets
- Si marca multi-language, incluye Language() en snippets
- Valida delegación SharePoint (500/2000) en governanceWarnings si storage=SharePoint y se espera volumen alto
- Prosa técnica en español, identificadores y keywords en inglés.`;

app.post("/api/generate", async (req: Request, res: Response) => {
  try {
    const spec = req.body ?? {};
    const userMessage = `Genera el plan técnico para esta app:\n\n\`\`\`json\n${JSON.stringify(spec, null, 2)}\n\`\`\``;

    const response = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 8192,
      system: [
        {
          type: "text",
          text: SYSTEM_PROMPT,
          cache_control: { type: "ephemeral" },
        },
      ],
      messages: [{ role: "user", content: userMessage }],
    });

    const textBlock = response.content.find((b) => b.type === "text");
    const raw = textBlock && textBlock.type === "text" ? textBlock.text : "";

    let parsed: unknown = null;
    try {
      const jsonStart = raw.indexOf("{");
      const jsonEnd = raw.lastIndexOf("}");
      if (jsonStart >= 0 && jsonEnd > jsonStart) {
        parsed = JSON.parse(raw.slice(jsonStart, jsonEnd + 1));
      }
    } catch (err) {
      console.error("[server] JSON parse failed:", (err as Error).message);
    }

    res.json({
      ok: true,
      model: MODEL,
      raw,
      plan: parsed,
      usage: response.usage,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[server] /api/generate error:", message);
    res.status(500).json({ ok: false, error: message });
  }
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, model: MODEL });
});

app.listen(PORT, () => {
  console.log(`[server] TestPowerApps mockup escuchando en http://localhost:${PORT}`);
  console.log(`[server] Modelo Claude: ${MODEL}`);
});
