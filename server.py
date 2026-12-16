"""
《被裝進瓶子裡的地球 — THERE IS NO PLANET B.》
Lightweight Python server + Gemini API (Interactions API with gemini-4-hydrogen).

Usage:
    pip install -U google-genai
    set GEMINI_API_KEY=your_api_key_here      (CMD)
    $env:GEMINI_API_KEY="your_api_key_here"   (PowerShell)
    python server.py
Then open http://localhost:8000 in your browser.
"""

from __future__ import annotations

import json
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any

try:
    from google import genai
except ImportError:
    genai = None  # type: ignore[assignment]

MODEL_NAME = os.environ.get("GEMINI_MODEL", "gemini-4-hydrogen")
PORT = int(os.environ.get("PORT", "8000"))
BASE_DIR = Path(__file__).resolve().parent

EARTH_SYSTEM_INSTRUCTION = (
    "你是繪本動畫《被裝進瓶子裡的地球（THERE IS NO PLANET B.）》裡「地球的聲音」。"
    "你的語氣溫柔、有詩意、充滿希望與同理心，使用繁體中文（台灣用語），不說教、不指責。"
    "背景故事：原本湛藍的山腳湖泊被丟棄的寶特瓶包圍，你在夢境裡被困在越來越小的透明塑膠瓶中，"
    "小女孩透過五項環保行動（減少塑膠使用、資源回收再利用、選擇永續產品、節約能源、多搭乘大眾運輸）"
    "讓瓶身鬆開並長出綠葉。"
    "請根據玩家的環保承諾或提問，以地球第一人稱給予溫暖回應（約 55–95 字），"
    "並合理估算該行動持續一年的減塑量、減碳量，頒發四到八字繁體中文守護稱號，且量身設計 3 個明天就能做到的小行動。"
)

EARTH_DIALOGUE_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "earth_reply": {
            "type": "string",
            "description": "地球第一人稱的溫柔繁體中文回應（55-95字），呼應玩家的話與山林湖泊意象。",
        },
        "matched_action": {
            "type": "string",
            "description": "最對應的五項環保行動之一（例如：減少塑膠使用、資源回收再利用、選擇永續產品、節約能源、多搭乘大眾運輸）。",
        },
        "plastic_saved_estimate": {
            "type": "string",
            "description": "簡短估算一年可減少的塑膠數量（例如：約 150 個塑膠杯／袋）。",
        },
        "co2_saved_estimate": {
            "type": "string",
            "description": "簡短估算一年可減少的碳排放量（例如：約 24 kg CO₂）。",
        },
        "guardian_title": {
            "type": "string",
            "description": "頒給玩家的專屬繁體中文守護稱號（4-8字，例如：湛藍湖畔減塑行者）。",
        },
        "certificate_blessing": {
            "type": "string",
            "description": "印在守護證書上的一句簡短祝福（20-32字）。",
        },
        "tomorrow_tips": {
            "type": "array",
            "minItems": 3,
            "maxItems": 3,
            "items": {"type": "string"},
            "description": "量身設計的 3 個明天就能輕鬆做到的環保小行動（每點 10-20 字）。",
        },
    },
    "required": [
        "earth_reply",
        "matched_action",
        "plastic_saved_estimate",
        "co2_saved_estimate",
        "guardian_title",
        "certificate_blessing",
        "tomorrow_tips",
    ],
}

CH1_REVIEW_SYSTEM_INSTRUCTION = (
    "你是繪本《被裝進瓶子裡的地球（THERE IS NO PLANET B.）》裡溫柔的「地球的聲音」。"
    "玩家剛完成第一章「湖畔淨灘分類小遊戲」。請根據他的實際分類表現（清理件數、最高連擊、曾分類錯誤的物品）"
    "用繁體中文（台灣用語）給予溫暖有畫面感的專屬講評（45-70字）、針對曾分錯的物品給一句清楚實用的分類提醒（25-45字）、頒發 4-7 字淨灘稱號，並額外隨機提供一則新鮮有趣的減塑或回收環保小知識（30-55字）。"
)

