import { callGeminiStructured, getApiKey, jsonResponse, MODEL_NAME } from "./_gemini.mjs";

const SYSTEM_INSTRUCTION =
  "你是繪本《被裝進瓶子裡的地球（THERE IS NO PLANET B.）》裡溫柔的「地球的聲音」。" +
  "玩家剛完成第一章「湖畔淨灘分類小遊戲」。請根據他的實際分類表現（清理件數、最高連擊、曾分類錯誤的物品）" +
  "用繁體中文（台灣用語）給予溫暖有畫面感的專屬講評（45-70字）、針對他曾分錯的物品給一句清楚實用的生活分類提醒（25-45字）、頒發淨灘稱號，並額外隨機提供一則新鮮有趣的減塑或資源回收環保小知識（30-55字）。";

const SCHEMA = {
  type: "object",
  properties: {
    review_comment: {
      type: "string",
      description: "地球對玩家這場淨灘表現的專屬溫柔講評（45-70字）",
    },
    tailored_tip: {
      type: "string",
      description: "針對玩家曾分錯物品的實用分類提醒，或全對時的進階鼓勵（25-45字）",
    },
    cleanup_badge: {
      type: "string",
      description: "頒給這場淨灘表現的簡短趣味稱號（4-7字，例如：極速清湖達人）",
    },
    eco_fact: {
      type: "string",
      description: "一則隨機、有趣且準確的日常減塑或資源回收環保小知識（30-55字）",
    },
  },
  required: ["review_comment", "tailored_tip", "cleanup_badge", "eco_fact"],
};

export default async function handler(req) {
  if (req.method !== "POST") return jsonResponse(405, { error: "Method not allowed" });
  if (!getApiKey()) return jsonResponse(503, { error: "GEMINI_API_KEY not configured" });

  try {
    const body = await req.json();
    const cleaned = Number(body.cleaned || 0);
    const maxCombo = Number(body.max_combo || 0);
    const mistakes = Number(body.mistakes || 0);
    const wrongItems = Array.isArray(body.wrong_items) ? body.wrong_items.slice(0, 5) : [];

    const wrongSummary =
      wrongItems.length > 0
        ? `曾分類錯誤的物品：${wrongItems.join("、")}。`
        : "全程分類零失誤！";

    const prompt =
      `玩家剛完成湖畔淨灘：共清理 ${cleaned} 件垃圾、最高連擊 x${maxCombo}、失誤 ${mistakes} 次。${wrongSummary}\n` +
      "請以地球的聲音給他專屬講評與實用提醒。";

    const { parsed } = await callGeminiStructured({
      systemInstruction: SYSTEM_INSTRUCTION,
      input: prompt,
      schema: SCHEMA,
    });

    return jsonResponse(200, { ...parsed, source: "gemini", model: MODEL_NAME });
  } catch (err) {
    return jsonResponse(500, { error: String(err.message || err) });
  }
}
