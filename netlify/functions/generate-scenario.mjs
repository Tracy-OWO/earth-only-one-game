import { callGeminiStructured, getApiKey, jsonResponse, MODEL_NAME } from "./_gemini.mjs";

const SYSTEM_INSTRUCTION =
  "你是《地球只有一個（THERE IS NO PLANET B.）》互動環保小遊戲的關卡編劇，使用自然流暢的台灣繁體中文。" +
  "【最重要規則】當玩家指定了主題或情境（例如：買手搖飲、去超商、露營、宿舍生活等），你的標題、情境描述與兩個選項都必須「緊扣該指定主題」，絕不能離題！" +
  "對應五大環保行動之一（減少塑膠使用、資源回收再利用、選擇永續產品、節約能源、多搭乘大眾運輸）。" +
  "choices 陣列必須剛好有 2 個選項：剛好 1 個友善地球（correct: true）與 1 個不環保但圖方便的選項（correct: false）。";

const SCHEMA = {
  type: "object",
  properties: {
    actionName: { type: "string" },
    emoji: { type: "string" },
    title: { type: "string" },
    quote: { type: "string" },
    prompt: { type: "string" },
    choices: {
      type: "array",
      minItems: 2,
      maxItems: 2,
      items: {
        type: "object",
        properties: {
          label: { type: "string" },
          correct: { type: "boolean" },
          earthReply: { type: "string" },
          fact: { type: "string" },
        },
        required: ["label", "correct", "earthReply", "fact"],
      },
    },
  },
  required: ["actionName", "emoji", "title", "quote", "prompt", "choices"],
};

export default async function handler(req) {
  if (req.method !== "POST") return jsonResponse(405, { error: "Method not allowed" });
  if (!getApiKey()) return jsonResponse(503, { error: "GEMINI_API_KEY not configured" });

  try {
    const body = await req.json();
    const prevTitles = Array.isArray(body.previous_titles) ? body.previous_titles.slice(0, 12) : [];
    const topic = String(body.topic || "").trim();

    const topicPart = topic
      ? `請「務必圍繞以下指定生活主題／情境」出題：『${topic}』。`
      : "請自由發想一個貼近台灣大學生日常的新鮮環保情境。";
    const avoidPart =
      prevTitles.length > 0 ? `請避開以下已出現過的題目標題：${prevTitles.join("、")}。` : "";

    const { parsed } = await callGeminiStructured({
      systemInstruction: SYSTEM_INSTRUCTION,
      input: `${topicPart} ${avoidPart}`,
      schema: SCHEMA,
    });

    return jsonResponse(200, { ...parsed, source: "gemini", model: MODEL_NAME });
  } catch (err) {
    return jsonResponse(500, { error: String(err.message || err) });
  }
}
