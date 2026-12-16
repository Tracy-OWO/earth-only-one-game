/**
 * Shared helper for Netlify Functions calling Google Gemini Interactions API
 * Uses fast thinking_level ("low" on gemini-4-hydrogen, automatic fallback to gemini-3.5-flash-lite)
 * so responses return in ~1-2 seconds well within Netlify Function timeouts.
 */

export const MODEL_NAME = process.env.GEMINI_MODEL || "gemini-4-hydrogen";
const FALLBACK_MODEL = "gemini-3.5-flash-lite";

export function jsonResponse(status, payload) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

export function getApiKey() {
  return (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "").trim();
}

function extractInteractionText(respJson) {
  if (typeof respJson.output_text === "string" && respJson.output_text) {
    return respJson.output_text;
  }
  const steps = Array.isArray(respJson.steps) ? respJson.steps : [];
  const texts = [];
  for (let i = steps.length - 1; i >= 0; i--) {
    const step = steps[i];
    if (step && step.type === "model_output" && Array.isArray(step.content)) {
      const partTexts = step.content
        .filter((c) => c && c.type === "text" && typeof c.text === "string")
        .map((c) => c.text);
      if (partTexts.length > 0) {
        texts.unshift(partTexts.join(""));
      }
    } else if (texts.length > 0) {
      break;
    }
  }
  if (texts.length > 0) return texts.join("");

  // Defensive fallback for legacy outputs shape if ever returned
  const outputs = Array.isArray(respJson.outputs) ? respJson.outputs : [];
  for (let i = outputs.length - 1; i >= 0; i--) {
    if (outputs[i] && typeof outputs[i].text === "string") {
      return outputs[i].text;
    }
  }
  return "";
}

async function requestOnce({
  apiKey,
  model,
  thinkingLevel,
  systemInstruction,
  input,
  schema,
  previousInteractionId,
  timeoutMs,
}) {
  const payload = {
    model,
    system_instruction: systemInstruction,
    input,
    generation_config: {
      thinking_level: thinkingLevel,
      temperature: 0.7,
    },
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema,
    },
  };
  if (previousInteractionId) {
    payload.previous_interaction_id = previousInteractionId;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch("https://generativelanguage.googleapis.com/v1/interactions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!resp.ok) {
      const errBody = await resp.text().catch(() => "");
      throw new Error(`HTTP ${resp.status}: ${errBody.slice(0, 180)}`);
    }

    const data = await resp.json();
    const rawText = extractInteractionText(data).trim();
    const cleanJson = rawText.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
    const parsed = JSON.parse(cleanJson);
    return {
      parsed,
      interactionId: data.id || null,
      usedModel: model,
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function callGeminiStructured({
  systemInstruction,
  input,
  schema,
  previousInteractionId = null,
}) {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured in Netlify Environment Variables.");
  }

  // Try fast primary model first (low thinking = ~1-2s), fallback to ultra-fast flash-lite if needed
  const primaryThinking = MODEL_NAME.includes("flash-lite") ? "minimal" : "low";
  try {
    return await requestOnce({
      apiKey,
      model: MODEL_NAME,
      thinkingLevel: primaryThinking,
      systemInstruction,
      input,
      schema,
      previousInteractionId,
      timeoutMs: 7500,
    });
  } catch (primaryErr) {
    if (MODEL_NAME === FALLBACK_MODEL) throw primaryErr;
    return await requestOnce({
      apiKey,
      model: FALLBACK_MODEL,
      thinkingLevel: "minimal",
      systemInstruction,
      input,
      schema,
      previousInteractionId: null,
      timeoutMs: 7500,
    });
  }
}
