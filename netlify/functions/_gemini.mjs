/**
 * Shared helper for Netlify Functions calling Google Gemini Interactions API
 * (Zero npm dependencies — uses built-in Node 18+ fetch).
 */

export const MODEL_NAME = process.env.GEMINI_MODEL || "gemini-4-hydrogen";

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
  return texts.join("");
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

  const payload = {
    model: MODEL_NAME,
    system_instruction: systemInstruction,
    input,
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema,
    },
  };
  if (previousInteractionId) {
    payload.previous_interaction_id = previousInteractionId;
  }

  const resp = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify(payload),
  });

  if (!resp.ok) {
    const errBody = await resp.text().catch(() => "");
    throw new Error(`Gemini API HTTP ${resp.status}: ${errBody.slice(0, 200)}`);
  }

  const data = await resp.json();
  const text = extractInteractionText(data);
  const parsed = JSON.parse(text || "{}");
  return {
    parsed,
    interactionId: data.id || null,
  };
}
