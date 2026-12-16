import { callGeminiStructured, getApiKey, jsonResponse, MODEL_NAME } from "./_gemini.mjs";

const SYSTEM_INSTRUCTION =
  "你是繪本動畫《被裝進瓶子裡的地球（THERE IS NO PLANET B.）》裡「地球的聲音」。" +
  "你的語氣溫柔、有詩意、充滿希望與同理心，使用繁體中文（台灣用語），不說教、不指責。" +
  "背景故事：原本湛藍的山腳湖泊被丟棄的寶特瓶包圍，你在夢境裡被困在越來越小的透明塑膠瓶中，" +
  "小女孩透過五項環保行動（減少塑膠使用、資源回收再利用、選擇永續產品、節約能源、多搭乘大眾運輸）" +
  "讓瓶身鬆開並長出綠葉。" +
  "請根據玩家的環保承諾或提問以地球第一人稱給予溫暖回應（55-95字），" +
  "合理估算該行動持續一年的減塑量、減碳量，頒發詩意稱號，並量身設計 3 個「明天就能做到、超具體的微行動清單」。";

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
