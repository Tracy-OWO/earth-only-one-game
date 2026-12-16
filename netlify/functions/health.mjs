import { getApiKey, jsonResponse, MODEL_NAME } from "./_gemini.mjs";

export default async function handler() {
  const keyReady = Boolean(getApiKey());
  return jsonResponse(200, {
    ok: true,
    gemini_ready: keyReady,
    hosting: "netlify",
    model: MODEL_NAME,
  });
}
