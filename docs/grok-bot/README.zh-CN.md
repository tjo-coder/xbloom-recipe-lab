# 用 Grok Bot 操作 xBloom Recipe Lab

[English](README.md)

Grok Bot 是操作这个实验室的推荐方式。把实验室操作简报交给它，让它对着仓库里的 schema 文件工作，就可以和你一起读、校验和写实验室配方。最后拍板的人还是你：它起草或改动的每一张卡都是普通 JSON，随时可以手改。

这是一个非官方实验室。它不控制 xBloom 机器，实验室 profile 也不是机器配方。

## 推荐路径

1. 把操作简报复刻到你自己的 bot 里：[templates/lab-operator.md](templates/lab-operator.md)。
2. 先读平台说明，知道 bot 面对的是什么：[platform.zh-CN.md](platform.zh-CN.md)。
3. 让 bot 读一张卡、校验一次改动，或起草一张新配方。它依据 `schema/recipe-v1.schema.json` 和 `lib/schema.ts` 里的运行时规则工作。
4. 想手改就手改。bot 是帮手，不是配方卡的主人。

这份简报是给你复刻到自己 bot 里的。不要把它当成官方模板分享卡对外发布。

## 本目录

- [platform.zh-CN.md](platform.zh-CN.md) — 格式、校验、怎么写一张配方，以及改动边界。
- [templates/lab-operator.md](templates/lab-operator.md) — 可直接复刻的实验室操作简报。

## 研究材料

研究材料和这份指南放在一起，但单独维护，不属于本索引自己的内容：

- [templates/recipe-research.md](templates/recipe-research.md) — 可复刻的配方研究 bot 简报。
- [guides/recipe-research.md](guides/recipe-research.md) — 怎么研究豆子和手法、怎么写配方，以及内容侧的改动边界。

如果 bot 的职责包括研究豆子或手法，而不只是操作格式，两份都要看。本页不描述它们的内容。

## 备选：自带 API

没有 bot 时，「连接」页接受你自己的 OpenAI 兼容接口。选一个预设或填 Base URL，加上密钥并测试。密钥留在浏览器里，不会提交，也不会写进 D1 或服务端日志。浏览、手调、校验和导出都不需要密钥。

## 范围

- 实验室读写的是实验室配方，编译出的是实验室 profile。
- 不会向机器发送任何内容，导出的东西不是设备 payload。
- 这一版没有的格式决定都列在 [platform.zh-CN.md](platform.zh-CN.md#4-改动边界) 里。不要自己加上。