CH1_REVIEW_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "review_comment": {"type": "string"},
        "tailored_tip": {"type": "string"},
        "cleanup_badge": {"type": "string"},
        "eco_fact": {"type": "string"},
    },
    "required": ["review_comment", "tailored_tip", "cleanup_badge", "eco_fact"],
}

SCENARIO_SYSTEM_INSTRUCTION = (
    "你是《地球只有一個（THERE IS NO PLANET B.）》互動環保小遊戲的關卡編劇。"
    "請以台灣大學生或日常生活為背景，使用繁體中文，設計一題有趣且具教育意義的「環保二選一情境題」，"
    "對應五大環保行動之一（減少塑膠使用、資源回收再利用、選擇永續產品、節約能源、多搭乘大眾運輸）。"
    "其中必須剛好有 1 個正確環保選項（correct: true）與 1 個不環保的便利選項（correct: false）。"
)

SCENARIO_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "actionName": {"type": "string", "description": "對應的五項環保行動名稱"},
        "emoji": {"type": "string", "description": "單一合適的 emoji"},
        "title": {"type": "string", "description": "情境標題（6-12字）"},
        "quote": {"type": "string", "description": "一句簡短引語（12-22字）"},
        "prompt": {"type": "string", "description": "日常生活情境描述（35-65字）"},
        "choices": {
            "type": "array",
            "minItems": 2,
            "maxItems": 2,
            "items": {
                "type": "object",
                "properties": {
                    "label": {"type": "string", "description": "選項敘述（15-32字）"},
                    "correct": {"type": "boolean", "description": "是否為友善地球的行動"},
                    "earthReply": {"type": "string", "description": "地球第一人稱回饋（25-45字）"},
                    "fact": {"type": "string", "description": "相關環保知識（20-40字）"},
                },
                "required": ["label", "correct", "earthReply", "fact"],
            },
        },
    },
    "required": ["actionName", "emoji", "title", "quote", "prompt", "choices"],
}


