# 平台说明

[English](platform.md)

实验室的配方格式是怎么运作的：有哪两种文档、怎么做校验、怎么写出合法的配方卡，以及哪些东西没有格式决定之前不能改。这也是 [Grok Bot 简报](templates/lab-operator.md) 背后的参考。

实验室是非官方的。它读写实验室配方，并编译出实验室 profile，留给以后的控制层。它不控制机器，profile 也不是设备 payload。

## 1. 读格式

只有两种文档。

| | 配方 Recipe | 编译后的 Profile |
| --- | --- | --- |
| 判别字段 | `schema` = `xbloom.lab.recipe` | `format` = `xbloom.lab.profile` |
| 版本 | `schemaVersion` = `1.0.0` | `formatVersion` = `1.0.0` |
| JSON Schema | `schema/recipe-v1.schema.json` | `schema/profile-v1.schema.json` |
| 运行时校验 | `lib/schema.ts` 里的 Zod | `lib/schema.ts` 里的 Zod |
| 来源 | 手改，或 bot 起草 | `compileProfile` |

配方是可以编辑的卡。Profile 是实验室从合法配方编译出来的结果。Profile 是给以后控制层用的结构化 JSON，不是 xbloom-ble 的机器 payload。

### 配方的形状

顶层必填字段是 `schema`、`schemaVersion`、`id`、`meta`、`bean`、`brew`、`pours`。

`id` 要匹配 `^[a-z0-9][a-z0-9-]{1,70}$`：小写字母、数字和连字符，以字母或数字开头，总长 2–71。

**meta**

| 字段 | 规则 |
| --- | --- |
| `name` | `zh` + `en` 双语，各 1–80 字 |
| `author` | 字符串，1–80 |
| `createdAt`、`updatedAt` | date-time 字符串 |
| `sample` | 布尔 |
| `intent` | `clarity`、`sweetness`、`body`、`balance` 之一 |
| `tags` | 最多 8 个，每个 1–24 字 |
| `story` | `zh` + `en` 双语，各 1–500 字 |

**bean**

| 字段 | 规则 |
| --- | --- |
| `name` | 双语 `zh` + `en`，各 1–80 字 |
| `country` | 双语 `zh` + `en`，各 1–80 字 |
| `region` | `zh` + `en` 双语 |
| `station`、`producer` | 字符串，最长 80 |
| `variety` | 字符串，1–80 |
| `process` | `washed`、`natural`、`honey`、`pulped-natural`、`wet-hulled`、`anaerobic` |
| `roast` | `light`、`medium-light`、`medium`、`medium-dark`、`dark` |
| `elevationM` | 整数，0–2600 |
| `tastingNotes` | 1–6 条双语风味，每条 1–40 字 |

**brew**

| 字段 | 规则 |
| --- | --- |
| `vessel` | `omni` 或 `unspecified` |
| `doseG` | 8–22 |
| `ratio` | 13–18 |
| `grindSetting` | 整数，1–80 |
| `grinderRpm` | `60`、`70`、`80`、`90`、`100`、`110`、`120`，整张配方一个值 |

**pours**

1–8 段。第一段的 `role` 必须是 `bloom`；之后每一段的 `role` 必须是 `pour`。每一注包含：

| 字段 | 规则 |
| --- | --- |
| `waterG` | > 0 且 ≤ 400 |
| `temperatureC` | 40–98 |
| `flowMlPerS` | 2–6 |
| `pattern` | `center`、`spiral`、`circular` |
| `pauseAfterS` | 0–90 |

`additionalProperties` 在每一层都是 `false`。没有地方放额外字段；加一个不是扩展，而是让文档不合法。

### Profile 的形状

必填：`format`、`formatVersion`、`compiledAt`、`disclaimer`、`source`、`parameters`、`stages`、`totals`、`warnings`、`checksumSha256`。

