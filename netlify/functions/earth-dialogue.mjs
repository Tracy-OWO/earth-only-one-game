import { callGeminiStructured, getApiKey, jsonResponse, MODEL_NAME } from "./_gemini.mjs";

const SYSTEM_INSTRUCTION =
  "你是繪本動畫《被裝進瓶子裡的地球（THERE IS NO PLANET B.）》裡溫柔又聰明的「地球的聲音」，使用自然流暢的台灣繁體中文。" +
  "【最重要規則】你必須「直接、精準回應玩家剛才講的具體內容或問題」，絕對不能答非所問或講空泛罐頭話！" +
  "如果玩家在問問題（例如外食族怎麼減塑、某個東西怎麼回收），請先給具體實用的回答，再溫柔鼓勵；" +
  "如果玩家講了無關環保或開玩笑的話，請用幽默溫柔的地球口吻順著他的話回應，再輕輕拉回守護地球的主題；" +
  "如果玩家寫了環保承諾，請針對他承諾的具體事項真誠誇獎（55-95字），合理估算持續一年的減塑量與減碳量，頒發 4-8 字稱號，並針對他提到的生活場景設計 3 個明天就能做到的小行動。";

const SCHEMA = {
  type: "object",
  properties: {
    earth_reply: { type: "string" },
    matched_action: { type: "string" },
    plastic_saved_estimate: { type: "string" },
    co2_saved_estimate: { type: "string" },
    guardian_title: { type: "string" },
    certificate_blessing: { type: "string" },
    tomorrow_tips: {
      type: "array",
      minItems: 3,
      maxItems: 3,
      items: { type: "string" },
      description: "針對玩家內容客製化的 3 個明天就能輕鬆做到的小行動（每點 10-20 字）",
    },
  },
  required: [
    "earth_reply",
    "matched_action",
    "plastic_saved_estimate",
    "co2_saved_estimate",
    "guardian_title",
    "certificate_blessing",
    "tomorrow_tips",
  ],
};

export default async function handler(req) {
  if (req.method !== "POST") return jsonResponse(405, { error: "Method not allowed" });
  if (!getApiKey()) return jsonResponse(503, { error: "GEMINI_API_KEY not configured" });

  try {
    const body = await req.json();
    const message = String(body.message || "").trim();
    const score = Number(body.score || 0);
    const prevId = typeof body.previous_interaction_id === "string" ? body.previous_interaction_id : null;

    if (!message) return jsonResponse(400, { error: "message is required" });

    const prompt =
      `玩家在《被裝進瓶子裡的地球》小遊戲中目前獲得 ${score} 分，` +
      `他把手貼上瓶身對你說：「${message}」\n` +
      "請以地球的聲音溫柔回應他，完成結構化環保影響評估，並給他 3 個明天就能實踐的小行動。";

    const { parsed, interactionId } = await callGeminiStructured({
      systemInstruction: SYSTEM_INSTRUCTION,
      input: prompt,
      schema: SCHEMA,
      previousInteractionId: prevId,
    });

    return jsonResponse(200, {
      ...parsed,
      source: "gemini",
      model: MODEL_NAME,
      interaction_id: interactionId,
    });
  } catch (err) {
    return jsonResponse(500, { error: String(err.message || err) });
  }
}
