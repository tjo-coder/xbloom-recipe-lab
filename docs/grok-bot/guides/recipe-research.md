# 用「配方研究」Bot 起草实验室配方

这份指南面向 Recipe Lab 的外部使用者：想用对话式助手研究咖啡豆，并整理出可手工编辑的实验室配方草稿的人。

## 两种工作方式

- **推荐：Grok Bot（或类似的助手）**。它负责资料研究与草稿撰写，你负责审阅和修改。
- **回退：在工作台里自带 API**。不用 Bot 时，可以在 Recipe Lab 工作台里接入你自己的、OpenAI 兼容的 API 模型（bring-your-own, BYO）。

两种方式都只产出**草稿**，最终由你手动确认。浏览、手调、校验和导出都不依赖 Bot。

## 复制模板

1. 打开 Grok Bot（或同类产品），新建一个 Bot。
2. 把 [`../templates/recipe-research.md`](../templates/recipe-research.md) 里的指令正文整段粘贴进 Bot 的 instructions 字段。该文件在仓库中的路径是 `docs/grok-bot/templates/recipe-research.md`。
3. 按需填写 Bot 名称「配方研究」 / Recipe Research，以及模板里建议的描述。

本仓库的这份草稿**不附带**官方「Share as Template」分享卡片，请不要期待现成的分享链接。可选背景：https://x.ai/bot/guides/templates-for-grok-bot

## 研究 → 草稿的工作流

1. **研究咖啡豆**：产地、产区、处理站 / 生产者、品种、处理法（process）、烘焙度、海拔、风味笔记（tasting notes）。只用公开来源；生产者不确定时用「普通小农批次」这类诚实表述，海拔或产地不确定就写明不确定。
2. **确定冲煮（brew）方向**：本实验室是 Omni 风格滤泡台架，第一段永远是闷蒸（bloom）。注水（pour）段数要实际可执行，让处理法、烘焙度与温度、粉量（dose）、研磨度（grind）、粉水比（ratio）、转速（RPM）相匹配。
3. **生成草稿**：得到一份符合 `xbloom.lab.recipe` 1.0.0 的配方卡片，包含顶层字段 `schema`、`schemaVersion`、`id`、`meta`、`bean`、`brew`、`pours`。
4. **在工作台复核**：逐项检查，并亲手改到满意为止。校验与导出由产品完成；不要把导出结果当成机器配方。

## 内容修改的边界（摘要）

Bot 只能改**内容**：咖啡豆档案、schema 范围内的冲煮参数与注水时间表、双语名称 / 故事 / 笔记、`tags`、`intent`、`meta.sample`、`meta.author`。

它不能改 schema、不能加冰咖啡或机器字段、不能把 `circular` 改名成 `ring`、不能把转速放到每段注水上、不能向机器发送任何内容、不能保存或替换你的 API 密钥。完整清单见模板第 6、7 节。

## 校验、导出与 schema 规则

- 字段与取值以 [`schema/recipe-v1.schema.json`](../../schema/recipe-v1.schema.json) 为准。硬边界包括：`doseG` 8–22、`ratio` 13–18、`grindSetting` 1–80、`grinderRpm` 仅为 60、70、80、90、100、110 或 120；第一段 `role` 必须是 `bloom`；所有 `waterG` 之和必须等于 `doseG × ratio`（误差在 0.2 g 以内）。
- 读格式、校验、编译 / 导出以及 schema 变更规则，见同一目录 `docs/grok-bot/` 下将并行维护的平台操作指南。请以那里的说明为准；本指南不重复、也不另行规定这些流程。

## 始终记住

- 你随时可以手动编辑任何字段，Bot 的产出只是起点。
- 草稿是未发布的实验室假设，不是官方配方，也不是机器验证结果。
- 任何内容都不会被发送到咖啡机。
