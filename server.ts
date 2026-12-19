import express from "express";
import fs from "fs";
import path from "path";
import { build as viteBuild, createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "5mb" }));

let isBuildingStandalone = false;

async function getStandaloneHtml(): Promise<string> {
  const distIndexPath = path.join(process.cwd(), "dist", "index.html");

  if (!fs.existsSync(distIndexPath)) {
    if (!isBuildingStandalone) {
      isBuildingStandalone = true;
      try {
        await viteBuild({ configFile: path.join(process.cwd(), "vite.config.ts") });
      } finally {
        isBuildingStandalone = false;
      }
    }
  }

  return fs.readFileSync(distIndexPath, "utf-8");
}

function injectPreloadedState(html: string, preloadedState?: unknown): string {
  if (!preloadedState || typeof preloadedState !== "object") {
    return html;
  }
  // Escape '<' so JSON payload can never break out of the script tag
  const safeJson = JSON.stringify(preloadedState).replace(/</g, "\\u003c");
  const scriptTag = `<script id="qqsm-preloaded-state">window.__QQSM_PRELOADED_STATE__ = ${safeJson};</script>`;
  if (html.includes("</head>")) {
    return html.replace("</head>", `${scriptTag}\n  </head>`);
  }
  return `${scriptTag}\n${html}`;
}

// Lazy-load Gemini client safely
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({ apiKey });
}

// Resilient Gemini generate content with automatic model fallback for 503 high demand / rate limits
async function generateContentWithFallback(
  ai: GoogleGenAI,
  prompt: string,
  responseMimeType: string = "application/json"
): Promise<string | null> {
  const modelsToTry = ["gemini-3.7-flash", "gemini-3.1-flash-lite", "gemini-flash-latest"];

  for (const model of modelsToTry) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType,
        },
      });

      const text = response.text?.trim();
      if (text) {
        return text;
      }
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      console.warn(`[Gemini API] Model ${model} encountered notice: ${errMsg}. Attempting fallback if available...`);
    }
  }

  return null;
}

// Health Check
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Export standalone single-file HTML ready to publish without any repository
app.get("/api/export-standalone", async (_req, res) => {
  try {
    const html = await getStandaloneHtml();
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="index.html"');
    res.send(html);
  } catch (error) {
    console.error("Error exporting standalone HTML:", error);
    res.status(500).json({ error: "No se pudo generar el archivo HTML independiente." });
  }
});

app.post("/api/export-standalone", async (req, res) => {
  try {
    const { includeState, state } = req.body || {};
    let html = await getStandaloneHtml();
    if (includeState && state) {
      html = injectPreloadedState(html, state);
    }
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="index.html"');
    res.send(html);
  } catch (error) {
    console.error("Error exporting standalone HTML with state:", error);
    res.status(500).json({ error: "No se pudo generar el archivo HTML independiente." });
  }
});

