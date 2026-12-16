/**
 * 《被裝進瓶子裡的地球 — THERE IS NO PLANET B.》
 * Interactive 3-Chapter Eco Mini-Game + Gemini 4 Hydrogen API Integration
 */
(function () {
  "use strict";

  const DATA = window.ECO_GAME_DATA;
  const AUDIO = window.ecoAudio;

  // ==================== GLOBAL STATE ====================
  const state = {
    screen: "title",
    score: 0,
    healPct: 10,
    aiConnected: false,
    aiMode: "offline", // "backend" | "direct" | "offline"
    directApiKey: "",
    aiModel: "gemini-4-hydrogen",
    previousInteractionId: null,
    // Chapter 1
    ch1Running: false,
    ch1Timer: 45,
    ch1Cleaned: 0,
    ch1Target: 12,
    ch1Combo: 0,
    ch1MaxCombo: 0,
    ch1Mistakes: 0,
    ch1WrongItems: [],
    ch1LastFactIdx: -1,
    ch1Items: [],
    ch1SelectedUid: null,
    ch1RafId: null,
    ch1TickId: null,
    ch1SpawnId: null,
    ch1UidCounter: 1,
    // Chapter 2
    ch2Index: 0,
    ch2Completed: new Set(),
    ch2BonusMode: false,
    ch2BonusIndex: 0,
    ch2CurrentScenario: null,
    // Chapter 3 / Certificate
    pledgeText: "從今天起，自備水壺與環保袋，守護我們唯一的地球。",
    earthBlessing: "謝謝你記得珍惜我，小小的行動正在改變大大的未來。",
    guardianTitle: "湖畔守護見習生",
    matchedAction: "五項環保行動",
    plasticSaved: "約 150 個",
    co2Saved: "約 22 kg CO₂",
    certBgImage: null,
    certBgLoaded: false
  };

  // ==================== DOM REFERENCES ====================
  const $ = (id) => document.getElementById(id);

  const screens = {
    title: $("screen-title"),
    intro: $("screen-intro"),
    chapter1: $("screen-chapter1"),
    chapter2: $("screen-chapter2"),
    chapter3: $("screen-chapter3")
  };

  const hud = $("top-hud");
  const hudChapter = $("hud-chapter");
  const hudHealPct = $("hud-heal-pct");
  const hudHealBar = $("hud-heal-bar");
  const hudScore = $("hud-score");
  const aiBadge = $("btn-ai-status");
  const aiStatusText = $("ai-status-text");

  // ==================== AMBIENT PARTICLES ====================
  function initAmbientCanvas() {
    const canvas = $("ambient-canvas");
    const ctx = canvas.getContext("2d");
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const particles = Array.from({ length: 34 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.5 + Math.random() * 2.8,
      vx: (Math.random() - 0.5) * 0.35,
      vy: -0.15 - Math.random() * 0.35,
      alpha: 0.25 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2
    }));

    window.addEventListener("resize", () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    });

    function loop() {
      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.phase += 0.025;
        if (p.y < -10) {
          p.y = height + 10;
          p.x = Math.random() * width;
        }
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;

        const glowAlpha = p.alpha * (0.55 + 0.45 * Math.sin(p.phase));
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle =
          state.screen === "chapter2" || state.screen === "title"
            ? `rgba(218, 252, 178, ${glowAlpha})`
            : `rgba(255, 246, 180, ${glowAlpha * 0.85})`;
        ctx.fill();
      }
      requestAnimationFrame(loop);
    }
    loop();
  }

  // ==================== HUD & NAVIGATION ====================
  function updateHud() {
    hudScore.textContent = state.score;
    const clamped = Math.max(5, Math.min(100, Math.round(state.healPct)));
    hudHealPct.textContent = `${clamped}%`;
    hudHealBar.style.width = `${clamped}%`;
  }

  function addScore(points) {
    state.score = Math.max(0, state.score + points);
    updateHud();
  }

  function setHeal(pct) {
    state.healPct = Math.max(5, Math.min(100, pct));
    updateHud();
  }

  function triggerGreenFlash() {
    const el = document.createElement("div");
    el.className = "green-flash";
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 800);
  }

  function switchScreen(name) {
    stopChapter1Loops();
    Object.values(screens).forEach((s) => s.classList.remove("active"));
    screens[name].classList.add("active");
    state.screen = name;

    if (name === "title") {
      hud.classList.add("hidden");
    } else {
      hud.classList.remove("hidden");
    }

    const labels = {
      intro: "序幕・山腳下的湖",
      chapter1: "第一章・湖畔淨灘分類",
      chapter2: "第二章・夢境五項行動",
      chapter3: "最終章・與地球對話 ✨"
    };
    if (labels[name]) {
      hudChapter.textContent = labels[name];
    }
    updateHud();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  // ==================== GEMINI API CONNECTION & DIRECT BROWSER MODE ====================
  const DIRECT_KEY_STORAGE = "earth_only_one_gemini_key";

  const DIRECT_EARTH_SYSTEM =
    "你是繪本動畫《被裝進瓶子裡的地球（THERE IS NO PLANET B.）》裡「地球的聲音」。" +
    "語氣溫柔、有詩意、充滿希望，使用繁體中文（台灣用語），不說教。" +
    "背景故事：原本湛藍的山腳湖泊被寶特瓶包圍，你在夢境裡被困在透明塑膠瓶中，小女孩透過五項環保行動（減少塑膠使用、資源回收再利用、選擇永續產品、節約能源、多搭乘大眾運輸）讓瓶身鬆開並長出綠葉。" +
    "請根據玩家的環保承諾或提問以地球第一人稱回覆（約 55-90 字），合理估算持續一年的減塑量與減碳量，頒發 4-8 字的詩意守護稱號，並量身設計 3 個明天就能輕鬆做到的小行動。";

  const DIRECT_EARTH_SCHEMA = {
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
        items: { type: "string" }
      }
    },
    required: [
      "earth_reply",
      "matched_action",
      "plastic_saved_estimate",
      "co2_saved_estimate",
      "guardian_title",
      "certificate_blessing",
      "tomorrow_tips"
    ]
  };

  const DIRECT_CH1_REVIEW_SYSTEM =
    "你是繪本《被裝進瓶子裡的地球（THERE IS NO PLANET B.）》裡溫柔的「地球的聲音」。" +
    "玩家剛完成第一章「湖畔淨灘分類小遊戲」。請根據他的實際分類表現（清理件數、最高連擊、曾分類錯誤的物品）" +
    "用繁體中文（台灣用語）給予溫暖有畫面感的專屬講評（45-70字）、針對曾分錯的物品給一句清楚實用的分類提醒（25-45字）、頒發 4-7 字淨灘稱號，並額外隨機提供一則新鮮有趣的日常減塑或回收環保小知識（30-55字）。";

  const DIRECT_CH1_REVIEW_SCHEMA = {
    type: "object",
    properties: {
      review_comment: { type: "string" },
      tailored_tip: { type: "string" },
      cleanup_badge: { type: "string" },
      eco_fact: { type: "string" }
    },
    required: ["review_comment", "tailored_tip", "cleanup_badge", "eco_fact"]
  };

  const DIRECT_SCENARIO_SYSTEM =
    "你是《地球只有一個（THERE IS NO PLANET B.）》互動環保小遊戲的關卡編劇。" +
    "請以台灣大學生或日常生活為背景，使用繁體中文，設計一題有趣且具教育意義的環保二選一情境題，" +
    "對應五大環保行動之一（減少塑膠使用、資源回收再利用、選擇永續產品、節約能源、多搭乘大眾運輸）。" +
    "choices 陣列必須剛好有 2 個選項：1 個 correct: true，1 個 correct: false。";

  const DIRECT_SCENARIO_SCHEMA = {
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
            fact: { type: "string" }
          },
          required: ["label", "correct", "earthReply", "fact"]
        }
      }
    },
    required: ["actionName", "emoji", "title", "quote", "prompt", "choices"]
  };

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

  async function callDirectGemini(systemInstruction, promptText, jsonSchema, prevInteractionId) {
    const payload = {
      model: state.aiModel,
      system_instruction: systemInstruction,
      input: promptText,
      generation_config: {
        thinking_level: state.aiModel.includes("flash-lite") ? "minimal" : "low",
        temperature: 0.7
      },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: jsonSchema
      }
    };
    if (prevInteractionId) {
      payload.previous_interaction_id = prevInteractionId;
    }

    const resp = await fetch("https://generativelanguage.googleapis.com/v1/interactions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": state.directApiKey
      },
      body: JSON.stringify(payload)
    });

    if (!resp.ok) {
      const errText = await resp.text().catch(() => "");
      throw new Error(`Gemini API HTTP ${resp.status}: ${errText.slice(0, 140)}`);
    }

    const data = await resp.json();
    const rawText = extractInteractionText(data);
    const parsed = JSON.parse(rawText);
    parsed.source = "gemini";
    parsed.interaction_id = data.id || null;
    return parsed;
  }

  async function checkAiConnection() {
    // 1. Check backend first when hosted on http(s) (e.g., Netlify Functions or local server.py)
    if (window.location.protocol !== "file:") {
      try {
        const resp = await fetch("/api/health", { cache: "no-store" });
        if (resp.ok) {
          const info = await resp.json();
          if (info.gemini_ready) {
            state.aiMode = "backend";
            state.aiModel = info.model || "gemini-4-hydrogen";
            const hostLabel = info.hosting === "netlify" ? "Netlify 雲端後端" : "本機 Python 後端";
            setAiStatus(
              true,
              `已自動連線至 ${hostLabel}！模型：${state.aiModel}（Interactions API），支援第一章專屬講評、第二章現場 AI 自訂出題與第三章地球多輪對話，免手動貼金鑰！`
            );
            return;
          }
        }
      } catch {
        // Fall through to direct key check
      }
    }

    // 2. Check browser-saved direct API key (sessionStorage or opted-in localStorage)
    const sessionKey = (sessionStorage.getItem(DIRECT_KEY_STORAGE) || "").trim();
    const localKey = (localStorage.getItem(DIRECT_KEY_STORAGE) || "").trim();
    const savedKey = sessionKey || localKey;
    if (savedKey) {
      state.directApiKey = savedKey;
      state.aiMode = "direct";
      $("direct-api-key-input").value = savedKey;
      $("chk-remember-key").checked = Boolean(localKey);
      $("btn-clear-direct-key").classList.remove("hidden");
      setAiStatus(
        true,
        `已啟用「瀏覽器直連 Gemini AI」模式！使用模型：${state.aiModel}，全三章 AI 講評、現場自訂出題與地球對話皆已開啟。`
      );
      return;
    }

    // 3. Offline fallback mode
    state.aiMode = "offline";
    setAiStatus(
      false,
      "目前為「單機離線模式」（完整三章遊戲與證書皆可正常玩）。貼上 Gemini API Key 或部署至 GitHub＋Netlify 即可啟用全三章即時 Gemini 4 AI！"
    );
  }

  function setAiStatus(online, description) {
    state.aiConnected = online;
    aiBadge.classList.toggle("online", online);
    aiBadge.classList.toggle("offline", !online);
    aiStatusText.textContent = online ? "Gemini 4 AI" : "單機模式";
    $("ai-modal-status-desc").textContent = description;
  }

  // ==================== CHAPTER 1: LAKESIDE CLEANUP ====================
  const lakeWaterZone = $("lake-water-zone");
  const lakePollutionVeil = $("lake-pollution-veil");
  const lakeFxLayer = $("lake-fx-layer");
  const selectedBanner = $("selected-item-banner");
  const selectedNameEl = $("selected-item-name");
  const bins = Array.from(document.querySelectorAll(".recycle-bin"));

  function startChapter1() {
    switchScreen("chapter1");
    $("ch1-result-modal").classList.add("hidden");

    // Reset Chapter 1 state
    state.ch1Running = true;
    state.ch1Timer = 45;
    state.ch1Cleaned = 0;
    state.ch1Combo = 0;
    state.ch1MaxCombo = 0;
    state.ch1Mistakes = 0;
    state.ch1WrongItems = [];
    state.ch1SelectedUid = null;
    clearLakeItems();
    updateCh1UI();

    // Spawn initial batch of items
    for (let i = 0; i < 5; i++) {
      spawnLakeItem(true);
    }

    // Spawn interval
    state.ch1SpawnId = setInterval(() => {
      if (!state.ch1Running) return;
      const trashCount = state.ch1Items.filter((it) => it.data.category !== "nature").length;
      if (state.ch1Items.length < 8 && trashCount < 6) {
        spawnLakeItem(false);
      }
    }, 1500);

    // Countdown interval
    state.ch1TickId = setInterval(() => {
      if (!state.ch1Running) return;
      state.ch1Timer -= 1;
      updateCh1UI();
      if (state.ch1Timer <= 0) {
        finishChapter1();
      }
    }, 1000);

    // Animation loop
    let lastTime = performance.now();
    function animate(now) {
      if (!state.ch1Running) return;
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      updateLakeItemsMotion(dt, now);
      state.ch1RafId = requestAnimationFrame(animate);
    }
    state.ch1RafId = requestAnimationFrame(animate);
  }

  function stopChapter1Loops() {
    state.ch1Running = false;
    if (state.ch1RafId) cancelAnimationFrame(state.ch1RafId);
    if (state.ch1TickId) clearInterval(state.ch1TickId);
    if (state.ch1SpawnId) clearInterval(state.ch1SpawnId);
    state.ch1RafId = null;
    state.ch1TickId = null;
    state.ch1SpawnId = null;
  }

  function clearLakeItems() {
    state.ch1Items.forEach((item) => item.el.remove());
    state.ch1Items = [];
    selectLakeItem(null);
  }

  function spawnLakeItem(initialSpread) {
    const zoneRect = lakeWaterZone.getBoundingClientRect();
    const maxW = Math.max(320, zoneRect.width - 90);
    const maxH = Math.max(120, zoneRect.height - 96);

    // 80% trash, 20% lake nature creature (max 2 nature items at once)
    const natureCount = state.ch1Items.filter((i) => i.data.category === "nature").length;
    const pool =
      natureCount >= 2 || Math.random() < 0.8
        ? DATA.lakeItems.filter((d) => d.category !== "nature")
        : DATA.lakeItems.filter((d) => d.category === "nature");
    const data = pool[Math.floor(Math.random() * pool.length)];

    const uid = state.ch1UidCounter++;
    const fromLeft = Math.random() < 0.5;
    const x = initialSpread
      ? 24 + Math.random() * (maxW - 40)
      : fromLeft
        ? 10
        : maxW - 10;
    const y = 22 + Math.random() * Math.max(30, maxH - 28);
    const speed = (22 + Math.random() * 24) * (fromLeft ? 1 : -1);

    const el = document.createElement("div");
    el.className = `floating-item${data.category === "nature" ? " is-nature" : ""}`;
    el.dataset.uid = String(uid);
    el.innerHTML = `<div class="item-sprite">${data.svg}</div><span class="item-tag">${data.name}</span>`;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    lakeWaterZone.appendChild(el);

    const itemObj = {
      uid,
      data,
      el,
      x,
      y,
      baseY: y,
      vx: speed,
      bobPhase: Math.random() * Math.PI * 2,
      dragging: false
    };
    state.ch1Items.push(itemObj);

    setupLakeItemInteractions(itemObj);
  }

  function setupLakeItemInteractions(itemObj) {
    const el = itemObj.el;
    let startX = 0;
    let startY = 0;
    let origX = 0;
    let origY = 0;
    let moved = false;

    el.addEventListener("pointerdown", (e) => {
      if (!state.ch1Running) return;
      e.preventDefault();
      AUDIO.ensureContext();

      // If it's a peaceful lake creature, remind gently right away!
      if (itemObj.data.category === "nature") {
        AUDIO.playNatureGentle();
        const rect = lakeWaterZone.getBoundingClientRect();
        showLakeFeedback(
          itemObj.x + 40,
          itemObj.y + rect.top - $("lake-arena").getBoundingClientRect().top,
          `🐟 ${itemObj.data.fact}`,
          "info"
        );
        return;
      }

      el.setPointerCapture(e.pointerId);
      itemObj.dragging = true;
      el.classList.add("dragging");
      startX = e.clientX;
      startY = e.clientY;
      origX = itemObj.x;
      origY = itemObj.y;
      moved = false;
      selectLakeItem(itemObj.uid);
    });

    el.addEventListener("pointermove", (e) => {
      if (!itemObj.dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (Math.hypot(dx, dy) > 6) moved = true;

      itemObj.x = origX + dx;
      itemObj.y = origY + dy;
      el.style.left = `${itemObj.x}px`;
      el.style.top = `${itemObj.y}px`;

      // Highlight hovered bin
      const hoveredBin = findBinUnderPoint(e.clientX, e.clientY);
      bins.forEach((b) => b.classList.toggle("drag-over", b === hoveredBin));
    });

    el.addEventListener("pointerup", (e) => {
      if (!itemObj.dragging) return;
      itemObj.dragging = false;
      el.classList.remove("dragging");
      bins.forEach((b) => b.classList.remove("drag-over"));

      const dropBin = findBinUnderPoint(e.clientX, e.clientY);
      if (dropBin) {
        sortLakeItem(itemObj.uid, dropBin.dataset.bin, dropBin);
      } else if (moved) {
        // Snap gently back inside water bounds if dragged outside
        const rect = lakeWaterZone.getBoundingClientRect();
        itemObj.x = Math.max(10, Math.min(rect.width - 90, itemObj.x));
        itemObj.y = Math.max(12, Math.min(rect.height - 92, itemObj.y));
        itemObj.baseY = itemObj.y;
        el.style.left = `${itemObj.x}px`;
        el.style.top = `${itemObj.y}px`;
      }
    });

    el.addEventListener("pointercancel", () => {
      itemObj.dragging = false;
      el.classList.remove("dragging");
      bins.forEach((b) => b.classList.remove("drag-over"));
    });
  }

  function findBinUnderPoint(clientX, clientY) {
    for (const bin of bins) {
      const r = bin.getBoundingClientRect();
      if (clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) {
        return bin;
      }
    }
    return null;
  }

  function selectLakeItem(uid) {
    state.ch1SelectedUid = uid;
    state.ch1Items.forEach((it) => it.el.classList.toggle("selected", it.uid === uid));
    const found = state.ch1Items.find((it) => it.uid === uid);
    const defaultSpan = $("selected-item-default");
    const activeSpan = $("selected-item-active");
    if (found) {
      selectedNameEl.textContent = found.data.name;
      defaultSpan.classList.add("hidden");
      activeSpan.classList.remove("hidden");
      selectedBanner.classList.add("has-selection");
    } else {
      defaultSpan.classList.remove("hidden");
      activeSpan.classList.add("hidden");
      selectedBanner.classList.remove("has-selection");
    }
  }

  function sortLakeItem(uid, binCategory, binEl) {
    const idx = state.ch1Items.findIndex((it) => it.uid === uid);
    if (idx === -1) return;
    const item = state.ch1Items[idx];

    const arenaRect = $("lake-arena").getBoundingClientRect();
    const itemRect = item.el.getBoundingClientRect();
    const fxX = Math.max(120, Math.min(arenaRect.width - 120, itemRect.left - arenaRect.left + 40));
    const fxY = Math.max(50, Math.min(arenaRect.height - 60, itemRect.top - arenaRect.top));

    if (item.data.category === binCategory) {
      state.ch1Cleaned += 1;
      state.ch1Combo += 1;
      state.ch1MaxCombo = Math.max(state.ch1MaxCombo, state.ch1Combo);
      const bonus = 100 + Math.min(state.ch1Combo - 1, 5) * 20;
      addScore(bonus);
      AUDIO.playGood(state.ch1Combo);

      // Update global heal progress (Chapter 1 contributes 10% -> 45%)
      const ch1Progress = Math.min(1, state.ch1Cleaned / state.ch1Target);
      setHeal(10 + ch1Progress * 35);

      if (binEl) {
        binEl.classList.remove("bin-flash-good");
        void binEl.offsetWidth;
        binEl.classList.add("bin-flash-good");
      }

      const tip = state.ch1Cleaned % 3 === 1 ? item.data.fact : `分類正確！+${bonus} 分`;
      showLakeFeedback(fxX, fxY, `✨ ${tip}`, "good");

      item.el.remove();
      state.ch1Items.splice(idx, 1);
      selectLakeItem(null);
      updateCh1UI();

      if (state.ch1Cleaned >= state.ch1Target) {
        setTimeout(() => finishChapter1(), 450);
      } else {
        // Keep lake lively
        const trashLeft = state.ch1Items.filter((i) => i.data.category !== "nature").length;
        if (trashLeft < 3) spawnLakeItem(false);
      }
    } else {
      state.ch1Combo = 0;
      state.ch1Mistakes += 1;
      if (!state.ch1WrongItems.some((w) => w.name === item.data.name)) {
        state.ch1WrongItems.push({
          name: item.data.name,
          category: item.data.category,
          fact: item.data.fact
        });
      }
      AUDIO.playCrinkle();

      if (binEl) {
        binEl.classList.remove("bin-flash-bad");
        void binEl.offsetWidth;
        binEl.classList.add("bin-flash-bad");
      }

      const expectedLabel =
        item.data.category === "plastic"
          ? "塑膠／寶特瓶回收"
          : item.data.category === "paper_metal"
            ? "紙類／金屬回收"
            : "一般垃圾";
      showLakeFeedback(fxX, fxY, `喀啦！${item.data.name}屬於「${expectedLabel}」喔`, "bad");
      updateCh1UI();
    }
  }

  function showLakeFeedback(x, y, text, tone) {
    const el = document.createElement("div");
    el.className = `float-feedback ${tone}`;
    el.textContent = text;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    lakeFxLayer.appendChild(el);
    setTimeout(() => el.remove(), 1200);
  }

  function updateLakeItemsMotion(dt, now) {
    const rect = lakeWaterZone.getBoundingClientRect();
    const maxW = Math.max(240, rect.width - 86);
    for (const item of state.ch1Items) {
      if (item.dragging) continue;
      item.x += item.vx * dt;
      if (item.x < 6) {
        item.x = 6;
        item.vx = Math.abs(item.vx);
      } else if (item.x > maxW) {
        item.x = maxW;
        item.vx = -Math.abs(item.vx);
      }
      const bob = Math.sin(now / 520 + item.bobPhase) * 6;
      item.y = item.baseY + bob;
      item.el.style.left = `${item.x}px`;
      item.el.style.top = `${item.y}px`;
    }
  }

  function updateCh1UI() {
    $("ch1-timer").textContent = `${state.ch1Timer}s`;
    $("ch1-cleaned").textContent = `${state.ch1Cleaned} / ${state.ch1Target}`;
    $("ch1-combo").textContent = `x${state.ch1Combo}`;

    const ratio = Math.min(1, state.ch1Cleaned / state.ch1Target);
    const clarity = Math.round(25 + ratio * 75);
    $("ch1-clarity").textContent = `${clarity}%`;
    const clarityBar = $("ch1-clarity-bar");
    if (clarityBar) clarityBar.style.width = `${clarity}%`;
    // Murky veil clears out as lake gets cleaned
    lakePollutionVeil.style.opacity = String((1 - ratio) * 0.88);
  }

  function finishChapter1() {
    stopChapter1Loops();
    AUDIO.playGreenFlash();
    const ratio = Math.min(1, state.ch1Cleaned / state.ch1Target);
    setHeal(Math.max(state.healPct, 25 + ratio * 25));

    $("ch1-result-title").textContent =
      state.ch1Cleaned >= state.ch1Target
        ? "湖水重新映出了湛藍天空！"
        : "湖畔變得清爽多了！";
    $("ch1-result-summary").textContent =
      `你成功分類回收了 ${state.ch1Cleaned} 件湖畔垃圾，最高連擊 x${state.ch1MaxCombo}，目前守護積分 ${state.score} 分！`;
    $("ch1-result-modal").classList.remove("hidden");

    fetchChapter1AiReview();
  }

  function getBinLabel(category) {
    if (category === "plastic") return "塑膠／寶特瓶回收";
    if (category === "paper_metal") return "紙類／金屬回收";
    return "一般垃圾（應減量）";
  }

  function pickRandomEcoFact() {
    const pool = DATA.randomEcoFacts || [];
    if (pool.length === 0) return "隨手分類與減塑，能讓森林與湖泊重獲呼吸！";
    let idx = Math.floor(Math.random() * pool.length);
    if (pool.length > 1 && idx === state.ch1LastFactIdx) {
      idx = (idx + 1) % pool.length;
    }
    state.ch1LastFactIdx = idx;
    return pool[idx];
  }

  function renderMistakeHighlightBox() {
    const box = $("ch1-mistake-box");
    const head = $("ch1-mistake-head");
    const list = $("ch1-mistake-items");
    list.innerHTML = "";

    if (state.ch1WrongItems.length > 0) {
      box.classList.remove("perfect");
      head.textContent = `🔍 本次分錯物品重點提醒（共 ${state.ch1WrongItems.length} 種）`;
      state.ch1WrongItems.forEach((w) => {
        const row = document.createElement("div");
        row.className = "mistake-item-row";
        row.innerHTML =
          `<span class="mistake-item-name">「${escapeHtml(w.name)}」</span>` +
          `<span>應丟入</span>` +
          `<span class="mistake-item-bin">${escapeHtml(getBinLabel(w.category))}</span>`;
        list.appendChild(row);
      });
    } else {
      box.classList.add("perfect");
      head.textContent = "🌟 本次分類零失誤！表現太優秀了";
    }
  }

  async function fetchChapter1AiReview() {
    const sourceEl = $("ch1-ai-source");
    const commentEl = $("ch1-ai-comment");
    const tipEl = $("ch1-ai-tip");
    const badgeEl = $("ch1-badge");
    const factEl = $("ch1-random-fact");

    renderMistakeHighlightBox();
    factEl.textContent = pickRandomEcoFact();

    sourceEl.textContent = state.aiConnected ? "✨ Gemini 分析中…" : "🌿 湖畔回饋";
    commentEl.textContent = "地球正在細看你剛剛清理的湖畔成果……";
    tipEl.textContent =
      state.ch1WrongItems.length > 0
        ? `💡 ${state.ch1WrongItems[0].fact}`
        : "你把每一件漂流物都送進了正確的家，湖畔小魚也在陽光下安心游動了！";

    const wrongNames = state.ch1WrongItems.map((w) => `${w.name}（正確為${getBinLabel(w.category)}）`);
    let data = null;
    if (state.aiConnected) {
      try {
        if (state.aiMode === "direct" && state.directApiKey) {
          const wrongText =
            wrongNames.length > 0 ? `曾分類錯誤的物品：${wrongNames.join("、")}。` : "全程分類零失誤！";
          const prompt =
            `玩家剛完成湖畔淨灘：共清理 ${state.ch1Cleaned} 件垃圾、最高連擊 x${state.ch1MaxCombo}、失誤 ${state.ch1Mistakes} 次。${wrongText}`;
          data = await callDirectGemini(DIRECT_CH1_REVIEW_SYSTEM, prompt, DIRECT_CH1_REVIEW_SCHEMA, null);
        } else {
          const resp = await fetch("/api/ch1-review", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              cleaned: state.ch1Cleaned,
              max_combo: state.ch1MaxCombo,
              mistakes: state.ch1Mistakes,
              wrong_items: wrongNames
            })
          });
          if (resp.ok) data = await resp.json();
        }
      } catch (err) {
        console.warn("Chapter 1 AI review fallback:", err);
      }
    }

    if (!data || !data.review_comment) {
      const hasWrong = state.ch1WrongItems.length > 0;
      data = {
        cleanup_badge: state.ch1Mistakes === 0 && state.ch1Cleaned >= 8 ? "零失誤淨湖達人" : "勤勞湖畔守護者",
        review_comment: hasWrong
          ? `「謝謝你清走了 ${state.ch1Cleaned} 件垃圾，湖面清爽了許多！剛才在『${state.ch1WrongItems[0].name}』猶豫了一下沒關係，多記一次以後就不會丟錯囉。」`
          : `「太棒了！你一口氣清走了 ${state.ch1Cleaned} 件垃圾還創下 x${state.ch1MaxCombo} 連擊，連湖裡的小魚都在陽光下開心游動了！」`,
        tailored_tip: hasWrong
          ? `💡 貼心小秘訣：${state.ch1WrongItems[0].fact}`
          : "💡 進階小秘訣：回收寶特瓶前先「倒空、簡單沖洗、壓扁」，能省下大量清運空間與碳排！",
        source: "offline"
      };
    }

    badgeEl.textContent = `第一章完成・🏅 ${data.cleanup_badge || "湖畔守護者"}`;
    sourceEl.textContent = data.source === "gemini" ? "✨ Gemini 4 專屬講評" : "🌿 單機回饋";
    commentEl.textContent = data.review_comment;
    tipEl.textContent = data.tailored_tip || tipEl.textContent;
    if (data.eco_fact) {
      factEl.textContent = data.eco_fact;
    }
  }

  // ==================== CHAPTER 2: DREAMSCAPE 5 ECO-ACTIONS ====================
  function startChapter2() {
    switchScreen("chapter2");
    state.ch2Index = 0;
    state.ch2BonusMode = false;
    $("ch2-complete-bar").classList.add("hidden");
    updateBottleVisuals();
    renderDreamScenario(DATA.dreamScenarios[state.ch2Index], false);
  }

  function updateBottleVisuals() {
    const doneCount = state.ch2Completed.size;
    // Fade crinkles from 0.92 down to 0
    const crinkleOpacity = Math.max(0, 0.92 - doneCount * 0.19);
    $("bottle-crinkles").setAttribute("opacity", crinkleOpacity.toFixed(2));

    // Grow outer green glow
    const glowAlpha = (0.08 + doneCount * 0.09).toFixed(2);
    $("bottle-glow").setAttribute("fill", `rgba(148, 224, 130, ${glowAlpha})`);

    // Reveal vines 1..5
    for (let i = 1; i <= 5; i++) {
      const vine = $(`vine-${i}`);
      if (vine) vine.classList.toggle("bloomed", doneCount >= i);
    }

    // Update vertical 5-step checklist
    document.querySelectorAll("#ch2-checklist .check-step").forEach((step) => {
      const idx = Number(step.dataset.actionIdx);
      const isDone = state.ch2Completed.has(idx);
      const isActive = !state.ch2BonusMode && idx === state.ch2Index && !isDone;
      step.classList.toggle("done", isDone);
      step.classList.toggle("active", isActive);
      const numEl = step.querySelector(".step-num");
      if (numEl) numEl.textContent = isDone ? "✓" : String(idx + 1);
    });

    // Update Earth whisper text
    const whispers = [
      "「救救我……我快喘不過氣了。你能從日常小選擇開始幫我嗎？」",
      "「感覺到微弱的心跳變穩了……瓶身鬆開了一點點！」",
      "「謝謝你！山川與湖泊正在慢慢找回呼吸的空間……」",
      "「一片嫩葉探出頭來了！你聽見風吹過樹梢的聲音了嗎？」",
      "「再一步，我就能重回陽光下、回到湛藍的天空裡了！」",
      "「沙沙、沙沙……瓶身的皺褶全部鬆開了！謝謝你珍惜我。」"
    ];
    $("earth-whisper").textContent = whispers[Math.min(doneCount, 5)];
  }

  function renderDreamScenario(scenario, isAiGenerated) {
    state.ch2CurrentScenario = scenario;
    $("ch2-feedback").classList.add("hidden");
    $("ch2-complete-bar").classList.add("hidden");
    $("ch2-ai-tag").classList.toggle("hidden", !isAiGenerated);

    if (state.ch2BonusMode) {
      $("ch2-step-badge").textContent = `加碼挑戰・${scenario.actionName}`;
    } else {
      $("ch2-step-badge").textContent = `行動 ${state.ch2Index + 1} / 5・${scenario.actionName}`;
    }

    $("ch2-emoji").textContent = scenario.emoji || "🌱";
    $("ch2-title").textContent = scenario.title;
    $("ch2-quote").textContent = scenario.quote;
    $("ch2-prompt").textContent = scenario.prompt;

    const listEl = $("ch2-choices");
    listEl.innerHTML = "";
    const letters = ["A", "B", "C"];

    scenario.choices.forEach((choice, idx) => {
      const btn = document.createElement("button");
      btn.className = "choice-btn";
      btn.innerHTML = `<span class="choice-letter">${letters[idx] || idx + 1}</span><span>${choice.label}</span>`;
      btn.addEventListener("click", () => handleDreamChoice(choice, btn, scenario));
      listEl.appendChild(btn);
    });

    updateBottleVisuals();
  }

  function handleDreamChoice(choice, clickedBtn, scenario) {
    const allBtns = Array.from(document.querySelectorAll("#ch2-choices .choice-btn"));
    const fbBox = $("ch2-feedback");
    const fbTitle = $("ch2-feedback-title");
    const fbBody = $("ch2-feedback-body");
    const fbFact = $("ch2-feedback-fact");
    const nextBtn = $("btn-ch2-next");

    if (choice.correct) {
      allBtns.forEach((b) => (b.disabled = true));
      clickedBtn.classList.add("is-correct");
      fbBox.classList.remove("wrong-tone", "hidden");

      AUDIO.playGreenFlash();
      triggerGreenFlash();
      addScore(150);

      if (!state.ch2BonusMode) {
        state.ch2Completed.add(scenario.actionIndex);
      }
      setHeal(Math.max(state.healPct, 45 + state.ch2Completed.size * 9));
      updateBottleVisuals();

      fbTitle.textContent = "🌿 窗外閃過一道綠光！瓶身的皺褶鬆開了";
      fbBody.textContent = choice.earthReply;
      fbFact.textContent = `💡 環保冷知識：${choice.fact}`;

      if (!state.ch2BonusMode && state.ch2Index >= DATA.dreamScenarios.length - 1) {
        nextBtn.textContent = "查看瓶中地球變化 ✨";
      } else if (state.ch2BonusMode) {
        nextBtn.textContent = "完成加碼挑戰 ✨";
      } else {
        nextBtn.textContent = "繼續下一個日常行動 →";
      }
    } else {
      clickedBtn.classList.add("is-wrong");
      clickedBtn.disabled = true;
      AUDIO.playCrinkle();
      fbBox.classList.add("wrong-tone");
      fbBox.classList.remove("hidden");

      fbTitle.textContent = "💦 喀啦……瓶子又收緊了一點";
      fbBody.textContent = choice.earthReply;
      fbFact.textContent = `📌 提醒：${choice.fact}（請改選另一個守護地球的行動！）`;
      nextBtn.classList.add("hidden");
      return;
    }

    nextBtn.classList.remove("hidden");
  }

  function advanceChapter2() {
    AUDIO.playClick();
    if (state.ch2BonusMode) {
      state.ch2BonusMode = false;
      if (state.ch2Completed.size >= DATA.dreamScenarios.length) {
        showChapter2CompleteBar();
      } else {
        // Return cleanly to the current main story action
        renderDreamScenario(DATA.dreamScenarios[state.ch2Index], false);
      }
      return;
    }
    if (state.ch2Index < DATA.dreamScenarios.length - 1) {
      state.ch2Index += 1;
      renderDreamScenario(DATA.dreamScenarios[state.ch2Index], false);
    } else {
      showChapter2CompleteBar();
    }
  }

  function showChapter2CompleteBar() {
    $("ch2-feedback").classList.add("hidden");
    $("ch2-choices").innerHTML = "";
    $("ch2-complete-bar").classList.remove("hidden");
    setHeal(Math.max(state.healPct, 90));
    updateBottleVisuals();
  }

  async function requestAiBonusScenario(customTopic = "") {
    const genBtn = $("btn-gen-custom-topic");
    const bonusBtn = $("btn-ai-bonus-scenario");
    const origGenText = genBtn.textContent;
    genBtn.disabled = true;
    bonusBtn.disabled = true;
    genBtn.textContent = "✨ 出題中…";

    state.ch2BonusMode = true;
    let scenario = null;
    let fromAi = false;
    const topicText = String(customTopic || "").trim();

    if (state.aiConnected) {
      try {
        let data = null;
        if (state.aiMode === "direct" && state.directApiKey) {
          const prevTitles = DATA.dreamScenarios.map((s) => s.title).join("、");
          const topicPart = topicText
            ? `請務必圍繞指定主題『${topicText}』出一題環保二選一情境題。`
            : "請自由發想一題貼近台灣大學生日常的全新環保二選一情境題。";
          data = await callDirectGemini(
            DIRECT_SCENARIO_SYSTEM,
            `${topicPart} 請避開已出現過的場景：${prevTitles}。`,
            DIRECT_SCENARIO_SCHEMA,
            null
          );
        } else {
          const resp = await fetch("/api/generate-scenario", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              topic: topicText,
              previous_titles: DATA.dreamScenarios.map((s) => s.title)
            })
          });
          if (resp.ok) data = await resp.json();
        }
        if (data && data.title && Array.isArray(data.choices) && data.choices.length >= 2) {
          scenario = data;
          fromAi = Boolean(data.source === "gemini");
        }
      } catch (err) {
        console.warn("Gemini bonus scenario fallback:", err);
      }
    }

    if (!scenario) {
      scenario = DATA.offlineBonusScenarios[state.ch2BonusIndex % DATA.offlineBonusScenarios.length];
      state.ch2BonusIndex += 1;
    }

    genBtn.disabled = false;
    bonusBtn.disabled = false;
    genBtn.textContent = origGenText;
    $("ch2-ai-studio").classList.add("hidden");
    $("ai-topic-input").value = "";
    renderDreamScenario(scenario, fromAi);
  }

  // ==================== CHAPTER 3: TALK TO EARTH (GEMINI API) & CERTIFICATE ====================
  function startChapter3() {
    switchScreen("chapter3");
    setHeal(Math.max(state.healPct, 95));
    renderCertificate();
  }

  function appendChatMessage(sender, text, isUser, badgeText) {
    const log = $("earth-chat-log");
    const msg = document.createElement("div");
    msg.className = `chat-msg ${isUser ? "user-msg" : "earth-msg"}`;
    const senderLabel = badgeText ? `${sender} · ${badgeText}` : sender;
    msg.innerHTML = `
      <div class="msg-avatar">${isUser ? "🧒" : "🌍"}</div>
      <div class="msg-bubble">
        <div class="msg-sender">${escapeHtml(senderLabel)}</div>
        <p>${escapeHtml(text)}</p>
      </div>
    `;
    log.appendChild(msg);
    log.scrollTop = log.scrollHeight;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  async function sendToEarth(userText) {
    const trimmed = userText.trim();
    if (!trimmed) return;

    const sendBtn = $("btn-send-earth");
    const inputEl = $("earth-input");
    sendBtn.disabled = true;
    inputEl.disabled = true;

    appendChatMessage("你", trimmed, true);
    state.pledgeText = trimmed;
    inputEl.value = "";

    let result = null;
    let sourceLabel = "單機劇本";

    if (state.aiConnected) {
      try {
        let data = null;
        if (state.aiMode === "direct" && state.directApiKey) {
          const prompt =
            `玩家在《被裝進瓶子裡的地球》小遊戲中目前獲得 ${state.score} 分，` +
            `他把手貼上瓶身對你說：「${trimmed}」\n請以地球的聲音溫柔回應他，並完成結構化環保影響評估。`;
          data = await callDirectGemini(
            DIRECT_EARTH_SYSTEM,
            prompt,
            DIRECT_EARTH_SCHEMA,
            state.previousInteractionId
          );
        } else {
          const resp = await fetch("/api/earth-dialogue", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              message: trimmed,
              score: state.score,
              previous_interaction_id: state.previousInteractionId
            })
          });
          if (resp.ok) data = await resp.json();
        }
        if (data && data.earth_reply) {
          result = data;
          if (data.interaction_id) {
            state.previousInteractionId = data.interaction_id;
          }
            sourceLabel = data.source === "gemini" ? "✨ Gemini AI" : "單機備用劇本";
          }
        }
      } catch (err) {
        console.warn("Gemini earth dialogue fallback:", err);
      }
    }

    if (!result) {
      await new Promise((r) => setTimeout(r, 320));
      result = buildOfflineEarthReply(trimmed);
      sourceLabel = state.aiConnected ? "單機備用（AI 暫時忙碌）" : "單機劇本";
    }

    AUDIO.playGreenFlash();
    triggerGreenFlash();
    setHeal(100);
    addScore(100);

    appendChatMessage("地球的聲音", result.earth_reply, false, sourceLabel);

    // Update impact summary & certificate state
    state.earthBlessing = result.certificate_blessing || result.earth_reply;
    state.guardianTitle = result.guardian_title || "湛藍湖畔守護者";
    state.matchedAction = result.matched_action || "五項環保行動";
    state.plasticSaved = result.plastic_saved_estimate || "約 120 個";
    state.co2Saved = result.co2_saved_estimate || "約 18 kg CO₂";

    $("impact-action").textContent = state.matchedAction;
    $("impact-plastic").textContent = state.plasticSaved;
    $("impact-co2").textContent = state.co2Saved;
    $("impact-title").textContent = state.guardianTitle;
    $("impact-summary").classList.remove("hidden");

    renderTomorrowPlan(result.tomorrow_tips);
    renderCertificate();

    sendBtn.disabled = false;
    inputEl.disabled = false;
    inputEl.focus();
  }

  function renderTomorrowPlan(tips) {
    const box = $("tomorrow-plan-box");
    const list = $("tomorrow-plan-list");
    const items = Array.isArray(tips) && tips.length > 0
      ? tips.slice(0, 3)
      : [
          "今晚就把環保杯與摺疊袋放進明天要背的書包裡",
          "離開房間或教室前花 2 秒確認電燈與電源已關",
          "這週挑一天搭公車或步行取代短程騎車開車"
        ];
    list.innerHTML = "";
    items.forEach((tipText) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tomorrow-task-btn";
      btn.innerHTML = `<span class="task-check-box"></span><span>${escapeHtml(tipText)}</span>`;
      btn.addEventListener("click", () => {
        const nowChecked = !btn.classList.contains("checked");
        btn.classList.toggle("checked", nowChecked);
        btn.querySelector(".task-check-box").textContent = nowChecked ? "✓" : "";
        if (nowChecked) {
          AUDIO.playGood(2);
          addScore(20);
          renderCertificate();
        } else {
          AUDIO.playClick();
        }
      });
      list.appendChild(btn);
    });
    box.classList.remove("hidden");
  }

  function buildOfflineEarthReply(text) {
    const t = text.toLowerCase();
    if (t.includes("杯") || t.includes("水壺") || t.includes("袋") || t.includes("吸管") || t.includes("塑")) {
      return {
        earth_reply:
          "「聽見你的承諾，湖水好像又更湛藍了一些。從自備環保杯、水壺和購物袋開始，你就已經幫我卸下最沉重的透明枷鎖了！別給自己太大壓力，每成功一次，都是給未來最好的禮物。」",
        matched_action: "減少塑膠使用",
        plastic_saved_estimate: "約 180 個塑膠杯／袋",
        co2_saved_estimate: "約 16 kg CO₂",
        guardian_title: "清澈湖畔減塑行者",
        certificate_blessing: "每一次少用一次性塑膠，都是讓山林與湖泊自由呼吸的力量。",
        tomorrow_tips: [
          "今晚把環保杯和摺疊袋放進明天出門的包包",
          "買手搖飲時主動跟店員說「我有帶環保杯，不用吸管和袋子」",
          "多揪一位同組朋友一起享環保杯折 5 元優惠"
        ]
      };
    }
    if (t.includes("公車") || t.includes("捷運") || t.includes("單車") || t.includes("走") || t.includes("交通")) {
      return {
        earth_reply:
          "「微風吹過公車窗外，沙沙、沙沙……選擇大眾運輸或步行，讓山谷的天空不再蒙上灰霧。謝謝你願意用更輕盈的步伐，和我一起走向明天！」",
        matched_action: "多搭乘大眾運輸",
        plastic_saved_estimate: "間接減廢",
        co2_saved_estimate: "約 140 kg CO₂",
        guardian_title: "綠風低碳旅人",
        certificate_blessing: "你的輕盈步伐，讓雪山與藍天得以常駐。"
      };
    }
    if (t.includes("關燈") || t.includes("電") || t.includes("冷氣") || t.includes("節能")) {
      return {
        earth_reply:
          "「咔噠一聲關上不需要的燈，其實是在替冰川與雪山留住清涼。這麼細心的小舉動，我都溫柔地記在心裡了！」",
        matched_action: "節約能源",
        plastic_saved_estimate: "省電減碳守護",
        co2_saved_estimate: "約 85 kg CO₂",
        guardian_title: "星夜節能微光者",
        certificate_blessing: "隨手關上的微光，點亮了地球永續的未來。"
      };
    }
    if (t.includes("回收") || t.includes("分類") || t.includes("淨灘") || t.includes("撿")) {
      return {
        earth_reply:
          "「你還記得故事裡，小女孩和朋友在湖邊撿起空瓶的畫面嗎？做好清洗與分類，就能讓被遺忘的寶特瓶重新回到循環裡，不再漂進河流與森林！」",
        matched_action: "資源回收再利用",
        plastic_saved_estimate: "約 220 個寶特瓶再生",
        co2_saved_estimate: "約 24 kg CO₂",
        guardian_title: "森林與湖泊淨土使者",
        certificate_blessing: "因為你的雙手，湖畔重新響起了沙沙的風聲。"
      };
    }
    if (t.includes("怎麼") || t.includes("如何") || t.includes("外食") || t.includes("?")) {
      return {
        earth_reply:
          "「傻孩子，不用一天就做到一百分呀！你可以先從最容易的一件開始——例如在書包裡放進一個摺疊購物袋，或固定帶自己的水壺。只要開始了，每一個小小的行動都會長成嫩芽！」",
        matched_action: "選擇永續與日常減塑",
        plastic_saved_estimate: "約 100+ 件免洗包材",
        co2_saved_estimate: "約 20 kg CO₂",
        guardian_title: "溫柔覺醒守護星",
        certificate_blessing: "不用完美，只要開始，地球就會記得你的每一份溫柔。"
      };
    }
    return {
      earth_reply:
        "「謝謝你把手貼上瓶身、傾聽我的心跳。地球只有一個，沒有備用的選擇——但只要有像你這樣願意珍惜我的人在，山川、森林與湛藍的湖泊就永遠不會只剩下一瓶回憶。」",
      matched_action: "五項環保行動實踐",
      plastic_saved_estimate: "約 150 個塑膠製品",
      co2_saved_estimate: "約 35 kg CO₂",
      guardian_title: "唯一地球守護者",
      certificate_blessing: "地球只有一個，謝謝你成為守住這片蔚藍的力量。"
    };
  }

  // ==================== CERTIFICATE CANVAS RENDERER (1200x675 STORYBOOK DIPLOMA) ====================
  function preloadCertificateBg() {
    const img = new Image();
    img.onload = () => {
      state.certBgImage = img;
      state.certBgLoaded = true;
      if (state.screen === "chapter3") renderCertificate();
    };
    // Prefer embedded base64 data URI so canvas export NEVER taints even under file://!
    img.src = window.CERT_BG_DATA_URL || "assets/liberated_earth.jpg";
  }

  function drawCornerOrnament(ctx, x, y, sx, sy) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sx, sy);
    ctx.strokeStyle = "#b8964c";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 38);
    ctx.lineTo(0, 0);
    ctx.lineTo(38, 0);
    ctx.stroke();

    // Delicate twin botanical leaves
    ctx.fillStyle = "#7a9a4e";
    ctx.beginPath();
    ctx.ellipse(16, 12, 10, 4.5, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#a2be70";
    ctx.beginPath();
    ctx.ellipse(11, 21, 8.5, 4, 0.85, 0, Math.PI * 2);
    ctx.fill();

    // Small gold berry dot
    ctx.fillStyle = "#c9a44f";
    ctx.beginPath();
    ctx.arc(6, 6, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawGuardianSeal(ctx, cx, cy) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.14);

    // Soft drop shadow
    ctx.shadowColor = "rgba(36, 75, 54, 0.28)";
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;

    // Outer scalloped/gold wax ring
    const grad = ctx.createRadialGradient(-10, -12, 6, 0, 0, 56);
    grad.addColorStop(0, "#e5cb7d");
    grad.addColorStop(0.65, "#c59e48");
    grad.addColorStop(1, "#947228");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 54, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowColor = "transparent";

    // Inner forest emerald seal core
    ctx.fillStyle = "#254e38";
    ctx.beginPath();
    ctx.arc(0, 0, 45, 0, Math.PI * 2);
    ctx.fill();

    // Dashed gold inner ring
    ctx.strokeStyle = "#ebd58c";
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(0, 0, 39, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Sprout & text inside seal
    ctx.fillStyle = "#dff6b4";
    ctx.beginPath();
    ctx.ellipse(-6, -12, 7, 3.5, -0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(6, -12, 7, 3.5, 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#dff6b4";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(0, 1);
    ctx.stroke();

    ctx.fillStyle = "#f9ecc0";
    ctx.textAlign = "center";
    ctx.font = '800 12px "Noto Sans TC", sans-serif';
    ctx.fillText("地球守護認證", 0, 17);
    ctx.font = '700 9.5px "Noto Sans TC", sans-serif';
    ctx.fillStyle = "#cde8b5";
    ctx.fillText("NO PLANET B", 0, 30);

    ctx.restore();
  }

  function drawCertificateContent(ctx, w, h, useImageBg) {
    // 1. Rich watercolor alpine lake artwork background
    if (useImageBg && state.certBgLoaded && state.certBgImage) {
      ctx.drawImage(state.certBgImage, 0, 0, w, h);
      const vig = ctx.createRadialGradient(w / 2, h / 2, w * 0.25, w / 2, h / 2, w * 0.72);
      vig.addColorStop(0, "rgba(255, 250, 232, 0.08)");
      vig.addColorStop(1, "rgba(18, 42, 36, 0.34)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
    } else {
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#7ec4e8");
      sky.addColorStop(0.5, "#f7e3b5");
      sky.addColorStop(1, "#2c7da0");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);
    }

    // 2. Translucent Ivory Parchment Frame (lets the sunrise mountains & flowers glow around edges!)
    const padX = 64;
    const padY = 44;
    const cardW = w - padX * 2;
    const cardH = h - padY * 2;

    ctx.save();
    ctx.shadowColor = "rgba(14, 34, 28, 0.32)";
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 10;
    roundRect(ctx, padX, padY, cardW, cardH, 26);
    const parchGrad = ctx.createLinearGradient(padX, padY, padX, padY + cardH);
    parchGrad.addColorStop(0, "rgba(253, 251, 244, 0.90)");
    parchGrad.addColorStop(0.55, "rgba(251, 248, 238, 0.87)");
    parchGrad.addColorStop(1, "rgba(246, 243, 228, 0.91)");
    ctx.fillStyle = parchGrad;
    ctx.fill();
    ctx.restore();

    // Double luxury border (outer sage-olive + inner champagne gold)
    roundRect(ctx, padX, padY, cardW, cardH, 26);
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "#7a8f48";
    ctx.stroke();

    roundRect(ctx, padX + 12, padY + 12, cardW - 24, cardH - 24, 18);
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = "rgba(184, 150, 76, 0.72)";
    ctx.stroke();

    // Ornate corner botanical brackets
    drawCornerOrnament(ctx, padX + 24, padY + 24, 1, 1);
    drawCornerOrnament(ctx, padX + cardW - 24, padY + 24, -1, 1);
    drawCornerOrnament(ctx, padX + 24, padY + cardH - 24, 1, -1);
    drawCornerOrnament(ctx, padX + cardW - 24, padY + cardH - 24, -1, -1);

    // 3. Top Crest & Subtitle
    ctx.textAlign = "center";
    ctx.fillStyle = "#6b7834";
    ctx.font = '700 17px "Noto Sans TC", sans-serif';
    ctx.fillText("THERE IS NO PLANET B.   ✦   SDG 12 責任消費與生產", w / 2, padY + 56);

    // Gold decorative hairlines flanking title
    ctx.fillStyle = "#1f4733";
    ctx.font = '900 44px "Noto Serif TC", Georgia, serif';
    ctx.fillText("《地球只有一個》守護者證書", w / 2, padY + 114);

    // Ornamental divider beneath title
    ctx.strokeStyle = "rgba(184, 150, 76, 0.75)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 220, padY + 132);
    ctx.lineTo(w / 2 - 22, padY + 132);
    ctx.moveTo(w / 2 + 22, padY + 132);
    ctx.lineTo(w / 2 + 220, padY + 132);
    ctx.stroke();
    ctx.fillStyle = "#7b9c4e";
    ctx.font = '700 16px "Noto Sans TC", sans-serif';
    ctx.fillText("🌿", w / 2, padY + 138);

    // 4. Recipient Name & Guardian Ribbon
    const playerName = ($("player-name-input").value || "湖畔守護者").trim();
    ctx.fillStyle = "#6c7656";
    ctx.font = '600 16px "Noto Sans TC", sans-serif';
    ctx.fillText("茲 頒 予", w / 2, padY + 168);

    ctx.fillStyle = "#27331a";
    ctx.font = '900 38px "Noto Serif TC", Georgia, serif';
    ctx.fillText(playerName, w / 2, padY + 214);

    // Gold underline under recipient name
    const nameW = Math.max(180, Math.min(460, ctx.measureText(playerName).width + 48));
    ctx.strokeStyle = "#c9a44f";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(w / 2 - nameW / 2, padY + 225);
    ctx.lineTo(w / 2 + nameW / 2, padY + 225);
    ctx.stroke();

    // Forest-emerald & gold ribbon pill
    const ribbonText = `🏅 ${state.guardianTitle}   ｜   守護積分 ${state.score} 分`;
    ctx.font = '700 19px "Noto Sans TC", sans-serif';
    const rw = Math.min(cardW - 180, ctx.measureText(ribbonText).width + 54);
    roundRect(ctx, (w - rw) / 2, padY + 240, rw, 42, 21);
    const ribGrad = ctx.createLinearGradient((w - rw) / 2, 0, (w + rw) / 2, 0);
    ribGrad.addColorStop(0, "#2b593f");
    ribGrad.addColorStop(1, "#496d35");
    ctx.fillStyle = ribGrad;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#d9be72";
    ctx.stroke();
    ctx.fillStyle = "#fbf9ee";
    ctx.fillText(ribbonText, w / 2, padY + 267);

    // 5. Three Mini Impact Stat Cards
    const stats = [
      { label: "實踐環保行動", val: state.matchedAction, icon: "🏷️" },
      { label: "年減塑預估", val: state.plasticSaved, icon: "🧴" },
      { label: "年減碳預估", val: state.co2Saved, icon: "🌱" }
    ];
    const statGap = 18;
    const statTotalW = cardW - 140;
    const statW = (statTotalW - statGap * 2) / 3;
    const statX0 = padX + 70;
    const statY = padY + 298;

    stats.forEach((s, idx) => {
      const sx = statX0 + idx * (statW + statGap);
      roundRect(ctx, sx, statY, statW, 64, 14);
      ctx.fillStyle = "rgba(235, 243, 218, 0.85)";
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = "rgba(130, 156, 82, 0.45)";
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.fillStyle = "#5c6b39";
      ctx.font = '700 14px "Noto Sans TC", sans-serif';
      ctx.fillText(`${s.icon} ${s.label}`, sx + statW / 2, statY + 24);

      ctx.fillStyle = "#1f4733";
      ctx.font = '800 18px "Noto Sans TC", sans-serif';
      const fittedVal = s.val.length > 13 ? s.val.slice(0, 12) + "…" : s.val;
      ctx.fillText(fittedVal, sx + statW / 2, statY + 50);
    });

    // 6. Warm Parchment Pledge & Earth Blessing Scroll
    const boxX = padX + 70;
    const boxY = padY + 376;
    const boxW = cardW - 140;
    const boxH = 114;

    roundRect(ctx, boxX, boxY, boxW, boxH, 16);
    ctx.fillStyle = "rgba(255, 255, 255, 0.86)";
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = "rgba(184, 150, 76, 0.42)";
    ctx.stroke();

    // Left emerald accent bar inside scroll
    roundRect(ctx, boxX + 12, boxY + 14, 5, boxH - 28, 3);
    ctx.fillStyle = "#6ca052";
    ctx.fill();

    ctx.textAlign = "left";
    ctx.fillStyle = "#5a682d";
    ctx.font = '700 16px "Noto Sans TC", sans-serif';
    ctx.fillText("🌱 我的今日環保承諾", boxX + 30, boxY + 32);

    ctx.fillStyle = "#26311b";
    ctx.font = '600 19px "Noto Sans TC", sans-serif';
    wrapCanvasText(ctx, `「${state.pledgeText}」`, boxX + 30, boxY + 60, boxW - 150, 25, 1);

    ctx.fillStyle = "#266c8c";
    ctx.font = '600 16px "Noto Serif TC", Georgia, serif';
    wrapCanvasText(ctx, `🌍 地球的祝福：${state.earthBlessing}`, boxX + 30, boxY + 94, boxW - 150, 22, 1);

    // 7. Footer Signature & Embossed Circular Seal Stamp
    const today = new Date();
    const dateStr = `${today.getFullYear()} 年 ${today.getMonth() + 1} 月 ${today.getDate()} 日`;

    ctx.textAlign = "left";
    ctx.fillStyle = "#48562b";
    ctx.font = '700 17px "Noto Serif TC", Georgia, serif';
    ctx.fillText("「別讓地球的美麗，只剩下一瓶回憶。」", boxX + 4, padY + cardH - 54);

    ctx.fillStyle = "#6b775a";
    ctx.font = '500 14px "Noto Sans TC", sans-serif';
    ctx.fillText(
      `簽發日期：${dateStr}   ｜   《被裝進瓶子裡的地球》小組：吳又希・劉祐慈・曾暐婷・杜旻秝・粘彩資`,
      boxX + 4,
      padY + cardH - 28
    );

    // Official circular wax/gold seal stamp in bottom right!
    drawGuardianSeal(ctx, padX + cardW - 104, padY + cardH - 86);
  }

  function renderCertificate() {
    const canvas = $("cert-canvas");
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawCertificateContent(ctx, canvas.width, canvas.height, true);
  }

  function downloadCertificate() {
    const canvas = $("cert-canvas");
    let dataUrl = null;
    try {
      dataUrl = canvas.toDataURL("image/png");
    } catch {
      // Canvas tainted under file:// origin -> render pure-vector clean copy for guaranteed download
      const off = document.createElement("canvas");
      off.width = canvas.width;
      off.height = canvas.height;
      drawCertificateContent(off.getContext("2d"), off.width, off.height, false);
      dataUrl = off.toDataURL("image/png");
    }
    const link = document.createElement("a");
    const safeName = ($("player-name-input").value || "地球守護者").trim();
    link.download = `地球只有一個_守護證書_${safeName}.png`;
    link.href = dataUrl;
    link.click();
    AUDIO.playGood(3);
  }

  function roundRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + width, y, x + width, y + height, radius);
    ctx.arcTo(x + width, y + height, x, y + height, radius);
    ctx.arcTo(x, y + height, x, y, radius);
    ctx.arcTo(x, y, x + width, y, radius);
    ctx.closePath();
  }

  function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    let line = "";
    let lineCount = 0;
    for (let i = 0; i < text.length; i++) {
      const testLine = line + text[i];
      if (ctx.measureText(testLine).width > maxWidth && line.length > 0) {
        lineCount += 1;
        if (lineCount >= maxLines) {
          ctx.fillText(line.slice(0, -1) + "…", x, y);
          return;
        }
        ctx.fillText(line, x, y);
        line = text[i];
        y += lineHeight;
      } else {
        line = testLine;
      }
    }
    ctx.fillText(line, x, y);
  }

  // ==================== WIRE UP EVENTS ====================
  function bindEvents() {
    // Title screen buttons
    $("btn-start-journey").addEventListener("click", () => {
      AUDIO.playGreenFlash();
      state.score = 0;
      state.healPct = 10;
      state.ch2Completed.clear();
      switchScreen("intro");
    });

    $("btn-open-about").addEventListener("click", () => {
      AUDIO.playClick();
      $("modal-about").classList.remove("hidden");
    });

    document.querySelectorAll(".pill-btn[data-jump]").forEach((btn) => {
      btn.addEventListener("click", () => {
        AUDIO.playClick();
        const target = btn.dataset.jump;
        if (target === "chapter1") startChapter1();
        else if (target === "chapter2") startChapter2();
        else if (target === "chapter3") startChapter3();
      });
    });

    // Intro -> Chapter 1
    $("btn-intro-next").addEventListener("click", () => {
      AUDIO.playClick();
      startChapter1();
    });

    // HUD buttons
    $("btn-home").addEventListener("click", () => {
      AUDIO.playClick();
      switchScreen("title");
    });

    $("btn-sound").addEventListener("click", () => {
      const muted = AUDIO.toggleMute();
      $("sound-icon").textContent = muted ? "🔇" : "🔊";
    });

    aiBadge.addEventListener("click", () => {
      AUDIO.playClick();
      $("modal-ai-info").classList.remove("hidden");
    });

    $("btn-recheck-ai").addEventListener("click", () => {
      AUDIO.playClick();
      checkAiConnection();
    });

    $("btn-save-direct-key").addEventListener("click", () => {
      AUDIO.playGreenFlash();
      const key = ($("direct-api-key-input").value || "").trim();
      if (!key) return;
      const remember = $("chk-remember-key").checked;
      sessionStorage.setItem(DIRECT_KEY_STORAGE, key);
      if (remember) {
        localStorage.setItem(DIRECT_KEY_STORAGE, key);
      } else {
        localStorage.removeItem(DIRECT_KEY_STORAGE);
      }
      checkAiConnection();
    });

    $("btn-clear-direct-key").addEventListener("click", () => {
      AUDIO.playClick();
      sessionStorage.removeItem(DIRECT_KEY_STORAGE);
      localStorage.removeItem(DIRECT_KEY_STORAGE);
      state.directApiKey = "";
      $("direct-api-key-input").value = "";
      $("chk-remember-key").checked = false;
      $("btn-clear-direct-key").classList.add("hidden");
      checkAiConnection();
    });

    // Close modals
    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        AUDIO.playClick();
        $(btn.dataset.closeModal).classList.add("hidden");
      });
    });

    // Chapter 1 bin clicks & keyboard shortcuts (1, 2, 3)
    bins.forEach((bin) => {
      bin.addEventListener("click", () => {
        if (!state.ch1Running || state.ch1SelectedUid === null) return;
        sortLakeItem(state.ch1SelectedUid, bin.dataset.bin, bin);
      });
    });

    window.addEventListener("keydown", (e) => {
      if (state.screen !== "chapter1" || !state.ch1Running || state.ch1SelectedUid === null) return;
      if (e.key === "1") sortLakeItem(state.ch1SelectedUid, "plastic", $("bin-plastic"));
      if (e.key === "2") sortLakeItem(state.ch1SelectedUid, "paper_metal", $("bin-paper"));
      if (e.key === "3") sortLakeItem(state.ch1SelectedUid, "general", $("bin-general"));
    });

    $("btn-ch1-skip").addEventListener("click", () => {
      AUDIO.playClick();
      finishChapter1();
    });

    $("btn-ch1-replay").addEventListener("click", () => {
      AUDIO.playClick();
      startChapter1();
    });

    $("btn-to-ch2").addEventListener("click", () => {
      AUDIO.playClick();
      $("ch1-result-modal").classList.add("hidden");
      startChapter2();
    });

    // Chapter 2
    $("btn-ch2-next").addEventListener("click", advanceChapter2);
    $("btn-toggle-ai-studio").addEventListener("click", () => {
      AUDIO.playClick();
      $("ch2-ai-studio").classList.toggle("hidden");
    });
    $("btn-close-ai-studio").addEventListener("click", () => {
      AUDIO.playClick();
      $("ch2-ai-studio").classList.add("hidden");
    });
    document.querySelectorAll(".topic-chip[data-topic]").forEach((chip) => {
      chip.addEventListener("click", () => {
        AUDIO.playClick();
        requestAiBonusScenario(chip.dataset.topic);
      });
    });
    $("ai-topic-form").addEventListener("submit", (e) => {
      e.preventDefault();
      requestAiBonusScenario($("ai-topic-input").value);
    });
    $("btn-ai-bonus-scenario").addEventListener("click", () => {
      AUDIO.playClick();
      $("ch2-ai-studio").classList.remove("hidden");
      $("ai-topic-input").focus();
    });
    $("btn-to-ch3").addEventListener("click", () => {
      AUDIO.playGreenFlash();
      startChapter3();
    });

    // Chapter 3 Chat & Certificate
    $("earth-chat-form").addEventListener("submit", (e) => {
      e.preventDefault();
      sendToEarth($("earth-input").value);
    });

    document.querySelectorAll(".chip-btn[data-prompt]").forEach((chip) => {
      chip.addEventListener("click", () => {
        AUDIO.playClick();
        sendToEarth(chip.dataset.prompt);
      });
    });

    $("player-name-input").addEventListener("input", renderCertificate);
    $("btn-download-cert").addEventListener("click", downloadCertificate);
    $("btn-restart-all").addEventListener("click", () => {
      AUDIO.playClick();
      state.score = 0;
      state.healPct = 10;
      state.ch2Completed.clear();
      state.previousInteractionId = null;
      switchScreen("title");
    });
  }

  // ==================== BOOT ====================
  initAmbientCanvas();
  preloadCertificateBg();
  bindEvents();
  updateHud();
  checkAiConnection();
})();
