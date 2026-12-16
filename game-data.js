/**
 * Game content deeply faithful to the team's Midterm PDF ("地球只有一個.pdf"),
 * Story Video ("被裝進瓶子裡的地球.mp4"), and Quiz Video ("嘗試題.mp4").
 */
window.ECO_GAME_DATA = {
  // Chapter 1: Floating lakeside items & clean SVG sprites
  lakeItems: [
    {
      id: "pet_bottle",
      name: "寶特瓶",
      category: "plastic",
      fact: "寶特瓶自然分解需 450 年以上，壓扁回收最環保！",
      svg: `<svg viewBox="0 0 64 64"><rect x="25" y="6" width="14" height="8" rx="2" fill="#2563eb"/><path d="M24,14 L40,14 L44,24 L44,52 C44,56 40,58 32,58 C24,58 20,56 20,52 L20,24 Z" fill="rgba(186,230,253,0.9)" stroke="#1d4ed8" stroke-width="2.5"/><path d="M22,30 L42,30 M22,40 L42,40" stroke="#60a5fa" stroke-width="2"/></svg>`
    },
    {
      id: "boba_cup",
      name: "手搖塑膠杯",
      category: "plastic",
      fact: "自備環保杯買手搖飲，不僅減塑還常享折扣！",
      svg: `<svg viewBox="0 0 64 64"><line x1="36" y1="6" x2="32" y2="22" stroke="#f59e0b" stroke-width="4" stroke-linecap="round"/><ellipse cx="32" cy="20" rx="16" ry="4" fill="#bfdbfe" stroke="#1e40af" stroke-width="2"/><path d="M18,20 L23,56 L41,56 L46,20 Z" fill="rgba(219,234,254,0.92)" stroke="#1e40af" stroke-width="2.5"/><circle cx="28" cy="48" r="2.5" fill="#451a03"/><circle cx="35" cy="50" r="2.5" fill="#451a03"/><circle cx="32" cy="44" r="2.5" fill="#451a03"/></svg>`
    },
    {
      id: "bottle_cap",
      name: "塑膠瓶蓋",
      category: "plastic",
      fact: "小小的塑膠瓶蓋最容易被海鳥誤食，要確實回收！",
      svg: `<svg viewBox="0 0 64 64"><ellipse cx="32" cy="36" rx="20" ry="12" fill="#3b82f6" stroke="#1d4ed8" stroke-width="2.5"/><ellipse cx="32" cy="29" rx="20" ry="11" fill="#60a5fa" stroke="#1d4ed8" stroke-width="2.5"/><path d="M18,34 L18,41 M26,37 L26,45 M34,38 L34,46 M42,36 L42,44" stroke="#1e3a8a" stroke-width="2"/></svg>`
    },
    {
      id: "soda_can",
      name: "鋁罐",
      category: "paper_metal",
      fact: "回收一個鋁罐省下的電力，足夠讓電視播放 3 小時！",
      svg: `<svg viewBox="0 0 64 64"><ellipse cx="32" cy="14" rx="14" ry="5" fill="#e2e8f0" stroke="#64748b" stroke-width="2"/><rect x="18" y="14" width="28" height="38" rx="4" fill="#facc15" stroke="#a16207" stroke-width="2.5"/><path d="M22,28 L42,28 M22,36 L42,36" stroke="#ca8a04" stroke-width="3"/></svg>`
    },
    {
      id: "paper_box",
      name: "洗淨紙餐盒",
      category: "paper_metal",
      fact: "紙容器清洗乾淨後分類回收，才能真正進入再生循環！",
      svg: `<svg viewBox="0 0 64 64"><polygon points="12,26 52,26 46,52 18,52" fill="#fde68a" stroke="#92400e" stroke-width="2.5"/><polygon points="10,20 54,20 52,28 12,28" fill="#fef3c7" stroke="#92400e" stroke-width="2.5"/><line x1="22" y1="38" x2="42" y2="38" stroke="#b45309" stroke-width="2.5"/></svg>`
    },
    {
      id: "newspaper",
      name: "舊報紙",
      category: "paper_metal",
      fact: "回收紙類能大幅減少樹木砍伐，守護山林！",
      svg: `<svg viewBox="0 0 64 64"><rect x="12" y="14" width="40" height="36" rx="4" fill="#f8fafc" stroke="#475569" stroke-width="2.5"/><rect x="18" y="20" width="14" height="12" fill="#cbd5e1"/><line x1="36" y1="22" x2="46" y2="22" stroke="#64748b" stroke-width="2.5"/><line x1="36" y1="28" x2="46" y2="28" stroke="#64748b" stroke-width="2.5"/><line x1="18" y1="38" x2="46" y2="38" stroke="#64748b" stroke-width="2.5"/><line x1="18" y1="44" x2="40" y2="44" stroke="#64748b" stroke-width="2.5"/></svg>`
    },
    {
      id: "dirty_bag",
      name: "髒污塑膠袋",
      category: "general",
      fact: "沾滿油汙的塑膠袋難以回收，出門自備環保袋最好！",
      svg: `<svg viewBox="0 0 64 64"><path d="M22,12 C22,22 14,22 14,32 L16,54 L48,54 L50,32 C50,22 42,22 42,12 L36,12 L36,22 L28,22 L28,12 Z" fill="rgba(226,232,240,0.9)" stroke="#475569" stroke-width="2.5"/><circle cx="32" cy="40" r="6" fill="rgba(161,98,7,0.45)"/></svg>`
    },
    {
      id: "chopsticks",
      name: "免洗竹筷",
      category: "general",
      fact: "免洗筷屬於一般垃圾，自備環保餐具能減少大量廢棄物！",
      svg: `<svg viewBox="0 0 64 64"><line x1="14" y1="50" x2="48" y2="14" stroke="#d97706" stroke-width="5" stroke-linecap="round"/><line x1="20" y1="54" x2="54" y2="22" stroke="#f59e0b" stroke-width="5" stroke-linecap="round"/></svg>`
    },
    {
      id: "tissue",
      name: "油膩衛生紙",
      category: "general",
      fact: "使用過沾染油漬的衛生紙不可回收，需丟入一般垃圾。",
      svg: `<svg viewBox="0 0 64 64"><path d="M16,38 C12,26 24,14 34,18 C46,14 54,28 48,40 C46,50 22,52 16,38 Z" fill="#f1f5f9" stroke="#64748b" stroke-width="2.5"/><circle cx="34" cy="34" r="5" fill="#cbd5e1"/></svg>`
    },
    // Peaceful lake creatures (do NOT remove!)
    {
      id: "lake_fish",
      name: "湖畔小魚",
      category: "nature",
      fact: "小魚是這座湖的居民，讓我們把清澈的湖水留給牠！",
      svg: `<svg viewBox="0 0 64 64"><ellipse cx="34" cy="32" rx="18" ry="11" fill="#38bdf8" stroke="#0369a1" stroke-width="2.5"/><polygon points="16,32 6,22 8,42" fill="#0ea5e9" stroke="#0369a1" stroke-width="2"/><circle cx="43" cy="29" r="2.5" fill="#0f172a"/><path d="M30,27 Q35,32 30,37" fill="none" stroke="#e0f2fe" stroke-width="2"/></svg>`
    },
    {
      id: "water_lily",
      name: "湖心睡蓮",
      category: "nature",
      fact: "綻放的睡蓮象徵健康的水域，別把它撈走囉！",
      svg: `<svg viewBox="0 0 64 64"><ellipse cx="32" cy="40" rx="22" ry="10" fill="#22c55e" stroke="#15803d" stroke-width="2"/><path d="M32,16 L38,34 L26,34 Z" fill="#f472b6"/><path d="M20,24 L32,36 L22,38 Z" fill="#f9a8d4"/><path d="M44,24 L32,36 L42,38 Z" fill="#f9a8d4"/><circle cx="32" cy="33" r="4" fill="#facc15"/></svg>`
    }
  ],

  // Chapter 2: The 5 Eco-Actions from PDF Page 5 & Story Video
  dreamScenarios: [
    {
      actionIndex: 0,
      actionName: "減少塑膠使用",
      emoji: "🚰",
      title: "早晨的家裡水槽前",
      quote: "「夢裡，她回到了家裡的水槽前……」",
      prompt: "今天天氣很晴朗，你準備出門去學校與湖邊散步。出門前口渴了，你會怎麼準備今天要喝的水？",
      choices: [
        {
          label: "把黃色隨行水壺裝滿水帶出門，今天可以少買一瓶水",
          correct: true,
          earthReply: "「太好了！每少買一瓶寶特瓶，壓在我身上的重量就輕了一點點。」",
          fact: "每天自備水壺裝水，一年可減少使用超過 150 個一次性寶特瓶，同時幫荷包省錢！"
        },
        {
          label: "嫌水壺太重，等等去便利商店買冰涼的瓶裝水就好",
          correct: false,
          earthReply: "「喀啦……瓶身又收緊了一點。人們買得越方便，我承受的負擔就越沉重。」",
          fact: "全球每分鐘賣出超過 100 萬個塑膠瓶，其中許多最終流進河流與海洋。"
        }
      ]
    },
    {
      actionIndex: 1,
      actionName: "拒絕一次性塑膠",
      emoji: "🧋",
      title: "放學後的手搖飲店",
      quote: "「我們買得越方便，地球承受的負擔可能越沉重。」",
      prompt: "下午和組員討論完報告，大家決定買杯手搖飲和點心慶祝。結帳時店員問你需要塑膠袋與吸管嗎？",
      choices: [
        {
          label: "每天買手搖飲都索取新的塑膠袋與吸管，反正用完丟掉就好",
          correct: false,
          earthReply: "「這正是影片問答題裡的陷阱呀！一次性塑膠只用了幾分鐘，卻要留在我身上數百年。」",
          fact: "呼應《嘗試題》第二題：天天索取塑膠袋與吸管，會讓塑膠垃圾大量堆積！"
        },
        {
          label: "拿出自備的環保杯與摺疊購物袋，微笑拒絕免洗塑膠袋與吸管",
          correct: true,
          earthReply: "「一道溫暖的綠光透進瓶子裡了！小小的習慣，正在改變大大的未來。」",
          fact: "台灣自備環保杯購買飲料可享至少 5 元折扣，減塑又實惠！"
        }
      ]
    },
    {
      actionIndex: 2,
      actionName: "選擇永續產品",
      emoji: "🌿",
      title: "超市裡的日常採購",
      quote: "「環保不是遙遠的口號，而是每天能實踐的選擇。」",
      prompt: "家裡的洗沐用品與日用品快用完了，貨架上有兩種商品，你會把哪一種放進購物籃？",
      choices: [
        {
          label: "選擇有環保標章、減塑補充包或在地友善環境的永續產品",
          correct: true,
          earthReply: "「你的每一次消費，都是在為你想要的世界投票。瓶身的皺褶鬆開了許多！」",
          fact: "選擇補充包可減少約 70%–80% 的塑膠包材消耗，呼應 SDG 12 責任消費與生產。"
        },
        {
          label: "買華麗多層塑膠盒包裝、裡面每個小東西還分開套塑膠袋的商品",
          correct: false,
          earthReply: "「層層疊疊的過度包裝，就像把我困住的透明塑膠袋一樣讓人喘不過氣……」",
          fact: "過度包裝佔了家庭垃圾相當高的比例，減少源頭包材是最直接的減廢方式。"
        }
      ]
    },
    {
      actionIndex: 3,
      actionName: "節約能源",
      emoji: "💡",
      title: "準備出門前的房間",
      quote: "「出門前，她順手關了燈……」",
      prompt: "要出門和朋友會合去湖邊了，房間裡沒人，但書桌檯燈還亮著、冷氣也還在運轉。你會怎麼做？",
      choices: [
        {
          label: "想說晚點就回來了，冷氣和電燈開著回來比較涼快",
          correct: false,
          earthReply: "「多餘的耗電會增加碳排放，讓天空變得悶熱，瓶子裡的雪山也在慢慢融化……」",
          fact: "冷氣空轉 2 小時耗費的電力，約等同產生 1 公斤以上的二氧化碳排放。"
        },
        {
          label: "順手關掉電燈與冷氣，並拔除不必要的待機插頭",
          correct: true,
          earthReply: "「咔噠一聲，清涼的微風又回到森林裡了！謝謝你的細心。」",
          fact: "隨手關燈與減少待機電力，每年可為每個家庭省下約 5%–10% 的用電量！"
        }
      ]
    },
    {
      actionIndex: 4,
      actionName: "多搭乘大眾運輸",
      emoji: "🚌",
      title: "前往湖畔的路上",
      quote: "「再和家人一起搭公車。這時，窗外閃過一道綠光……」",
      prompt: "週末要和家人一起前往山腳下的湖畔野餐與撿空瓶，距離約 20 分鐘車程，而且剛好有直達公車！",
      choices: [
        {
          label: "和家人一起搭乘公車，沿途欣賞窗外樹林與藍天",
          correct: true,
          earthReply: "「綠光綻放了！一片嫩葉探出瓶口，接著又是一片——我聽見了久違的『沙沙、沙沙』風聲！」",
          fact: "搭乘公車或捷運，每人每公里碳排放量比自行開車低 60%–75% 以上！"
        },
        {
          label: "為了省幾分鐘走路，叫大家各自開兩台車停在湖邊",
          correct: false,
          earthReply: "「汽車廢氣讓山谷蒙上灰霧，湖水也變得灰暗……再想想有沒有更輕盈的移動方式？」",
          fact: "交通運輸是都市碳排主要來源之一，多搭大眾運輸、騎單車或步行能大幅減碳。"
        }
      ]
    }
  ],

  // Curated random eco-facts pool for Chapter 1 completion
  randomEcoFacts: [
    "一個普通的寶特瓶在自然環境中完全分解，需要 450 年以上。隨手分類與減塑，能讓森林與湖泊重獲呼吸！",
    "回收 1 個鋁罐所省下的電力，足夠讓一台電視連續播放約 3 小時，再生利用效益非常高！",
    "沾滿油漬的衛生紙與髒污塑膠袋無法進入再生循環，外出自備手帕與環保袋能從源頭減少垃圾。",
    "全球每分鐘賣出超過 100 萬個塑膠瓶，每天自備隨行水壺裝水，一年可少用超過 150 個一次性寶特瓶！",
    "紙餐盒內層通常有一層防水淋膜，回收前務必先稍微沖洗去油、瀝乾，才不會污染整批回收物。",
    "塑膠微粒會隨雨水與河川進入湖泊及海洋，甚至回到人類食物鏈中，減少一次性塑膠就是在保護自己。",
    "小小一個塑膠瓶蓋常被水鳥與海龜誤當食物吞下，回收寶特瓶時把瓶蓋一起收好並壓扁最環保！",
    "台灣手搖飲自備環保杯可享至少 5 元折扣，一週少用 3 個一次性飲料杯，一年就能減少超過 150 個塑膠垃圾！"
  ],

  // Offline bonus scenarios (used when Gemini API backend isn't running)
  offlineBonusScenarios: [
    {
      actionName: "資源回收再利用",
      emoji: "📦",
      title: "校園團購外送時刻",
      quote: "「別讓一時的便利，成為環境數百年的負擔。」",
      prompt: "宿舍訂了團購便當，吃完後桌上留下一堆沾著湯汁的紙餐盒與塑膠湯碗，該怎麼處理？",
      choices: [
        {
          label: "稍微沖洗去油、瀝乾後疊好，確實投入紙容器與塑膠回收箱",
          correct: true,
          earthReply: "「乾淨的分類，讓原本的垃圾重新擁有第二次生命！你真是很棒的守護者。」",
          fact: "未清洗的油膩容器會污染整批回收物，導致整袋無法再生利用。"
        },
        {
          label: "懶得分類，連同湯汁全部打包進一般垃圾袋丟掉",
          correct: false,
          earthReply: "「這樣原本能循環再生的資源都變成焚化爐的濃煙了，好可惜呀……」",
          fact: "做好源頭分類與清洗，能讓紙容器與塑膠瓶真正被回收再利用。"
        }
      ]
    },
    {
      actionName: "減少塑膠使用",
      emoji: "🛍️",
      title: "夜市美食探索夜",
      quote: "「小小的準備，就能少用好幾個紅白塑膠袋。」",
      prompt: "晚上和朋友逛夜市想吃鹽酥雞、地瓜球和木瓜牛奶，出發前你可以怎麼準備？",
      choices: [
        {
          label: "帶上自己的食物盒、提袋與環保吸管，請老闆直接裝進去",
          correct: true,
          earthReply: "「逛一趟夜市少用 4 個塑膠袋和紙碗，我感覺呼吸更順暢了！」",
          fact: "逛一次夜市平均會產生 3–5 件一次性塑膠包裝，自備容器減廢效果超明顯！"
        },
        {
          label: "什麼都不帶，每攤都多拿一個塑膠袋分裝比較方便",
          correct: false,
          earthReply: "「一個巨大的透明塑膠袋裡塞滿了外帶垃圾……我們可以試著帶個小提袋喔！」",
          fact: "呼應簡報第四頁：巨大的透明塑膠袋裝滿外帶垃圾，象徵地球資源正在流失。"
        }
      ]
    }
  ]
};