// Lifeline: AI Friend / Expert advice
app.post("/api/ai/friend-advice", async (req, res) => {
  const { question, options, category, friendType, correctAnswerIndex } = req.body;
  const fallbackIndex =
    typeof correctAnswerIndex === "number" && correctAnswerIndex >= 0 && correctAnswerIndex < (options?.length || 4)
      ? correctAnswerIndex
      : 0;
  const fallbackOption = options?.[fallbackIndex] || "Opción A";

  try {
    const ai = getGeminiClient();

    if (!ai) {
      // Graceful fallback response if no API key
      const randomConfidence = Math.floor(Math.random() * 15) + 80; // 80-95%
      return res.json({
        thought: "¡Hola! Analicé rápidamente las opciones disponibles...",
        suggestedOption: fallbackOption,
        suggestedOptionIndex: fallbackIndex,
        confidence: randomConfidence,
        explanation: `Basándome en mis conocimientos de ${category || "cultura general"}, "${fallbackOption}" es con certeza la opción correcta. ¡Mucho éxito en el Asiento Caliente!`,
        isAiPowered: false,
      });
    }

    const personaPrompt =
      friendType === "academic"
        ? "un profesor universitario experto y minucioso"
        : friendType === "casual"
        ? "el mejor amigo del concursante, un poco nervioso pero seguro y leal"
        : "un sabio enciclopédico de televisión";

    const prompt = `Actúa como ${personaPrompt} en el programa "¿Quién Quiere Ser Millonario?".
El concursante te ha llamado para pedirte ayuda con la siguiente pregunta de ${category || "cultura general"}:
Pregunta: "${question}"
Opciones disponibles:
${(options || []).map((opt: string, i: number) => `${String.fromCharCode(65 + i)}: ${opt}`).join("\n")}

Responde en formato JSON válido con la siguiente estructura exacta:
{
  "thought": "Una frase corta y dramática de saludo/pensamiento (máximo 15 palabras)",
  "suggestedOptionIndex": 0, // índice de la opción correcta (0 para A, 1 para B, 2 para C, 3 para D)
  "suggestedOptionText": "texto exacto de la opción",
  "confidence": 88, // número entre 60 y 98 de nivel de seguridad
  "explanation": "Breve explicación en 1 o 2 oraciones con tono natural y de suspenso (máximo 35 palabras)"
}
Devuelve ÚNICAMENTE el bloque JSON.`;

    const rawText = await generateContentWithFallback(ai, prompt, "application/json");

    if (rawText) {
      const data = JSON.parse(rawText);
      const chosenIndex = typeof data.suggestedOptionIndex === "number" ? data.suggestedOptionIndex : fallbackIndex;
      const chosenText = data.suggestedOptionText || options?.[chosenIndex] || fallbackOption;

      return res.json({
        thought: data.thought || "¡Qué pregunta tan emocionante! Déjame pensar un segundo...",
        suggestedOption: chosenText,
        suggestedOptionIndex: chosenIndex,
        confidence: data.confidence || 88,
        explanation: data.explanation || `Analizando las alternativas con detenimiento, ${chosenText} es la opción correcta.`,
        isAiPowered: true,
      });
    }

    // If all models were unavailable, return a clean and reliable advice response
    return res.status(200).json({
      thought: "¡Hola! He estado revisando minuciosamente esta pregunta...",
      suggestedOption: fallbackOption,
      suggestedOptionIndex: fallbackIndex,
      confidence: 88,
      explanation: `Por lo que conozco sobre ${category || "el tema"}, la opción más sólida y certera es "${fallbackOption}".`,
      isAiPowered: false,
    });
  } catch (error) {
    console.warn("Notice in /api/ai/friend-advice fallback handling:", error);
    return res.status(200).json({
      thought: "¡Hola! Se nos acaba el tiempo del comodín...",
      suggestedOption: fallbackOption,
      suggestedOptionIndex: fallbackIndex,
      confidence: 85,
      explanation: `Revisando las alternativas a toda velocidad, considero que "${fallbackOption}" es la respuesta correcta.`,
      isAiPowered: false,
    });
  }
});

// Dynamic Question Generation with Gemini
app.post("/api/ai/generate-questions", async (req, res) => {
  try {
    const { topic = "Cultura General", count = 15 } = req.body;
    const ai = getGeminiClient();

    if (!ai) {
      return res.status(400).json({
        error: "GEMINI_API_KEY is not configured. Using standard high-quality bank instead.",
      });
    }

    const prompt = `Genera un paquete de ${count} preguntas para el juego "¿Quién Quiere Ser Millonario?" sobre el tema: "${topic}".
Las preguntas deben ir en orden estricto de dificultad ascendente del nivel 1 (muy fácil) al nivel ${count} (muy difícil/experto).
Para cada pregunta, proporciona 4 opciones de respuesta donde EXACTAMENTE UNA es correcta, y el índice de la respuesta correcta (0, 1, 2, o 3).

Devuelve un array JSON con esta estructura exacta para cada elemento:
[
  {
    "level": 1,
    "prize": 100,
    "question": "¿Pregunta?",
    "options": ["Opción A", "Opción B", "Opción C", "Opción D"],
    "correctAnswerIndex": 0,
    "category": "${topic}",
    "explanation": "Breve dato curioso de por qué es la correcta."
  }
]`;

    const rawText = await generateContentWithFallback(ai, prompt, "application/json");
    if (rawText) {
      const parsed = JSON.parse(rawText);
      return res.json({ questions: parsed });
    }

    return res.status(503).json({ error: "Service currently busy. Please try again in a moment." });
  } catch (error) {
    console.error("Error generating questions:", error);
    return res.status(500).json({ error: "Failed to generate questions" });
  }
});

// Vite & Static file handling
async function start() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`¿Quién Quiere Ser Millonario? server running on http://0.0.0.0:${PORT}`);
  });
}

start();
