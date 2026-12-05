# xBloom Recipe Lab · 配方实验室

[English](README.md)

一张双语的咖啡配方实验台。可以浏览样本、手调一张配方卡、把两张卡放在一起对照、做校验，再导出实验室 profile。

想让模型参与时，推荐用 Grok Bot：把实验室操作简报复刻到你自己的 bot 里，再让它读、校验和写实验室配方。没有 bot 的话，「连接」页也接受你自己的 OpenAI 兼容接口，作为备选。

这是一个非官方实验室。它不控制 xBloom 机器，导出的内容也不会发到设备上。

## 用 Grok Bot 操作

Grok Bot 是读、校验和写实验室配方的推荐方式。它处理的就是编辑台里的这些配方卡，使用仓库里的 schema 文件。

- 先看操作简报：[docs/grok-bot/templates/lab-operator.md](docs/grok-bot/templates/lab-operator.md)，复刻到你自己的 bot 里。
- 平台说明和索引：[docs/grok-bot/](docs/grok-bot/)（[English](docs/grok-bot/README.md)）。
- 研究材料单独维护：[templates/recipe-research.md](docs/grok-bot/templates/recipe-research.md) 和 [guides/recipe-research.md](docs/grok-bot/guides/recipe-research.md)。

没有 bot？用「连接」页接自己的 OpenAI 兼容接口，这是备选。浏览、手调、校验和导出都不需要它。

## 可以做什么

- **浏览**八支样本配方。每张卡写着豆子、烘焙、剂量、研磨、温度、Bloom 和各段注水。它们是实验室样本，不是量产菜单。
- **手调**。名称同时保留简体中文和英文。剂量、粉水比、研磨、转速和每一注都可以改，改的时候就会做检查。
- **对照**两张配方。
- **校验**之后才能导出。没通过的配方不能导出。
- **导出**配方，以及编译好的实验室 profile。Profile 是一份结构化 JSON，留给以后的控制层。它不是机器配方。
- **自带模型（备选）**。没有 Grok Bot 时用这一条。在「连接」里选一个预设，或填上你自己的 OpenAI 兼容 Base URL，加上密钥并测试。在配方页可以请模型调整当前这张卡，或起草一张新的，结果会放进编辑台。浏览、手调、校验和导出都不需要密钥。

API 密钥只留在这台浏览器里，不会写进仓库。

## 长什么样

界面默认是简体中文，顶栏可以切到英文。Dose、Grind、Bloom、RPM、Flow 这些参数名保持英文。日间和夜间都属于这张实验台。

![日间配方库，中文标题下的八张样本卡](docs/screenshots/library-day.png)

*配方库。默认简体中文，Dose、Grind、RPM 仍是英文。*

*The recipe library. 简体中文 by default; Dose, Grind, and RPM stay in English.*

![夜间的同一张配方库](docs/screenshots/library-night.png)

*同一张实验台的夜间。*

*The same bench at night.*

![配方编辑台，含冲煮旋钮和注水控制，第一段是 Bloom](docs/screenshots/editor-pours.png)

*编辑台：冲煮旋钮和注水控制。第一段是 Bloom。*

*The editor: brew dials and pour controls. Bloom is the first stage.*

![两支样本配方并排对照](docs/screenshots/compare.png)

*对照。两张卡、各自的注水，以及不一样的数值。*

*Compare. Two cards, their pours, and the values that differ.*

![连接页，OpenAI 兼容接口设置](docs/screenshots/connection.png)

*连接。没有 Grok Bot 时的备选：接上你自己的 OpenAI 兼容接口。*

*Connection. The fallback when you do not have a Grok Bot: your own OpenAI-compatible API.*

## 在本地运行

需要 Node.js 22 或更高版本。

```bash
npm install
npm run dev
```

打开 [http://127.0.0.1:3000](http://127.0.0.1:3000)。

## 许可

MIT。见 [LICENSE](LICENSE)。