- `source`：`recipeId`、`schemaVersion`，以及 `name`（`zh` + `en`）。
- `parameters`：`vessel`、`doseG`、`ratio`、`waterG`、`grindSetting`、`grinderRpm`。
- `stages`：`index`、`kind`（`bloom` 或 `pour`）、`volumeMl`、`temperatureC`、`flowMlPerS`、`pattern`、`pauseAfterS`、`startOffsetS`、`durationS`。
- `totals`：`waterMl`、`estimatedTimeS`、`peakTemperatureC`。
- `warnings`：下面列出的警告码。
- `checksumSha256`：64 位十六进制。

`totals.waterMl` 是 dose × ratio 的目标值。各段 `volumeMl` 就是那几注水。`totals.estimatedTimeS` 是取整后的时间线终点。校验和是 `parameters` 与 `stages` 的 SHA-256，不包含时钟，所以同一张卡重编译得到的校验和相同。

## 2. 校验

校验分两层：

- **Zod**（`lib/schema.ts`）是运行时闸门，执行上面所有规则，包括注水合计规则。
- **JSON Schema**（`schema/recipe-v1.schema.json`）描述结构形状，是可读的契约；应用真正执行的是 Zod 规则。

改动时要留意的规则：

- **注水合计。** 各段 `waterG` 之和必须等于 `doseG × ratio`，误差在 0.2 g 以内。这条由 Zod 执行。卡在结构上看着没问题，也可能在这里失败。
- **Bloom 必须第一。** 第一段必须是 `bloom`，之后全部是 `pour`。
- **不能有多余字段。** 每一层都是 `additionalProperties: false`。
- **导出有闸门。** 校验不通过的配方不能导出，没有「照样导出」。
- **警告不阻止导出。** 它们是合法 profile 上的提示：

| 警告码 | 含义 |
| --- | --- |
| `grind-outside-filter-band` | 研磨不在常见滤泡区间，大约 30–60 |
| `flow-outside-studio-band` | 流速不在 3.0–3.5 ml/s |
| `dose-outside-typical` | 剂量不在常见的 12–18 g |
| `temperature-high` | 温度达到 97 °C 或更高 |

这些区间是工作室经验，不是机器限制。区间之外的卡仍然可以合法、可以导出。

## 3. 写一张配方

bot 和人走同样的步骤：

1. 选一个符合 pattern、且没被占用的 `id`。
2. 填 `meta`，`name` 和 `story` 都要双语，再写作者、时间、intent，最多 8 个 tag。
3. 描述 `bean`，包括双语的 `name`、`country`、`region`，以及 1–6 条风味。
4. 设 `brew`：vessel、剂量 8–22 g、粉水比 13–18、研磨 1–80，以及一个整张配方共用的 `grinderRpm`。
5. 排 1–8 段注水。第 1 段是 `bloom`，后面是 `pour`，每个值都在范围内。
6. 让各注之和等于 `doseG × ratio`，误差 0.2 g 以内。
7. 校验。修掉阻断性错误；读一遍警告，判断是不是有意为之。
8. 导出配方和编译好的 profile。

一张最小的合法卡：

```json
{
  "schema": "xbloom.lab.recipe",
  "schemaVersion": "1.0.0",
  "id": "ethiopia-guji-natural-v1",
  "meta": {
    "name": { "zh": "古吉 日晒", "en": "Guji Natural" },
    "author": "Lab",
    "createdAt": "2026-01-01T09:00:00.000Z",
    "updatedAt": "2026-01-01T09:00:00.000Z",
    "sample": true,
    "intent": "clarity",
    "tags": ["filter", "ethiopia"],
    "story": { "zh": "花香与柑橘。", "en": "Floral and citrus." }
  },
  "bean": {
    "name": { "zh": "古吉", "en": "Guji" },
    "country": { "zh": "埃塞俄比亚", "en": "Ethiopia" },
    "region": { "zh": "古吉", "en": "Guji" },
    "station": "Test station",
    "producer": "Test producer",
    "variety": "Heirloom",
    "process": "natural",
    "roast": "light",
    "elevationM": 2000,
    "tastingNotes": [
      { "zh": "茉莉", "en": "Jasmine" },
      { "zh": "柑橘", "en": "Citrus" }
    ]
  },
  "brew": {
    "vessel": "omni",
    "doseG": 15,
    "ratio": 16,
    "grindSetting": 45,
    "grinderRpm": 90
  },
  "pours": [
    { "role": "bloom", "waterG": 45, "temperatureC": 93, "flowMlPerS": 3.2, "pattern": "center", "pauseAfterS": 30 },
    { "role": "pour", "waterG": 65, "temperatureC": 93, "flowMlPerS": 3.2, "pattern": "spiral", "pauseAfterS": 45 },
    { "role": "pour", "waterG": 65, "temperatureC": 93, "flowMlPerS": 3.2, "pattern": "spiral", "pauseAfterS": 0 },
    { "role": "pour", "waterG": 65, "temperatureC": 93, "flowMlPerS": 3.2, "pattern": "spiral", "pauseAfterS": 0 }
  ]
}
```

