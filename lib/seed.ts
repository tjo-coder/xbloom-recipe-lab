import { RECIPE_SCHEMA_ID, RECIPE_SCHEMA_VERSION, type Recipe } from "./schema";

/**
 * Laboratory sample set. These are invented bench recipes for the demo.
 * They are not roaster menu cards and they are not machine commands.
 */

function at(day: number): string {
  return `2026-11-${String(day).padStart(2, "0")}T08:30:00.000Z`;
}

function sample(
  day: number,
  recipe: {
    id: Recipe["id"];
    meta: Omit<Recipe["meta"], "author" | "createdAt" | "updatedAt" | "sample">;
    bean: Recipe["bean"];
    brew: Recipe["brew"];
    pours: Recipe["pours"];
  },
): Recipe {
  return {
    schema: RECIPE_SCHEMA_ID,
    schemaVersion: RECIPE_SCHEMA_VERSION,
    ...recipe,
    meta: {
      ...recipe.meta,
      author: "Recipe Lab",
      sample: true,
      createdAt: at(day),
      updatedAt: at(day),
    },
  };
}

export const seedRecipes: Recipe[] = [
  sample(2, {
    id: "sample-aricha-spiral",
    meta: {
      name: { zh: "阿利恰 · 三注螺旋", en: "Aricha three-pour spiral" },
      intent: "clarity",
      tags: ["Ethiopia", "washed", "clarity"],
      story: {
        zh: "实验室样本，用来演示浅烘水洗的干净路线。Bloom 之后用 Spiral 拉开甜感，末段降温，避免花香被煮糊。",
        en: "A lab sample for a light washed coffee aimed at clarity. Spiral pours after Bloom open the cup, and the last stage cools so the florals stay intact.",
      },
    },
    bean: {
      name: { zh: "阿利恰 水洗", en: "Aricha washed" },
      country: { zh: "埃塞俄比亚", en: "Ethiopia" },
      region: { zh: "耶加雪菲", en: "Yirgacheffe" },
      station: "Aricha",
      producer: "Aricha mill",
      variety: "74158",
      process: "washed",
      roast: "light",
      elevationM: 2000,
      tastingNotes: [
        { zh: "茉莉", en: "jasmine" },
        { zh: "佛手柑", en: "bergamot" },
        { zh: "白桃", en: "white peach" },
      ],
    },
    brew: { vessel: "omni", doseG: 15, ratio: 16, grindSetting: 36, grinderRpm: 90 },
    pours: [
      { role: "bloom", waterG: 45, temperatureC: 93, flowMlPerS: 3.2, pattern: "spiral", pauseAfterS: 40 },
      { role: "pour", waterG: 80, temperatureC: 93, flowMlPerS: 3.4, pattern: "spiral", pauseAfterS: 10 },
      { role: "pour", waterG: 70, temperatureC: 91, flowMlPerS: 3.4, pattern: "circular", pauseAfterS: 5 },
      { role: "pour", waterG: 45, temperatureC: 90, flowMlPerS: 3.2, pattern: "center", pauseAfterS: 0 },
    ],
  }),
  sample(4, {
    id: "sample-huila-descend",
    meta: {
      name: { zh: "慧兰粉波旁 · 阶梯降温", en: "Huila descending steps" },
      intent: "sweetness",
      tags: ["Colombia", "honey", "sweetness"],
      story: {
        zh: "实验室样本。前段高温打开糖感，之后每注降温，把粉波旁的红色水果留在中间，而不是推到苦韵。",
        en: "A lab sample. Hot early water opens the sugars, then each pour steps down so the pink bourbon fruit stays in the middle of the cup.",
      },
    },
    bean: {
      name: { zh: "慧兰 粉波旁 蜜处理", en: "Huila pink bourbon honey" },
      country: { zh: "哥伦比亚", en: "Colombia" },
      region: { zh: "慧兰", en: "Huila" },
      station: "San Agustín",
      producer: "Smallholder lot",
      variety: "Pink Bourbon",
      process: "honey",
      roast: "medium-light",
      elevationM: 1750,
      tastingNotes: [
        { zh: "红莓", en: "red berry" },
        { zh: "红糖", en: "panela" },
        { zh: "橙花", en: "orange blossom" },
      ],
    },
    brew: { vessel: "omni", doseG: 15, ratio: 15.5, grindSetting: 40, grinderRpm: 80 },
    pours: [
      { role: "bloom", waterG: 40, temperatureC: 94, flowMlPerS: 3.2, pattern: "spiral", pauseAfterS: 35 },
      { role: "pour", waterG: 40, temperatureC: 93, flowMlPerS: 3.3, pattern: "spiral", pauseAfterS: 8 },
      { role: "pour", waterG: 38, temperatureC: 92, flowMlPerS: 3.3, pattern: "circular", pauseAfterS: 8 },
      { role: "pour", waterG: 38, temperatureC: 90, flowMlPerS: 3.2, pattern: "circular", pauseAfterS: 5 },
      { role: "pour", waterG: 38, temperatureC: 88, flowMlPerS: 3.2, pattern: "center", pauseAfterS: 5 },
      { role: "pour", waterG: 38.5, temperatureC: 86, flowMlPerS: 3.0, pattern: "center", pauseAfterS: 0 },
    ],
  }),
  sample(6, {
    id: "sample-gichathaini-bloom",
    meta: {
      name: { zh: "吉查赛尼 · 长 Bloom", en: "Gichathaini long bloom" },
      intent: "clarity",
      tags: ["Kenya", "washed", "clarity"],
      story: {
        zh: "实验室样本，给结构紧的浅烘肯尼亚。Grind 偏细，Bloom 拉到 45 秒，RPM 略高，让黑加仑先出来，涩感还留在后面。",
        en: "A lab sample for a dense light Kenya. Finer Grind, a 45 second Bloom, and a slightly higher RPM bring out blackcurrant before astringency.",
      },
    },
    bean: {
      name: { zh: "吉查赛尼 AA", en: "Gichathaini AA" },
      country: { zh: "肯尼亚", en: "Kenya" },
      region: { zh: "涅里", en: "Nyeri" },
      station: "Gichathaini",
      producer: "Gichathaini factory",
      variety: "SL28 / SL34",
      process: "washed",
      roast: "light",
      elevationM: 1800,
      tastingNotes: [
        { zh: "黑加仑", en: "blackcurrant" },
        { zh: "葡萄柚", en: "grapefruit" },
        { zh: "红糖", en: "brown sugar" },
      ],
    },
    brew: { vessel: "omni", doseG: 16, ratio: 16, grindSetting: 32, grinderRpm: 100 },
    pours: [
      { role: "bloom", waterG: 50, temperatureC: 94, flowMlPerS: 3.0, pattern: "center", pauseAfterS: 45 },
      { role: "pour", waterG: 70, temperatureC: 94, flowMlPerS: 3.0, pattern: "spiral", pauseAfterS: 12 },
      { role: "pour", waterG: 70, temperatureC: 93, flowMlPerS: 3.2, pattern: "spiral", pauseAfterS: 8 },
      { role: "pour", waterG: 66, temperatureC: 92, flowMlPerS: 3.2, pattern: "circular", pauseAfterS: 0 },
    ],
  }),
  sample(8, {
    id: "sample-huehue-center",
    meta: {
      name: { zh: "韦韦特南果 · 中心注水", en: "Huehue center pour" },
      intent: "balance",
      tags: ["Guatemala", "washed", "balance"],
      story: {
        zh: "实验室样本。中烘水洗用 Center 堆出厚度，Dose 18 g，温度停在 91°C 以下，可可和橙皮可以同时在。",
        en: "A lab sample. A medium washed lot gets body from a Center pour, 18 g Dose, and temperatures held at or under 91°C so cocoa and orange peel share the cup.",
      },
    },
    bean: {
      name: { zh: "韦韦特南果 水洗", en: "Huehuetenango washed" },
      country: { zh: "危地马拉", en: "Guatemala" },
      region: { zh: "韦韦特南果", en: "Huehuetenango" },
      station: "La Libertad",
      producer: "Highland collective",
      variety: "Bourbon / Caturra",
      process: "washed",
      roast: "medium",
      elevationM: 1700,
      tastingNotes: [
        { zh: "可可", en: "cocoa" },
        { zh: "橙皮", en: "orange peel" },
        { zh: "甘蔗", en: "cane sugar" },
      ],
    },
    brew: { vessel: "omni", doseG: 18, ratio: 15, grindSetting: 44, grinderRpm: 80 },
    pours: [
      { role: "bloom", waterG: 54, temperatureC: 91, flowMlPerS: 3.5, pattern: "center", pauseAfterS: 30 },
      { role: "pour", waterG: 108, temperatureC: 91, flowMlPerS: 3.5, pattern: "center", pauseAfterS: 10 },
      { role: "pour", waterG: 108, temperatureC: 89, flowMlPerS: 3.4, pattern: "spiral", pauseAfterS: 0 },
    ],
  }),
  sample(10, {
    id: "sample-yunnan-natural",
    meta: {
      name: { zh: "保山日晒 · 两段主体", en: "Baoshan natural, two bodies" },
      intent: "sweetness",
      tags: ["Yunnan", "natural", "sweetness"],
      story: {
        zh: "实验室样本，云南日晒卡蒂姆。温度不高，Spiral 把龙眼干的甜推开，最后一注改 Circular，收掉发酵感。",
        en: "A lab sample for a Yunnan natural catimor. Modest temperature and a Spiral open the dried-longan sweetness; the last Circular pour tidies the ferment.",
      },
    },
    bean: {
      name: { zh: "保山 日晒卡蒂姆", en: "Baoshan natural catimor" },
      country: { zh: "中国", en: "China" },
      region: { zh: "云南保山", en: "Baoshan, Yunnan" },
      station: "Lujiang",
      producer: "Estate lot",
      variety: "Catimor",
      process: "natural",
      roast: "medium",
      elevationM: 1450,
      tastingNotes: [
        { zh: "龙眼干", en: "dried longan" },
        { zh: "红糖", en: "brown sugar" },
        { zh: "可可碎", en: "cocoa nib" },
      ],
    },
    brew: { vessel: "omni", doseG: 16, ratio: 16, grindSetting: 42, grinderRpm: 90 },
    pours: [
      { role: "bloom", waterG: 48, temperatureC: 90, flowMlPerS: 3.3, pattern: "spiral", pauseAfterS: 30 },
      { role: "pour", waterG: 104, temperatureC: 90, flowMlPerS: 3.4, pattern: "spiral", pauseAfterS: 8 },
      { role: "pour", waterG: 104, temperatureC: 88, flowMlPerS: 3.4, pattern: "circular", pauseAfterS: 0 },
    ],
  }),
  sample(12, {
    id: "sample-cerrado-body",
    meta: {
      name: { zh: "塞拉多 · 低搅厚感", en: "Cerrado low-agitation body" },
      intent: "body",
      tags: ["Brazil", "pulped-natural", "body"],
      story: {
        zh: "实验室样本。果肉日晒巴西用更粗的 Grind、更低的 RPM 和 Center，只做 Bloom 加一注，把巧克力留成口感而不是香气清单。",
        en: "A lab sample. This pulped natural wants a coarser Grind, lower RPM, and a Center pour: Bloom plus one long pour, so chocolate reads as texture.",
      },
    },
    bean: {
      name: { zh: "塞拉多 果肉日晒", en: "Cerrado pulped natural" },
      country: { zh: "巴西", en: "Brazil" },
      region: { zh: "塞拉多", en: "Cerrado" },
      station: "Patrocínio",
      producer: "Cerrado farm",
      variety: "Yellow Bourbon",
      process: "pulped-natural",
      roast: "medium",
      elevationM: 1100,
      tastingNotes: [
        { zh: "黑巧克力", en: "dark chocolate" },
        { zh: "花生", en: "peanut" },
        { zh: "太妃", en: "toffee" },
      ],
    },
    brew: { vessel: "omni", doseG: 18, ratio: 14.5, grindSetting: 52, grinderRpm: 70 },
    pours: [
      { role: "bloom", waterG: 50, temperatureC: 88, flowMlPerS: 3.5, pattern: "center", pauseAfterS: 25 },
      { role: "pour", waterG: 211, temperatureC: 86, flowMlPerS: 3.5, pattern: "center", pauseAfterS: 0 },
    ],
  }),
  sample(14, {
    id: "sample-gesha-tea",
    meta: {
      name: { zh: "翡翠庄园瑰夏 · 细注", en: "Esmeralda gesha, small pours" },
      intent: "clarity",
      tags: ["Panama", "washed", "clarity"],
      story: {
        zh: "实验室样本，不是竞赛复刻。Dose 15 g、Ratio 1:17、偏高 RPM，五段小水，让茶感和茉莉分开，而不是搅成一锅香气。",
        en: "A lab sample, not a competition reprint. Dose 15 g, Ratio 1:17, higher RPM, and five small pours keep tea and jasmine in separate layers.",
      },
    },
    bean: {
      name: { zh: "翡翠庄园 水洗瑰夏", en: "Esmeralda washed gesha" },
      country: { zh: "巴拿马", en: "Panama" },
      region: { zh: "博克特", en: "Boquete" },
      station: "Esmeralda",
      producer: "Hacienda La Esmeralda",
      variety: "Gesha",
      process: "washed",
      roast: "light",
      elevationM: 1600,
      tastingNotes: [
        { zh: "茉莉", en: "jasmine" },
        { zh: "热带花", en: "tropical flower" },
        { zh: "白茶", en: "white tea" },
      ],
    },
    brew: { vessel: "omni", doseG: 15, ratio: 17, grindSetting: 34, grinderRpm: 110 },
    pours: [
      { role: "bloom", waterG: 40, temperatureC: 92, flowMlPerS: 3.0, pattern: "spiral", pauseAfterS: 45 },
      { role: "pour", waterG: 50, temperatureC: 92, flowMlPerS: 3.0, pattern: "spiral", pauseAfterS: 10 },
      { role: "pour", waterG: 55, temperatureC: 90, flowMlPerS: 3.1, pattern: "circular", pauseAfterS: 8 },
      { role: "pour", waterG: 55, temperatureC: 89, flowMlPerS: 3.1, pattern: "circular", pauseAfterS: 5 },
      { role: "pour", waterG: 55, temperatureC: 88, flowMlPerS: 3.0, pattern: "spiral", pauseAfterS: 0 },
    ],
  }),
  sample(16, {
    id: "sample-lintong-cedar",
    meta: {
      name: { zh: "林东湿刨 · 短萃取", en: "Lintong short extraction" },
      intent: "body",
      tags: ["Sumatra", "wet-hulled", "body"],
      story: {
        zh: "实验室样本。湿刨豆用粗 Grind、低温度和 Center，少分段，把雪松和草本留成厚感，不把土味抽出来。",
        en: "A lab sample. Wet-hulled coffee gets a coarse Grind, low temperature, and a Center pour with few stages, so cedar stays textured instead of earthy.",
      },
    },
    bean: {
      name: { zh: "林东 湿刨", en: "Lintong wet-hulled" },
      country: { zh: "印度尼西亚", en: "Indonesia" },
      region: { zh: "林东", en: "Lintong" },
      station: "Lintong",
      producer: "Wahana lot",
      variety: "Typica / Timtim",
      process: "wet-hulled",
      roast: "medium-dark",
      elevationM: 1400,
      tastingNotes: [
        { zh: "雪松", en: "cedar" },
        { zh: "黑可可", en: "dark cocoa" },
        { zh: "香草茎", en: "herb stem" },
      ],
    },
    brew: { vessel: "omni", doseG: 17, ratio: 14, grindSetting: 58, grinderRpm: 70 },
    pours: [
      { role: "bloom", waterG: 45, temperatureC: 86, flowMlPerS: 3.5, pattern: "center", pauseAfterS: 20 },
      { role: "pour", waterG: 96, temperatureC: 86, flowMlPerS: 3.5, pattern: "center", pauseAfterS: 8 },
      { role: "pour", waterG: 97, temperatureC: 84, flowMlPerS: 3.4, pattern: "center", pauseAfterS: 0 },
    ],
  }),
];

export function seedById(id: string): Recipe | undefined {
  return seedRecipes.find((recipe) => recipe.id === id);
}