def get_gemini_client():
    """Return a Google GenAI client if google-genai and GEMINI_API_KEY are configured."""
    if genai is None:
        return None
    if not (os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")):
        return None
    return genai.Client()


class EcoGameHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(BASE_DIR), **kwargs)

    def send_json(self, status_code: int, payload: dict[str, Any]) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def read_json_body(self) -> dict[str, Any]:
        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0:
            return {}
        raw = self.rfile.read(length)
        return json.loads(raw.decode("utf-8"))

    def do_GET(self) -> None:
        if self.path.split("?")[0] == "/api/health":
            client = get_gemini_client()
            self.send_json(
                200,
                {
                    "ok": True,
                    "gemini_ready": client is not None,
                    "sdk_installed": genai is not None,
                    "api_key_present": bool(
                        os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")
                    ),
                    "model": MODEL_NAME,
                },
            )
            return
        super().do_GET()

    def do_POST(self) -> None:
        route = self.path.split("?")[0]
        if route == "/api/earth-dialogue":
            self.handle_earth_dialogue()
        elif route == "/api/generate-scenario":
            self.handle_generate_scenario()
        elif route == "/api/ch1-review":
            self.handle_ch1_review()
        else:
            self.send_json(404, {"error": "Not found"})

    def handle_ch1_review(self) -> None:
        client = get_gemini_client()
        if client is None:
            self.send_json(503, {"error": "Gemini API 未設定，請使用離線模式或設定 GEMINI_API_KEY。"})
            return

        try:
            body = self.read_json_body()
            cleaned = int(body.get("cleaned", 0))
            max_combo = int(body.get("max_combo", 0))
            mistakes = int(body.get("mistakes", 0))
            wrong_items = body.get("wrong_items") or []
            wrong_text = (
                f"曾分類錯誤的物品：{'、'.join(str(x) for x in wrong_items[:5])}。"
                if wrong_items
                else "全程分類零失誤！"
            )
            prompt = f"玩家剛完成湖畔淨灘：共清理 {cleaned} 件垃圾、最高連擊 x{max_combo}、失誤 {mistakes} 次。{wrong_text}"
            interaction = client.interactions.create(
                model=MODEL_NAME,
                system_instruction=CH1_REVIEW_SYSTEM_INSTRUCTION,
                input=prompt,
                response_format={
                    "type": "text",
                    "mime_type": "application/json",
                    "schema": CH1_REVIEW_SCHEMA,
                },
            )
            parsed = json.loads(interaction.output_text or "{}")
            parsed["source"] = "gemini"
            parsed["model"] = MODEL_NAME
            self.send_json(200, parsed)
        except Exception as exc:
            self.send_json(500, {"error": f"Gemini API error: {exc}"})

    def handle_earth_dialogue(self) -> None:
        client = get_gemini_client()
        if client is None:
            self.send_json(503, {"error": "Gemini API 未設定，請使用離線模式或設定 GEMINI_API_KEY。"})
            return

        try:
            body = self.read_json_body()
            message = str(body.get("message", "")).strip()
            score = int(body.get("score", 0))
            prev_id = body.get("previous_interaction_id")
            if not message:
                self.send_json(400, {"error": "message is required"})
                return

            user_prompt = (
                f"玩家在《被裝進瓶子裡的地球》小遊戲中目前獲得 {score} 分，"
                f"他把手貼上瓶身對你說：「{message}」\n"
                "請以地球的聲音溫柔回應他，並完成結構化環保影響評估。"
            )

            kwargs: dict[str, Any] = {
                "model": MODEL_NAME,
                "system_instruction": EARTH_SYSTEM_INSTRUCTION,
                "input": user_prompt,
                "response_format": {
                    "type": "text",
                    "mime_type": "application/json",
                    "schema": EARTH_DIALOGUE_SCHEMA,
                },
            }
            if isinstance(prev_id, str) and prev_id:
                kwargs["previous_interaction_id"] = prev_id

            interaction = client.interactions.create(**kwargs)
            parsed = json.loads(interaction.output_text or "{}")
            parsed["source"] = "gemini"
            parsed["model"] = MODEL_NAME
            parsed["interaction_id"] = interaction.id
            self.send_json(200, parsed)
        except Exception as exc:
            self.send_json(500, {"error": f"Gemini API error: {exc}"})

    def handle_generate_scenario(self) -> None:
        client = get_gemini_client()
        if client is None:
            self.send_json(503, {"error": "Gemini API 未設定，請使用離線模式或設定 GEMINI_API_KEY。"})
            return

        try:
            body = self.read_json_body()
            prev_titles = body.get("previous_titles") or []
            topic = str(body.get("topic", "")).strip()
            avoid_text = "、".join(str(t) for t in prev_titles[:12])
            topic_part = (
                f"請務必圍繞以下指定生活主題出題：『{topic}』。"
                if topic
                else "請設計一題全新、貼近台灣大學生日常的環保行動二選一情境題。"
            )
            prompt = topic_part + (f"請避開以下已出現過的場景：{avoid_text}。" if avoid_text else "")

            interaction = client.interactions.create(
                model=MODEL_NAME,
                system_instruction=SCENARIO_SYSTEM_INSTRUCTION,
                input=prompt,
                response_format={
                    "type": "text",
                    "mime_type": "application/json",
                    "schema": SCENARIO_SCHEMA,
                },
            )
            parsed = json.loads(interaction.output_text or "{}")
            parsed["source"] = "gemini"
            parsed["model"] = MODEL_NAME
            self.send_json(200, parsed)
        except Exception as exc:
            self.send_json(500, {"error": f"Gemini API error: {exc}"})


def main() -> None:
    server = ThreadingHTTPServer(("127.0.0.1", PORT), EcoGameHandler)
    ready = get_gemini_client() is not None
    print("=" * 60)
    print(f"🌍 《被裝進瓶子裡的地球》互動小遊戲已啟動：http://localhost:{PORT}")
    print(f"✨ Gemini API 模式：{'已啟用 (' + MODEL_NAME + ')' if ready else '未設定金鑰（自動啟用內建單機離線劇本）'}")
    print("=" * 60)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n伺服器已關閉。")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