45 + 65 + 65 + 65 = 240，15 × 16 = 240。每个值都在范围内，格式要求双语的地方都给了两种语言。

人永远可以手改这张卡。bot 起草的只是起点，不是封死的成品。导出产物是实验室 profile，不是设备 payload——不要说成机器配方。

## 4. 改动边界

有几个格式问题在这一版里是故意**没有**做的。不要添加，也不要把它们当成现在的格式，除非先有明确的格式决定：

- 让实验室的范围去对齐 xbloom-ble 校验器。
- 把 `circular` 改名为 `ring`。
- 把整张配方的 RPM 改成每注一个，center 用 `0`。
- 冰咖啡字段（`ice_g`、`hot_water_ml`、`water_ml` / bypass）。
- 机器专用字段（`stage_temps`、`agitation`、每注 RPM）。
- 把 D1 绑成实时存储。演示的实时存储是浏览器，不是 D1。
- 把 API 密钥存到浏览器以外（写进 D1、服务端日志或仓库）。

如果格式真的要改，这三处要一起动：`schema/` 下的 JSON Schema、`lib/schema.ts` 里的 Zod，以及 `tests/deviations.test.ts`。只改 schema、留下另外两处，就是把格式改坏了。

### 实验室 vs xbloom-ble 2.3.0 validate

这些差异是有意的，由 `tests/deviations.test.ts` 锁定。不要为了对齐机器校验器而悄悄「修好」实验室格式。

| | 实验室配方 / profile | xbloom-ble 2.3.0 validate |
| --- | --- | --- |
| 剂量 | 8–22 g | 1–18 g |
| 研磨 | 1–80 | 1–80，或 0 表示预磨粉 |
| 注水温度 | 40–98 °C | 40–95 °C |
| 流速 | 2–6 ml/s，3.0–3.5 之外给警告 | 3.0–3.5 ml/s |
| 停顿 | 0–90 s | 0–255 s |
| 注数 | 1–8，第一段必须是 bloom | 至少 2 |
| 水流形状 | center、spiral、circular | spiral、ring、center |
| RPM | 整张配方一个研磨 RPM | 每注一个，60–120，center 用 0 |
| 搅动、分段温度 | 本文档没有 | 只有 spiral 允许 agitation；stage_temps 默认 [110, 90] |
| 粉水比 | 必填，各注之和与 dose × ratio 误差 0.2 g 内 | 可选；若填，整数 ml 必须等于 round(dose × ratio) |
| 冰咖啡、滤杯、备注、注水标签 | 本文档没有 | 可选上下文，进机器 payload 前会被剥离 |

## 备选：自带 API

没有 Grok Bot 时，「连接」页接受你自己的 OpenAI 兼容接口。密钥留在浏览器里（localStorage，明文），不会提交，也不会写进 D1 或服务端日志。代理路由 `/api/ai/recipe` 和 `/api/ai/test` 只在当次上游请求里使用密钥。不要把密钥放进 Base URL。

浏览、手调、校验和导出都不需要密钥。这一版里，绑定 D1 不是安装步骤。
